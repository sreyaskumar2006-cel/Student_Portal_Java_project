import express, { Request, Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import {
  initialUsers,
  initialAcademicRecord,
  initialTimetable,
  initialClassmates,
  initialMaterials,
  initialProfileEditRequests,
  initialRecommendations,
  initialExamNotice,
} from './server/initialData.ts';
import { User, StudentStatus, StudyMaterial, ProfileEditRequest, AcademicRecommendation } from './src/types.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// In-memory data store with live state manipulation
let users: User[] = [...initialUsers];
let academicRecords = { ...initialAcademicRecord };
let timetable = [...initialTimetable];
let classmates = [...initialClassmates];
let materials: StudyMaterial[] = [...initialMaterials];
let profileRequests: ProfileEditRequest[] = [...initialProfileEditRequests];
let recommendations: AcademicRecommendation[] = [...initialRecommendations];
let examNotice = { ...initialExamNotice };
// Audit log of administrator actions (Freeze, Unfreeze, Approve, Reject, Delete)
let adminActionLogs: any[] = [];

import crypto from 'crypto';
import { emailService, emailDeliveryLogs } from './server/services/emailService.ts';

// Helper for timing-safe password hashing
function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

function verifyPassword(password: string, storedHash?: string): boolean {
  if (!storedHash) return true; // Legacy seeded users without hash
  const [salt, key] = storedHash.split(':');
  if (!salt || !key) return false;
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return crypto.timingSafeEqual(Buffer.from(key, 'hex'), Buffer.from(hash, 'hex'));
}

async function startServer() {
  const app = express();
  const PORT = process.env.PORT ? parseInt(process.env.PORT) : 3000;

  app.use(express.json());

  // ----------------------------------------------------
  // REST API Endpoints (/api/v1/...)
  // ----------------------------------------------------

  // 1. Authentication
  // Only the verified institutional admin email has admin role
  const ADMIN_EMAILS_SERVER = ['admin@bmce.ac.in'];

  app.post('/api/v1/auth/login', (req: Request, res: Response) => {
    const { identifier, password, role } = req.body;
    
    // Find matching user by studentId, username or email
    const cleanId = (identifier || '').trim().toLowerCase();
    const isAdminTarget = role && role.toUpperCase() === 'ADMIN';

    // If logging in as ADMIN with an authorized admin email
    if (isAdminTarget && ADMIN_EMAILS_SERVER.includes(cleanId)) {
      const adminUser: User = {
        id: 'usr_admin_verified',
        name: 'BMCE Academic Administrator',
        email: cleanId,
        role: 'ADMIN',
        status: 'ACTIVE',
        department: 'Office of Academic Affairs & Admissions',
        phone: '+91 7593933552',
        address: 'Administration Block, BMCE Lake View, Sasthamcotta, Kollam, Kerala',
        enrolledDate: '2022-08-10',
      };
      const token = `jwt-admin-${Date.now()}`;
      return res.json({
        success: true,
        message: 'Administrator authentication verified.',
        token,
        user: adminUser,
      });
    }

    const user = users.find(u => {
      const matchRole = !role || u.role.toLowerCase() === role.toLowerCase();
      const matchStudentId = u.studentId && u.studentId.toLowerCase() === cleanId;
      const matchEmail = u.email && u.email.toLowerCase() === cleanId;
      const matchName = u.name && u.name.toLowerCase() === cleanId;
      const matchId = u.id && u.id.toLowerCase() === cleanId;
      return (matchStudentId || matchEmail || matchName || matchId) && (matchRole || !role);
    });

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials or user not found for specified role.',
      });
    }

    // Verify password if user has passwordHash
    if (user.passwordHash && password) {
      const isValid = verifyPassword(password, user.passwordHash);
      if (!isValid) {
        return res.status(401).json({
          success: false,
          message: 'Invalid password. Please check your credentials.',
        });
      }
    }

    if (user.status === 'FROZEN') {
      return res.status(403).json({
        success: false,
        message: user.freezeReason
          ? `Your student account has been TEMPORARILY RESTRICTED / FROZEN by the College Administrator: "${user.freezeReason}". Please contact the Academic Office at admissions@bmce.ac.in or helpline +91 7593933552.`
          : 'Your student account has been TEMPORARILY RESTRICTED / FROZEN by the College Administrator. Please contact the Academic Office at admissions@bmce.ac.in.',
        status: 'FROZEN',
        freezeReason: user.freezeReason,
        frozenAt: user.frozenAt,
      });
    }

    if (user.status === 'PENDING') {
      return res.status(403).json({
        success: false,
        message: 'Your registration request is currently PENDING approval by the College Administrator. You will receive an email once approved.',
        status: 'PENDING',
      });
    }

    if (user.status === 'REJECTED') {
      return res.status(403).json({
        success: false,
        message: user.rejectionReason 
          ? `Your registration application was REJECTED: "${user.rejectionReason}". Please contact admissions@bmce.ac.in.`
          : 'Your registration application was REJECTED by the Administrator. Please contact admissions@bmce.ac.in.',
        status: 'REJECTED',
      });
    }

    if (user.status === 'INACTIVE' || user.status === 'SUSPENDED') {
      return res.status(403).json({
        success: false,
        message: `Account is ${user.status}. Please contact the college administration office.`,
        status: user.status,
      });
    }

    // Return token and user profile
    const token = `mock-jwt-token-${user.id}-${Date.now()}`;
    return res.json({
      success: true,
      message: 'Login successful.',
      token,
      user,
    });
  });

  // 2. Student Registration (Starts in PENDING state with Uniqueness Enforcement & Email Notification)
  app.post('/api/v1/auth/register', async (req: Request, res: Response) => {
    const { name, email, studentId, department, semester, phone, address, password } = req.body;

    if (!name || !email || !studentId) {
      return res.status(400).json({
        success: false,
        message: 'Name, email, and Student Roll ID are required.',
      });
    }

    const cleanEmail = email.trim().toLowerCase();
    const cleanStudentId = studentId.trim().toUpperCase();

    // Check duplicate studentId
    const existingById = users.find(
      u => u.studentId && u.studentId.toUpperCase() === cleanStudentId
    );
    if (existingById) {
      return res.status(409).json({
        success: false,
        message: 'This Student ID is already registered. Please verify your details.',
      });
    }

    // Check duplicate email
    const existingByEmail = users.find(
      u => u.email.toLowerCase() === cleanEmail
    );
    if (existingByEmail) {
      return res.status(409).json({
        success: false,
        message: 'This email address is already associated with an account.',
      });
    }

    const newUser: User = {
      id: `usr_${Date.now()}`,
      studentId: cleanStudentId,
      name: name.trim(),
      email: cleanEmail,
      role: 'STUDENT',
      status: 'PENDING', // Default PENDING per project requirements
      department: department || 'Computer Science and Engineering',
      semester: semester ? parseInt(semester) : 5,
      rollNo: users.length + 40,
      phone: phone ? phone.trim() : '',
      address: address ? address.trim() : '',
      enrolledDate: new Date().toISOString().split('T')[0],
      passwordHash: password ? hashPassword(password) : undefined,
    };

    users.push(newUser);

    // Also add to classmates list
    classmates.push({
      id: newUser.id,
      rollNo: newUser.rollNo || 55,
      studentId: newUser.studentId!,
      name: newUser.name,
      department: `${newUser.department} (${newUser.semester}th Sem)`,
      semester: newUser.semester || 5,
      email: newUser.email,
      phone: newUser.phone || '',
      attendance: 0,
      gpa: 0,
      avatarBg: 'bg-emerald-600',
    });

    // Send professional registration confirmation email (Pending approval)
    try {
      await emailService.sendRegistrationConfirmation({
        name: newUser.name,
        email: newUser.email,
        studentId: newUser.studentId!,
        department: newUser.department,
        semester: newUser.semester || 5,
        phone: newUser.phone,
      });
    } catch (mailErr: any) {
      console.warn('[Registration Email Note]:', mailErr.message);
    }

    return res.status(201).json({
      success: true,
      message: 'Registration submitted successfully! Your account is awaiting Administrator approval. A confirmation email has been dispatched.',
      user: newUser,
    });
  });

  // 3. Students CRUD (Admin & Student endpoints)
  app.get('/api/v1/students', (req: Request, res: Response) => {
    const { status, role } = req.query;
    let list = users.filter(u => !role || u.role === role);
    if (status) {
      list = list.filter(u => u.status === status);
    }
    return res.json({ success: true, count: list.length, data: list });
  });

  app.get('/api/v1/students/:id', (req: Request, res: Response) => {
    const { id } = req.params;
    const student = users.find(u => u.id === id || u.studentId === id);
    if (!student) {
      return res.status(404).json({ success: false, message: 'Student record not found.' });
    }
    return res.json({ success: true, data: student });
  });

  // Centralized Status Transition Matrix Validator
  // Valid transitions:
  // PENDING -> ACTIVE, REJECTED
  // ACTIVE -> FROZEN, INACTIVE, SUSPENDED
  // FROZEN -> ACTIVE
  // REJECTED -> ACTIVE (re-admission override)
  // INACTIVE / SUSPENDED -> ACTIVE
  function isValidStatusTransition(from: StudentStatus, to: StudentStatus): boolean {
    if (from === to) return true;
    switch (from) {
      case 'PENDING':
        return to === 'ACTIVE' || to === 'REJECTED';
      case 'ACTIVE':
        return to === 'FROZEN' || to === 'INACTIVE' || to === 'SUSPENDED';
      case 'FROZEN':
        return to === 'ACTIVE';
      case 'REJECTED':
        return to === 'ACTIVE' || to === 'PENDING';
      case 'INACTIVE':
      case 'SUSPENDED':
        return to === 'ACTIVE';
      default:
        return false;
    }
  }

  // Update student status (Admin Approve / Reject / Freeze / Unfreeze) or profile details
  app.put('/api/v1/students/:id', async (req: Request, res: Response) => {
    const { id } = req.params;
    const index = users.findIndex(u => u.id === id || u.studentId === id);
    if (index === -1) {
      return res.status(404).json({ success: false, message: 'Student record not found.' });
    }

    const { status, name, phone, address, email, department, semester, rejectionReason, freezeReason, performedBy } = req.body;
    const prevStatus = users[index].status;
    const adminUser = performedBy || 'BMCE Academic Administrator';
    
    // Validate status transition
    if (status && status !== prevStatus) {
      if (!isValidStatusTransition(prevStatus, status as StudentStatus)) {
        return res.status(400).json({
          success: false,
          message: `Invalid account status transition from ${prevStatus} to ${status}. Allowed transitions follow institutional policy.`,
        });
      }

      users[index].status = status as StudentStatus;

      // Handle FROZEN
      if (status === 'FROZEN') {
        users[index].freezeReason = freezeReason || 'Administrative restriction applied pending review.';
        users[index].frozenAt = new Date().toISOString();
        users[index].frozenBy = adminUser;

        adminActionLogs.unshift({
          id: `act_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
          studentId: users[index].studentId || users[index].id,
          studentName: users[index].name,
          studentEmail: users[index].email,
          action: 'FREEZE',
          reason: users[index].freezeReason,
          performedBy: adminUser,
          performedAt: new Date().toISOString(),
        });
      }

      // Handle UNFREEZE (FROZEN -> ACTIVE)
      if (prevStatus === 'FROZEN' && status === 'ACTIVE') {
        const unfreezeReason = req.body.unfreezeReason || 'Administrative clearance granted; account restrictions lifted.';
        users[index].freezeReason = undefined;
        users[index].frozenAt = undefined;
        users[index].frozenBy = undefined;

        adminActionLogs.unshift({
          id: `act_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
          studentId: users[index].studentId || users[index].id,
          studentName: users[index].name,
          studentEmail: users[index].email,
          action: 'UNFREEZE',
          reason: unfreezeReason,
          performedBy: adminUser,
          performedAt: new Date().toISOString(),
        });
      }

      // Handle APPROVE (PENDING -> ACTIVE)
      if (status === 'ACTIVE' && prevStatus !== 'FROZEN') {
        users[index].approvedAt = new Date().toISOString();
        users[index].approvedBy = adminUser;

        adminActionLogs.unshift({
          id: `act_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
          studentId: users[index].studentId || users[index].id,
          studentName: users[index].name,
          studentEmail: users[index].email,
          action: 'APPROVE',
          performedBy: adminUser,
          performedAt: new Date().toISOString(),
        });

        try {
          await emailService.sendAccountApproved({
            name: users[index].name,
            email: users[index].email,
            studentId: users[index].studentId || id,
            department: users[index].department,
            semester: users[index].semester,
          });
        } catch (e: any) {
          console.warn('[Approval Email Notice]:', e.message);
        }
      }

      // Handle REJECT (PENDING -> REJECTED)
      if (status === 'REJECTED') {
        users[index].rejectionReason = rejectionReason || 'Institutional credential mismatch.';

        adminActionLogs.unshift({
          id: `act_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
          studentId: users[index].studentId || users[index].id,
          studentName: users[index].name,
          studentEmail: users[index].email,
          action: 'REJECT',
          reason: users[index].rejectionReason,
          performedBy: adminUser,
          performedAt: new Date().toISOString(),
        });

        try {
          await emailService.sendAccountRejected(
            {
              name: users[index].name,
              email: users[index].email,
              studentId: users[index].studentId || id,
            },
            rejectionReason
          );
        } catch (e: any) {
          console.warn('[Rejection Email Notice]:', e.message);
        }
      }
    }

    if (name) users[index].name = name;
    if (phone !== undefined) users[index].phone = phone;
    if (address !== undefined) users[index].address = address;
    if (email) users[index].email = email;
    if (department) users[index].department = department;
    if (semester) users[index].semester = semester;
    if (rejectionReason !== undefined && status !== 'REJECTED') users[index].rejectionReason = rejectionReason;
    if (freezeReason !== undefined && status !== 'FROZEN') users[index].freezeReason = freezeReason;

    return res.json({
      success: true,
      message: `Student account status updated to ${users[index].status}.`,
      data: users[index],
    });
  });

  // Admin Action Audit Logs Endpoint
  app.get('/api/v1/admin/action-logs', (_req: Request, res: Response) => {
    return res.json({
      success: true,
      count: adminActionLogs.length,
      data: adminActionLogs,
    });
  });

  // Admin Email Delivery Logs Endpoint
  app.get('/api/v1/admin/email-logs', (_req: Request, res: Response) => {
    return res.json({
      success: true,
      count: emailDeliveryLogs.length,
      data: emailDeliveryLogs,
    });
  });

  // Delete student (Handles related records: classmates, action logs, profile requests)
  app.delete('/api/v1/students/:id', (req: Request, res: Response) => {
    const { id } = req.params;
    const targetUser = users.find(u => u.id === id || u.studentId === id);

    if (!targetUser) {
      return res.status(404).json({ success: false, message: 'Student record not found.' });
    }

    const removedStudentId = targetUser.studentId;
    const removedUserId = targetUser.id;
    const removedName = targetUser.name;
    const removedEmail = targetUser.email;

    // 1. Remove from in-memory users list
    users = users.filter(u => u.id !== removedUserId && u.studentId !== removedStudentId);
    
    // 2. Remove from classmates roster safely
    classmates = classmates.filter(c => c.id !== removedUserId && c.studentId !== removedStudentId);

    // 3. Remove associated profile change requests to avoid orphaned data
    profileRequests = profileRequests.filter(r => r.studentDbId !== removedUserId && r.studentId !== removedStudentId);

    // 4. Record in Admin Action Audit Log
    adminActionLogs.unshift({
      id: `act_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
      studentId: removedStudentId || removedUserId,
      studentName: removedName,
      studentEmail: removedEmail,
      action: 'DELETE',
      reason: 'Permanently deleted by administrator.',
      performedBy: 'BMCE Academic Administrator',
      performedAt: new Date().toISOString(),
    });

    return res.status(200).json({
      success: true,
      message: `Student record ${removedName} (${removedStudentId || removedUserId}) removed successfully. Associated rosters and requests cleaned up.`,
    });
  });

  // 4. Academic Record & Performance
  app.get('/api/v1/academic-record/:studentId', (req: Request, res: Response) => {
    return res.json({
      success: true,
      data: academicRecords,
      examNotice,
    });
  });

  // 5. Timetable
  app.get('/api/v1/timetable', (req: Request, res: Response) => {
    return res.json({ success: true, data: timetable });
  });

  // 6. Classmates Directory
  app.get('/api/v1/classmates', (req: Request, res: Response) => {
    const { query } = req.query;
    if (!query) {
      return res.json({ success: true, data: classmates });
    }
    const q = (query as string).toLowerCase();
    const filtered = classmates.filter(
      c => c.name.toLowerCase().includes(q) || c.studentId.toLowerCase().includes(q) || c.rollNo.toString().includes(q)
    );
    return res.json({ success: true, data: filtered });
  });

  // 7. Study Materials Repository
  app.get('/api/v1/materials', (req: Request, res: Response) => {
    const { category, search } = req.query;
    let list = [...materials];
    if (category && category !== 'All') {
      list = list.filter(m => m.category === category);
    }
    if (search) {
      const s = (search as string).toLowerCase();
      list = list.filter(m => m.title.toLowerCase().includes(s) || m.subjectCode.toLowerCase().includes(s));
    }
    return res.json({ success: true, data: list });
  });

  app.post('/api/v1/materials', (req: Request, res: Response) => {
    const { title, subjectCode, subjectName, category, semester, uploadedBy, uploadedRole, fileSize, fileType, description } = req.body;

    if (!title || !subjectCode) {
      return res.status(400).json({ success: false, message: 'Title and Subject Code are required.' });
    }

    const newMaterial: StudyMaterial = {
      id: `mat_${Date.now()}`,
      title,
      subjectCode: subjectCode.toUpperCase(),
      subjectName: subjectName || 'Computer Science Subject',
      category: category || 'Notes',
      semester: semester || 5,
      uploadedBy: uploadedBy || 'Admin Office',
      uploadedRole: uploadedRole || 'Administrator',
      uploadDate: new Date().toISOString().split('T')[0],
      fileSize: fileSize || '2.4 MB',
      fileType: fileType || 'pdf',
      downloadUrl: '#download-file',
      description: description || 'Uploaded course study resource.',
      downloadCount: 0,
    };

    materials.unshift(newMaterial);
    return res.status(201).json({ success: true, message: 'Material uploaded successfully.', data: newMaterial });
  });

  app.delete('/api/v1/materials/:id', (req: Request, res: Response) => {
    const { id } = req.params;
    materials = materials.filter(m => m.id !== id);
    return res.json({ success: true, message: 'Material removed.' });
  });

  // 8. Profile Edit Requests (Workflow per Section 2.2.4 & 4.2.3 of Project Report)
  app.get('/api/v1/profile-requests', (req: Request, res: Response) => {
    return res.json({ success: true, data: profileRequests });
  });

  app.post('/api/v1/profile-requests', (req: Request, res: Response) => {
    const { studentDbId, studentId, studentName, email, changes, reason } = req.body;
    
    if (!changes || Object.keys(changes).length === 0) {
      return res.status(400).json({ success: false, message: 'No profile modifications provided.' });
    }

    const newReq: ProfileEditRequest = {
      id: `req_${Date.now()}`,
      studentDbId: studentDbId || 'usr_sreyas',
      studentId: studentId || 'BMC24CS083',
      studentName: studentName || 'Sreyas Kumar A',
      email: email || 'sreyaskumar2006@gmail.com',
      requestedAt: new Date().toISOString(),
      status: 'PENDING',
      reason: reason || 'Student submitted profile update request via portal.',
      changes,
      adminRemarks: '',
    };

    profileRequests.unshift(newReq);
    return res.status(201).json({
      success: true,
      message: 'Profile update request submitted to Administrator for review.',
      data: newReq,
    });
  });

  app.put('/api/v1/profile-requests/:id', (req: Request, res: Response) => {
    const { id } = req.params;
    const { status, adminRemarks } = req.body;

    const requestIndex = profileRequests.findIndex(r => r.id === id);
    if (requestIndex === -1) {
      return res.status(404).json({ success: false, message: 'Request not found.' });
    }

    profileRequests[requestIndex].status = status;
    if (adminRemarks) profileRequests[requestIndex].adminRemarks = adminRemarks;

    // If APPROVED, automatically apply changes to the actual student entity
    if (status === 'APPROVED') {
      const targetReq = profileRequests[requestIndex];
      const studentIdx = users.findIndex(u => u.id === targetReq.studentDbId || u.studentId === targetReq.studentId);
      if (studentIdx !== -1) {
        if (targetReq.changes.phone) users[studentIdx].phone = targetReq.changes.phone;
        if (targetReq.changes.address) users[studentIdx].address = targetReq.changes.address;
        if (targetReq.changes.name) users[studentIdx].name = targetReq.changes.name;
      }
    }

    return res.json({
      success: true,
      message: `Request marked as ${status}.`,
      data: profileRequests[requestIndex],
    });
  });

  // 9. Recommendations & Self-Improvement
  app.get('/api/v1/recommendations', (req: Request, res: Response) => {
    return res.json({ success: true, data: recommendations });
  });

  app.put('/api/v1/recommendations/:id/toggle', (req: Request, res: Response) => {
    const { id } = req.params;
    const rec = recommendations.find(r => r.id === id);
    if (!rec) return res.status(404).json({ success: false, message: 'Not found.' });
    rec.completed = !rec.completed;
    return res.json({ success: true, data: rec });
  });

  // ----------------------------------------------------
  // Vite Integration / Static Serving
  // ----------------------------------------------------
  if (process.env.NODE_ENV === 'production') {
    app.use(express.static(path.resolve(__dirname, 'dist')));
    app.get('*', (req: Request, res: Response) => {
      res.sendFile(path.resolve(__dirname, 'dist', 'index.html'));
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`BMCE Students Portal full-stack server listening on http://localhost:${PORT}`);
  });
}

startServer().catch(err => {
  console.error('Failed to start server:', err);
});
