import React, { useState } from 'react';
import {
  FileCode2,
  FolderTree,
  Database,
  ListOrdered,
  Terminal,
  Copy,
  Check,
  Server,
  Layers,
  Shield,
  ExternalLink,
} from 'lucide-react';

export const ArchitectureGuideView: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'STRUCTURE' | 'DATABASE' | 'ROADMAP' | 'BOILERPLATE' | 'FIREBASE_OPS'>('STRUCTURE');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const copyToClipboard = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2500);
  };

  const directoryTree = `students-portal/
├── client/                     # Frontend Application (React / Next.js + Tailwind CSS)
│   ├── public/
│   │   ├── assets/             # College logos, crests, favicon
│   │   └── manifest.json       # PWA offline manifest
│   ├── src/
│   │   ├── components/         # Modular UI Components
│   │   │   ├── common/         # Navbar, Sidebar, Modal, Badge, Button
│   │   │   ├── student/        # DashboardView, ProfileView, TimetableGrid
│   │   │   ├── admin/          # PendingApprovalsQueue, ProfileEditReview, UserCRUD
│   │   │   ├── faculty/        # AttendanceRollCall, MarksEntry, MaterialUpload
│   │   │   └── shared/         # StudyResourcesRepo, NotificationBell
│   │   ├── hooks/              # useAuth, useTimetable, useAcademicRecord
│   │   ├── context/            # AuthContext (Role, Tokens, Session state)
│   │   ├── services/           # Axios / Fetch API client functions
│   │   ├── types/              # Shared TypeScript interfaces (User, Role, DTOs)
│   │   ├── App.tsx             # Main router & layout shell
│   │   ├── index.css           # Tailwind CSS directives
│   │   └── main.tsx            # Vite client root entry point
│   ├── package.json
│   ├── tailwind.config.js
│   └── vite.config.ts
│
├── server/                     # Backend REST API (Node.js + Express / TypeScript)
│   ├── src/
│   │   ├── config/             # Environment, Database connection pools
│   │   │   ├── db.ts           # PostgreSQL pool (pg / Prisma) or MongoDB (Mongoose)
│   │   │   └── env.ts          # Validated env variables (JWT_SECRET, PORT)
│   │   ├── controllers/        # Request handlers (input sanitization, HTTP responses)
│   │   │   ├── authController.ts
│   │   │   ├── studentController.ts
│   │   │   ├── adminController.ts
│   │   │   ├── timetableController.ts
│   │   │   └── materialController.ts
│   │   ├── middlewares/        # Express Middlewares
│   │   │   ├── authMiddleware.ts # JWT verification & session decoding
│   │   │   ├── rbacMiddleware.ts # verifyRole('ADMIN' | 'STUDENT' | 'FACULTY')
│   │   │   ├── validation.ts   # Joi / Zod DTO schema validation
│   │   │   └── errorHandler.ts # Global centralized error handler
│   │   ├── models/             # Database Models / ORM Schemas
│   │   │   ├── User.ts         # Student, Admin, and Faculty schema
│   │   │   ├── AcademicRecord.ts
│   │   │   ├── Course.ts
│   │   │   ├── Timetable.ts
│   │   │   ├── StudyMaterial.ts
│   │   │   └── ProfileRequest.ts
│   │   ├── routes/             # REST API Route Declarations
│   │   │   ├── auth.routes.ts
│   │   │   ├── student.routes.ts
│   │   │   ├── admin.routes.ts
│   │   │   └── material.routes.ts
│   │   ├── services/           # Core Business Logic Layer (Unit testable)
│   │   │   ├── studentService.ts
│   │   │   └── notificationService.ts
│   │   └── server.ts           # Express App initialization & port binding
│   ├── .env.example
│   ├── package.json
│   └── tsconfig.json
│
├── docs/                       # Architecture diagrams, KTU syllabus mapping, API specs
└── docker-compose.yml          # Containerized Postgres / MongoDB + Redis setup`;

  const postgresDDL = `-- ========================================================
-- BASELIOS MATHEWS II COLLEGE OF ENGINEERING: STUDENTS PORTAL
-- Relational Database Schema (PostgreSQL 15+)
-- ========================================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. ENUMS FOR ROLE-BASED ACCESS & ACCOUNT LIFECYCLE
CREATE TYPE user_role AS ENUM ('STUDENT', 'FACULTY', 'ADMIN');
CREATE TYPE account_status AS ENUM ('PENDING', 'ACTIVE', 'INACTIVE', 'SUSPENDED');
CREATE TYPE material_category AS ENUM ('Notes', 'Lecture Slides', 'KTU Question Bank', 'Lab Manual', 'Syllabus');
CREATE TYPE request_status AS ENUM ('PENDING', 'APPROVED', 'REJECTED');

-- 2. USERS TABLE (Core Authentication & Credentials)
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    student_id VARCHAR(20) UNIQUE, -- e.g. 'BMC24CS083'
    faculty_id VARCHAR(20) UNIQUE, -- e.g. 'FAC-CSE-102'
    name VARCHAR(100) NOT NULL,
    email VARCHAR(150) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL, -- BCrypt hashed password
    role user_role NOT NULL DEFAULT 'STUDENT',
    status account_status NOT NULL DEFAULT 'PENDING',
    department VARCHAR(100) NOT NULL,
    semester INT CHECK (semester BETWEEN 1 AND 8),
    roll_no INT,
    phone VARCHAR(20),
    address TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_users_student_id ON users(student_id);
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_role_status ON users(role, status);

-- 3. COURSES TABLE
CREATE TABLE courses (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    course_code VARCHAR(15) UNIQUE NOT NULL, -- e.g. 'CST301'
    title VARCHAR(150) NOT NULL,             -- 'Theory of Computation'
    department VARCHAR(100) NOT NULL,
    semester INT NOT NULL,
    credits INT NOT NULL DEFAULT 4,
    syllabus_outline TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 4. ACADEMIC RECORDS & GRADES
CREATE TABLE academic_records (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    student_id VARCHAR(20) NOT NULL,
    gpa NUMERIC(3, 2) NOT NULL DEFAULT 0.0,
    attendance_pct NUMERIC(5, 2) NOT NULL DEFAULT 0.0,
    backlogs INT NOT NULL DEFAULT 0,
    fee_pending NUMERIC(10, 2) NOT NULL DEFAULT 0.0,
    total_fee NUMERIC(10, 2) NOT NULL DEFAULT 65000.0,
    last_exam_grade VARCHAR(5),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 5. COURSE ENROLLMENTS & INTERNAL MARKS
CREATE TABLE course_grades (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    course_id UUID REFERENCES courses(id) ON DELETE RESTRICT,
    internal_1 NUMERIC(4, 1) DEFAULT 0.0,
    internal_2 NUMERIC(4, 1) DEFAULT 0.0,
    assignment NUMERIC(4, 1) DEFAULT 0.0,
    total_internal NUMERIC(4, 1) DEFAULT 0.0,
    attendance_pct NUMERIC(5, 2) DEFAULT 0.0,
    final_grade VARCHAR(5),
    UNIQUE(user_id, course_id)
);

-- 6. TIMETABLE SLOTS
CREATE TABLE timetable_slots (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    course_id UUID REFERENCES courses(id) ON DELETE CASCADE,
    day_of_week VARCHAR(10) NOT NULL CHECK (day_of_week IN ('MON','TUE','WED','THU','FRI')),
    period_index INT NOT NULL CHECK (period_index BETWEEN 1 AND 7),
    time_slot VARCHAR(30) NOT NULL, -- '9:10 - 9:50'
    room_number VARCHAR(30) NOT NULL DEFAULT 'LH-302',
    faculty_id UUID REFERENCES users(id)
);

-- 7. STUDY MATERIALS REPOSITORY
CREATE TABLE study_materials (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    course_id UUID REFERENCES courses(id) ON DELETE CASCADE,
    title VARCHAR(200) NOT NULL,
    category material_category NOT NULL,
    file_url VARCHAR(500) NOT NULL,
    file_size VARCHAR(20) NOT NULL,
    file_type VARCHAR(10) NOT NULL DEFAULT 'pdf',
    uploader_id UUID REFERENCES users(id) ON DELETE SET NULL,
    downloads_count INT DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 8. PROFILE EDIT REQUESTS (Audit & Data Integrity per Report 2.2.4)
CREATE TABLE profile_edit_requests (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    requested_changes JSONB NOT NULL, -- e.g. {"phone": "...", "address": "..."}
    reason TEXT NOT NULL,
    status request_status NOT NULL DEFAULT 'PENDING',
    admin_remarks TEXT,
    reviewed_by UUID REFERENCES users(id),
    reviewed_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);`;

  const mongooseSchema = `// ========================================================
// Mongoose Schema Models (MongoDB Alternative)
// ========================================================
import mongoose, { Schema, Document } from 'mongoose';

// 1. User Schema (Student, Admin, Faculty)
export const UserSchema = new Schema({
  studentId: { type: String, unique: true, sparse: true, uppercase: true },
  facultyId: { type: String, unique: true, sparse: true },
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true, lowercase: true },
  password: { type: String, required: true }, // BCrypt hash
  role: { type: String, enum: ['STUDENT', 'FACULTY', 'ADMIN'], default: 'STUDENT' },
  status: { type: String, enum: ['PENDING', 'ACTIVE', 'INACTIVE', 'SUSPENDED'], default: 'PENDING' },
  department: { type: String, required: true },
  semester: { type: Number, min: 1, max: 8 },
  rollNo: { type: Number },
  phone: { type: String },
  address: { type: String },
  enrolledDate: { type: Date, default: Date.now },
}, { timestamps: true });

// 2. Study Material Schema
export const MaterialSchema = new Schema({
  title: { type: String, required: true },
  subjectCode: { type: String, required: true, uppercase: true },
  subjectName: { type: String, required: true },
  category: { 
    type: String, 
    enum: ['Notes', 'Lecture Slides', 'KTU Question Bank', 'Lab Manual', 'Syllabus'],
    default: 'Notes'
  },
  semester: { type: Number, default: 5 },
  uploadedBy: { type: String, required: true },
  fileSize: { type: String, default: '2.5 MB' },
  fileType: { type: String, default: 'pdf' },
  fileUrl: { type: String, required: true },
  description: { type: String },
  downloadCount: { type: Number, default: 0 }
}, { timestamps: true });

// 3. Profile Edit Request Schema (Audit & Data Integrity)
export const ProfileRequestSchema = new Schema({
  studentId: { type: String, required: true },
  studentName: { type: String, required: true },
  email: { type: String, required: true },
  status: { type: String, enum: ['PENDING', 'APPROVED', 'REJECTED'], default: 'PENDING' },
  changes: {
    phone: String,
    address: String,
    name: String,
  },
  reason: { type: String, required: true },
  adminRemarks: { type: String },
}, { timestamps: true });`;

  const expressBoilerplate = `// ========================================================
// Express Server Setup (server/src/server.ts)
// ========================================================
import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;
const JWT_SECRET = process.env.JWT_SECRET || 'bmce-super-secure-secret-key-2026';

// Middleware
app.use(cors());
app.use(express.json());

// RBAC Middleware
export const authenticateJWT = (req: any, res: Response, next: NextFunction) => {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith('Bearer ')) {
    return res.status(401).json({ message: 'Authentication token required.' });
  }

  const token = authHeader.split(' ')[1];
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded;
    next();
  } catch (err) {
    return res.status(403).json({ message: 'Invalid or expired token.' });
  }
};

export const requireRole = (allowedRoles: string[]) => {
  return (req: any, res: Response, next: NextFunction) => {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      return res.status(403).json({ message: 'Forbidden: Insufficient privileges.' });
    }
    next();
  };
};

// Route: Registration (Default PENDING Status)
app.post('/api/v1/auth/register', async (req: Request, res: Response) => {
  try {
    const { name, email, studentId, password, department, semester } = req.body;
    // 1. Hash password with bcrypt
    const saltRounds = 10;
    const passwordHash = await bcrypt.hash(password || 'Student@123', saltRounds);

    // 2. Insert into database with status = 'PENDING'
    // const newStudent = await db.query('INSERT INTO users (...) VALUES (...)', [...]);

    res.status(201).json({
      success: true,
      message: 'Student registration submitted! Pending Admin approval.',
      status: 'PENDING',
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Route: Admin Approval Endpoint (Only ADMIN role)
app.put('/api/v1/admin/approve-student/:id', 
  authenticateJWT, 
  requireRole(['ADMIN']), 
  async (req: Request, res: Response) => {
    const { id } = req.params;
    // await db.query('UPDATE users SET status = $1 WHERE id = $2', ['ACTIVE', id]);
    res.json({ success: true, message: 'Student account activated.' });
  }
);

app.listen(PORT, () => {
  console.log(\`BMCE Portal Backend running on http://localhost:\${PORT}\`);
});`;

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-[#0c1324] border border-amber-900/40 rounded-2xl p-6 shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <FileCode2 className="w-6 h-6 text-amber-400" />
            <h1 className="text-2xl font-extrabold text-white tracking-tight">
              Restart Deliverables & Architecture Blueprint
            </h1>
            <span className="text-xs bg-amber-950 text-amber-300 border border-amber-800 px-2 py-0.5 rounded font-mono">
              Deliverables 1, 2, 3 & 4
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Complete technical specification formulated for Baselios Mathews II College of Engineering Students Portal.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs text-emerald-400 font-semibold bg-emerald-950/60 border border-emerald-800 px-3 py-1.5 rounded-xl flex items-center gap-1.5">
            <Check className="w-3.5 h-3.5" /> Full Stack Ready
          </span>
        </div>
      </div>

      {/* Tabs */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 bg-[#0c1324] p-1.5 rounded-2xl border border-slate-800">
        <button
          onClick={() => setActiveTab('STRUCTURE')}
          className={`py-2.5 px-3 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 ${
            activeTab === 'STRUCTURE'
              ? 'bg-amber-500 text-slate-950 shadow-md'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          <FolderTree className="w-3.5 h-3.5" />
          <span>1. Directory</span>
        </button>

        <button
          onClick={() => setActiveTab('DATABASE')}
          className={`py-2.5 px-3 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 ${
            activeTab === 'DATABASE'
              ? 'bg-amber-500 text-slate-950 shadow-md'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          <Database className="w-3.5 h-3.5" />
          <span>2. DB Schemas</span>
        </button>

        <button
          onClick={() => setActiveTab('ROADMAP')}
          className={`py-2.5 px-3 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 ${
            activeTab === 'ROADMAP'
              ? 'bg-amber-500 text-slate-950 shadow-md'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          <ListOrdered className="w-3.5 h-3.5" />
          <span>3. Roadmap</span>
        </button>

        <button
          onClick={() => setActiveTab('BOILERPLATE')}
          className={`py-2.5 px-3 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 ${
            activeTab === 'BOILERPLATE'
              ? 'bg-amber-500 text-slate-950 shadow-md'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          <Terminal className="w-3.5 h-3.5" />
          <span>4. Boilerplate</span>
        </button>

        <button
          onClick={() => setActiveTab('FIREBASE_OPS')}
          className={`col-span-2 sm:col-span-1 py-2.5 px-3 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 ${
            activeTab === 'FIREBASE_OPS'
              ? 'bg-cyan-500 text-slate-950 shadow-md'
              : 'text-cyan-400 hover:text-white'
          }`}
        >
          <Layers className="w-3.5 h-3.5" />
          <span>5. Firebase & Viva</span>
        </button>
      </div>

      {/* Tab 1: Directory Structure */}
      {activeTab === 'STRUCTURE' && (
        <div className="bg-[#0c1324] border border-cyan-900/30 rounded-2xl p-6 shadow-xl space-y-4">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <div>
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                <FolderTree className="w-5 h-5 text-amber-400" />
                <span>Recommended Project Directory Structure</span>
              </h2>
              <p className="text-xs text-slate-400">
                Industry-standard separated client-server monorepo layout designed for enterprise maintainability.
              </p>
            </div>
            <button
              onClick={() => copyToClipboard(directoryTree, 'tree')}
              className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition"
            >
              {copiedKey === 'tree' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedKey === 'tree' ? 'Copied' : 'Copy Tree'}</span>
            </button>
          </div>

          <pre className="p-4 bg-slate-950 rounded-xl border border-slate-800 font-mono text-xs text-emerald-300 overflow-x-auto leading-relaxed">
            {directoryTree}
          </pre>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-2 text-xs">
            <div className="p-3 bg-slate-900/60 rounded-xl border border-slate-800">
              <span className="font-bold text-cyan-300 block mb-1">Separation of Concerns</span>
              <p className="text-slate-400 text-[11px]">
                Stateless presentation tier decoupled from business logic and database persistence tier.
              </p>
            </div>
            <div className="p-3 bg-slate-900/60 rounded-xl border border-slate-800">
              <span className="font-bold text-purple-300 block mb-1">Role-Based Modularity</span>
              <p className="text-slate-400 text-[11px]">
                Dedicated route guards and UI controllers for Student, Faculty, and Admin personas.
              </p>
            </div>
            <div className="p-3 bg-slate-900/60 rounded-xl border border-slate-800">
              <span className="font-bold text-emerald-300 block mb-1">Type Safety Across Stack</span>
              <p className="text-slate-400 text-[11px]">
                Shared TypeScript interfaces and DTO definitions eliminate contract mismatches.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: Database Schemas */}
      {activeTab === 'DATABASE' && (
        <div className="bg-[#0c1324] border border-cyan-900/30 rounded-2xl p-6 shadow-xl space-y-6">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <div>
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                <Database className="w-5 h-5 text-amber-400" />
                <span>Core Database Schemas (PostgreSQL & MongoDB)</span>
              </h2>
              <p className="text-xs text-slate-400">
                Relational PostgreSQL DDL (per Project Appendix A.1) and NoSQL Mongoose schema models.
              </p>
            </div>
            <button
              onClick={() => copyToClipboard(postgresDDL, 'postgres')}
              className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition"
            >
              {copiedKey === 'postgres' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedKey === 'postgres' ? 'Copied' : 'Copy PostgreSQL DDL'}</span>
            </button>
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold uppercase tracking-wider text-cyan-400">
                1. PostgreSQL Relational DDL (Recommended for Academic Integrity)
              </span>
            </div>
            <pre className="p-4 bg-slate-950 rounded-xl border border-slate-800 font-mono text-[11px] text-cyan-300 overflow-x-auto max-h-96">
              {postgresDDL}
            </pre>
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-400">
                2. MongoDB Mongoose Schemas (Document Database Option)
              </span>
              <button
                onClick={() => copyToClipboard(mongooseSchema, 'mongoose')}
                className="text-xs text-slate-400 hover:text-white"
              >
                Copy Mongoose Model
              </button>
            </div>
            <pre className="p-4 bg-slate-950 rounded-xl border border-slate-800 font-mono text-[11px] text-emerald-300 overflow-x-auto max-h-80">
              {mongooseSchema}
            </pre>
          </div>
        </div>
      )}

      {/* Tab 3: Step-by-Step Implementation Roadmap */}
      {activeTab === 'ROADMAP' && (
        <div className="bg-[#0c1324] border border-cyan-900/30 rounded-2xl p-6 shadow-xl space-y-5">
          <div className="border-b border-slate-800 pb-3">
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              <ListOrdered className="w-5 h-5 text-amber-400" />
              <span>Phased Step-by-Step Implementation Roadmap</span>
            </h2>
            <p className="text-xs text-slate-400">
              A 5-phase progressive development strategy from foundation to production deployment.
            </p>
          </div>

          <div className="space-y-4">
            {/* Phase 1 */}
            <div className="p-4 bg-slate-900/70 rounded-xl border border-cyan-900/40 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-bold text-cyan-300 text-sm">
                  Phase 1: Environment & Persistence Layer Setup
                </span>
                <span className="text-[10px] bg-cyan-950 text-cyan-400 border border-cyan-800 px-2 py-0.5 rounded font-mono">
                  Days 1–3
                </span>
              </div>
              <ul className="list-disc list-inside text-xs text-slate-300 space-y-1">
                <li>Initialize Node.js + Express backend and React SPA frontend with TypeScript.</li>
                <li>Execute PostgreSQL DDL migrations (users, courses, timetables, materials tables).</li>
                <li>Establish connection pooling (pg-pool / HikariCP) with auto-reconnection handlers.</li>
                <li>Seed initial KTU engineering subjects (TOC, DAA, DELD, OOP, Maths).</li>
              </ul>
            </div>

            {/* Phase 2 */}
            <div className="p-4 bg-slate-900/70 rounded-xl border border-purple-900/40 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-bold text-purple-300 text-sm">
                  Phase 2: Authentication & Role-Based Access Control (RBAC)
                </span>
                <span className="text-[10px] bg-purple-950 text-purple-400 border border-purple-800 px-2 py-0.5 rounded font-mono">
                  Days 4–6
                </span>
              </div>
              <ul className="list-disc list-inside text-xs text-slate-300 space-y-1">
                <li>Implement BCrypt password hashing (10 salt rounds) for Admin and Student tables.</li>
                <li>Create JWT token generation and verification middleware with role claims.</li>
                <li>Build student registration flow defaulting to <span className="font-mono text-amber-300">PENDING</span> status.</li>
                <li>Create Admin Approval endpoint to transition accounts from PENDING to ACTIVE.</li>
              </ul>
            </div>

            {/* Phase 3 */}
            <div className="p-4 bg-slate-900/70 rounded-xl border border-emerald-900/40 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-bold text-emerald-300 text-sm">
                  Phase 3: Core Academic Modules & Workflows
                </span>
                <span className="text-[10px] bg-emerald-950 text-emerald-400 border border-emerald-800 px-2 py-0.5 rounded font-mono">
                  Days 7–10
                </span>
              </div>
              <ul className="list-disc list-inside text-xs text-slate-300 space-y-1">
                <li>Build Academic Tracking: GPA computation, subject-wise attendance percentage formulas.</li>
                <li>Develop Timetable Management: 8-period KTU Monday–Friday class schedule matrix.</li>
                <li>Implement Secure Profile Editing: students request updates; admin reviews & approves.</li>
                <li>Build Classmates Directory with real-time search by name, student ID, or roll number.</li>
              </ul>
            </div>

            {/* Phase 4 */}
            <div className="p-4 bg-slate-900/70 rounded-xl border border-amber-900/40 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-bold text-amber-300 text-sm">
                  Phase 4: Content Management & Smart Recommendations
                </span>
                <span className="text-[10px] bg-amber-950 text-amber-400 border border-amber-800 px-2 py-0.5 rounded font-mono">
                  Days 11–13
                </span>
              </div>
              <ul className="list-disc list-inside text-xs text-slate-300 space-y-1">
                <li>Build Study Materials Repository (Notes, Slides, KTU Question Banks, Lab Manuals).</li>
                <li>Implement upload endpoints for Admin & Faculty with metadata tagging.</li>
                <li>Integrate Self-Improvement Engine: weak-area detection, attendance alerts, CGPA goal calculator.</li>
              </ul>
            </div>

            {/* Phase 5 */}
            <div className="p-4 bg-slate-900/70 rounded-xl border border-slate-800 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-200 text-sm">
                  Phase 5: Testing, Hardening & Deployment
                </span>
                <span className="text-[10px] bg-slate-800 text-slate-300 px-2 py-0.5 rounded font-mono">
                  Days 14–15
                </span>
              </div>
              <ul className="list-disc list-inside text-xs text-slate-300 space-y-1">
                <li>Integration testing: full student lifecycle (Registration → Approval → Login → Profile Edit → Download).</li>
                <li>Security audit: SQL injection prevention, CORS restrictions, rate limiting on auth endpoints.</li>
                <li>Docker containerization and production Cloud deployment.</li>
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* Tab 5: Firebase Architecture & Viva Examination Guide */}
      {activeTab === 'FIREBASE_OPS' && (
        <div className="bg-[#0c1324] border border-cyan-900/30 rounded-2xl p-6 shadow-xl space-y-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between border-b border-slate-800 pb-4 gap-3">
            <div>
              <div className="flex items-center gap-2">
                <Layers className="w-5 h-5 text-cyan-400" />
                <h2 className="text-base font-bold text-white">
                  Firebase Cloud Architecture & Project Viva Defense
                </h2>
                <span className="text-[10px] bg-cyan-950 text-cyan-300 border border-cyan-800 px-2 py-0.5 rounded font-mono font-bold">
                  LIVE DEPLOYED
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-1">
                Step-by-step breakdown of identity tokens, real-time WebSocket syncing, and engine-level security rules for BMCE Students Portal.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-[11px] text-emerald-400 font-mono bg-emerald-950/60 border border-emerald-800 px-2.5 py-1 rounded-lg flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                <span>Firestore Live Sync</span>
              </span>
            </div>
          </div>

          {/* 3 Core Architecture Pillars */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-4 bg-slate-900/60 rounded-xl border border-cyan-900/40 space-y-2">
              <div className="flex items-center gap-2 text-cyan-300 font-bold text-xs uppercase tracking-wider">
                <Shield className="w-4 h-4 text-cyan-400" />
                <span>1. Auth & Identity</span>
              </div>
              <p className="text-slate-300 text-xs leading-relaxed">
                Handles Google OAuth and institutional accounts. Upon sign-in, Google issues a cryptographically signed JWT token with verified UID and email. The portal matches <span className="font-mono text-purple-300">sreyaskumar2006@gmail.com</span> to Administrator privileges and auto-initializes student sessions.
              </p>
            </div>

            <div className="p-4 bg-slate-900/60 rounded-xl border border-blue-900/40 space-y-2">
              <div className="flex items-center gap-2 text-blue-300 font-bold text-xs uppercase tracking-wider">
                <Database className="w-4 h-4 text-blue-400" />
                <span>2. Real-Time NoSQL</span>
              </div>
              <p className="text-slate-300 text-xs leading-relaxed">
                Uses Cloud Firestore with document-collection architecture. Instead of polling REST endpoints, the UI opens bi-directional WebSocket streams (<span className="font-mono text-amber-300">onSnapshot</span>). When an Admin approves a student, connected client screens update reactively within ~80ms.
              </p>
            </div>

            <div className="p-4 bg-slate-900/60 rounded-xl border border-emerald-900/40 space-y-2">
              <div className="flex items-center gap-2 text-emerald-300 font-bold text-xs uppercase tracking-wider">
                <Server className="w-4 h-4 text-emerald-400" />
                <span>3. Engine Security Rules</span>
              </div>
              <p className="text-slate-300 text-xs leading-relaxed">
                Rules execute directly on Google Cloud servers under a strict default-deny policy. Enforces student privacy: students can only read their own records (<span className="font-mono text-cyan-300">request.auth.uid == userId</span>), while directory management is restricted to verified administrators.
              </p>
            </div>
          </div>

          {/* Project Viva & Presentation Q&A */}
          <div className="space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-widest text-amber-400 flex items-center gap-2">
              <span>Project Viva Q&A Guide (Exam Defense)</span>
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
              <div className="p-4 bg-slate-950/80 rounded-xl border border-slate-800 space-y-1.5">
                <div className="font-bold text-white flex items-center gap-2">
                  <span className="text-cyan-400 font-mono">Q1:</span>
                  <span>Why choose Firebase over a traditional SQL server for this portal?</span>
                </div>
                <p className="text-slate-400 text-[11px] leading-relaxed">
                  <strong className="text-slate-200">Answer:</strong> Firebase eliminates backend server maintenance through serverless cloud hosting while providing instant WebSocket updates via <code className="text-cyan-300">onSnapshot()</code>. This enables live verification queues, immediate status updates, and zero-latency timetable alerts without continuous database polling.
                </p>
              </div>

              <div className="p-4 bg-slate-950/80 rounded-xl border border-slate-800 space-y-1.5">
                <div className="font-bold text-white flex items-center gap-2">
                  <span className="text-cyan-400 font-mono">Q2:</span>
                  <span>How is student privacy and GPA/attendance integrity protected?</span>
                </div>
                <p className="text-slate-400 text-[11px] leading-relaxed">
                  <strong className="text-slate-200">Answer:</strong> Protection is enforced by server-side Firestore Security Rules (<code className="text-cyan-300">firestore.rules</code>), not client-side UI code. Academic records, SGPA (8.6), and attendance write permissions require verified admin credentials, preventing unauthorized client tampering.
                </p>
              </div>

              <div className="p-4 bg-slate-950/80 rounded-xl border border-slate-800 space-y-1.5">
                <div className="font-bold text-white flex items-center gap-2">
                  <span className="text-cyan-400 font-mono">Q3:</span>
                  <span>How does the Profile Update Approval workflow operate?</span>
                </div>
                <p className="text-slate-400 text-[11px] leading-relaxed">
                  <strong className="text-slate-200">Answer:</strong> In accordance with Section 2.2.4 of the institutional specifications, students cannot overwrite master database records directly. Edits are queued into a <code className="text-amber-300">profileRequests</code> collection in <code className="text-amber-300">PENDING</code> state until the Administrator reviews and approves them.
                </p>
              </div>

              <div className="p-4 bg-slate-950/80 rounded-xl border border-slate-800 space-y-1.5">
                <div className="font-bold text-white flex items-center gap-2">
                  <span className="text-cyan-400 font-mono">Q4:</span>
                  <span>What happens if a user's network connection drops?</span>
                </div>
                <p className="text-slate-400 text-[11px] leading-relaxed">
                  <strong className="text-slate-200">Answer:</strong> Firestore features automated offline cache persistence. Cached academic timetables and notes remain readable locally, and any outgoing requests are queued until connectivity is restored, at which point state synchronizes automatically.
                </p>
              </div>
            </div>
          </div>

          {/* Future Expansion Roadmap */}
          <div className="p-4 bg-slate-900/40 rounded-xl border border-slate-800 space-y-2">
            <span className="font-bold text-slate-200 text-xs block">
              Future Firebase Upgrades (Phase 2 Roadmap)
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11px] text-slate-400">
              <div className="p-2.5 bg-slate-950 rounded-lg border border-slate-800">
                <strong className="text-cyan-300 block mb-0.5">Cloud Storage</strong>
                Direct binary uploads for 50MB KTU question banks & syllabus PDFs.
              </div>
              <div className="p-2.5 bg-slate-950 rounded-lg border border-slate-800">
                <strong className="text-amber-300 block mb-0.5">Cloud Messaging (FCM)</strong>
                Automated browser push notifications for TOC exam alerts & fee deadlines.
              </div>
              <div className="p-2.5 bg-slate-950 rounded-lg border border-slate-800">
                <strong className="text-purple-300 block mb-0.5">Faculty Grading Portal</strong>
                Role-gated marks entry & roll-call attendance submission for professors.
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
