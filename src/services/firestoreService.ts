import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  onSnapshot,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { User, StudentStatus, StudyMaterial, ProfileEditRequest, TimetableSlot } from '../types';
import { initialTimetable, initialMaterials } from '../../server/initialData';

const USERS_COL = 'users';
const MATERIALS_COL = 'materials';
const REQUESTS_COL = 'profileRequests';
const TIMETABLE_COL = 'timetable';

export const firestoreService = {
  // 1. Single User Profile (Only accessible by the owner student or an admin)
  async getUserProfile(uid: string): Promise<User | null> {
    try {
      const snap = await getDoc(doc(db, USERS_COL, uid));
      if (!snap.exists()) return null;
      return snap.data() as User;
    } catch (err) {
      handleFirestoreError(err, OperationType.GET, `${USERS_COL}/${uid}`);
      return null;
    }
  },

  async saveUserProfile(user: User): Promise<void> {
    try {
      await setDoc(doc(db, USERS_COL, user.id), {
        ...user,
        updatedAt: new Date().toISOString(),
      }, { merge: true });
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `${USERS_COL}/${user.id}`);
      throw err;
    }
  },

  listenToUserProfile(uid: string, callback: (user: User | null) => void) {
    return onSnapshot(
      doc(db, USERS_COL, uid),
      (snap) => {
        if (snap.exists()) {
          callback(snap.data() as User);
        } else {
          callback(null);
        }
      },
      (error) => {
        handleFirestoreError(error, OperationType.GET, `${USERS_COL}/${uid}`);
      }
    );
  },

  // 2. Admin-Only Student Directory Stream
  listenToAllStudents(callback: (students: User[]) => void) {
    // Initial fetch from backend REST API
    fetch('/api/v1/students')
      .then(r => r.json())
      .then(res => {
        if (res.success && res.data && res.data.length > 0) {
          callback(res.data);
        }
      })
      .catch(() => {});

    return onSnapshot(
      collection(db, USERS_COL),
      (snap) => {
        if (!snap.empty) {
          const list: User[] = [];
          snap.forEach(d => {
            list.push(d.data() as User);
          });
          callback(list);
        }
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, USERS_COL);
      }
    );
  },

  async updateStudentStatus(
    uid: string,
    status: StudentStatus,
    options?: { rejectionReason?: string; freezeReason?: string; unfreezeReason?: string; performedBy?: string }
  ): Promise<void> {
    try {
      // 1. Update Firestore
      const updateData: any = {
        status,
        updatedAt: new Date().toISOString(),
      };
      if (options?.rejectionReason) {
        updateData.rejectionReason = options.rejectionReason;
      }
      if (status === 'FROZEN') {
        updateData.freezeReason = options?.freezeReason || 'Administrative restriction applied pending review.';
        updateData.frozenAt = new Date().toISOString();
        updateData.frozenBy = options?.performedBy || 'BMCE Academic Administrator';
      } else if (status === 'ACTIVE') {
        updateData.freezeReason = null;
        updateData.frozenAt = null;
        updateData.frozenBy = null;
        updateData.approvedAt = new Date().toISOString();
        updateData.approvedBy = options?.performedBy || 'BMCE Academic Administrator';
      }

      await updateDoc(doc(db, USERS_COL, uid), updateData);

      // 2. Sync to Backend REST API so status transitions & audit logs trigger immediately
      try {
        await fetch(`/api/v1/students/${uid}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            status,
            rejectionReason: options?.rejectionReason,
            freezeReason: options?.freezeReason,
            unfreezeReason: options?.unfreezeReason,
            performedBy: options?.performedBy,
          }),
        });
      } catch (apiErr) {
        console.warn('Backend sync note:', apiErr);
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `${USERS_COL}/${uid}`);
      throw err;
    }
  },

  async deleteStudent(uid: string): Promise<void> {
    try {
      // 1. Delete from Firestore users collection
      await deleteDoc(doc(db, USERS_COL, uid));

      // 2. Synchronize deletion with backend REST API
      const res = await fetch(`/api/v1/students/${uid}`, { method: 'DELETE' });
      if (!res.ok) {
        console.warn(`Backend delete returned status ${res.status}`);
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `${USERS_COL}/${uid}`);
      throw err;
    }
  },

  // 3. Study Materials
  listenToMaterials(callback: (materials: StudyMaterial[]) => void) {
    return onSnapshot(
      collection(db, MATERIALS_COL),
      (snap) => {
        if (snap.empty) {
          callback(initialMaterials);
          return;
        }
        const list: StudyMaterial[] = [];
        snap.forEach(d => {
          list.push({ id: d.id, ...d.data() } as StudyMaterial);
        });
        callback(list);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, MATERIALS_COL);
        callback(initialMaterials);
      }
    );
  },

  async addMaterial(mat: Partial<StudyMaterial>): Promise<void> {
    const id = `mat_${Date.now()}`;
    try {
      await setDoc(doc(db, MATERIALS_COL, id), {
        ...mat,
        id,
        uploadDate: new Date().toISOString().split('T')[0],
        downloadCount: 0,
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `${MATERIALS_COL}/${id}`);
      throw err;
    }
  },

  async deleteMaterial(id: string): Promise<void> {
    try {
      await deleteDoc(doc(db, MATERIALS_COL, id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `${MATERIALS_COL}/${id}`);
      throw err;
    }
  },

  // 4. Profile Edit Requests
  // Admin sees all requests
  listenToAllProfileRequests(callback: (reqs: ProfileEditRequest[]) => void) {
    return onSnapshot(
      collection(db, REQUESTS_COL),
      (snap) => {
        const list: ProfileEditRequest[] = [];
        snap.forEach(d => {
          list.push({ id: d.id, ...d.data() } as ProfileEditRequest);
        });
        callback(list);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, REQUESTS_COL);
      }
    );
  },

  // Student sees only their own requests (Strict Privacy)
  listenToStudentRequests(studentDbId: string, callback: (reqs: ProfileEditRequest[]) => void) {
    const q = query(collection(db, REQUESTS_COL), where('studentDbId', '==', studentDbId));
    return onSnapshot(
      q,
      (snap) => {
        const list: ProfileEditRequest[] = [];
        snap.forEach(d => {
          list.push({ id: d.id, ...d.data() } as ProfileEditRequest);
        });
        callback(list);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, REQUESTS_COL);
      }
    );
  },

  async submitProfileRequest(payload: Partial<ProfileEditRequest>): Promise<void> {
    const id = `req_${Date.now()}`;
    try {
      await setDoc(doc(db, REQUESTS_COL, id), {
        ...payload,
        id,
        status: 'PENDING',
        requestedAt: new Date().toISOString(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `${REQUESTS_COL}/${id}`);
      throw err;
    }
  },

  async resolveProfileRequest(
    reqId: string,
    status: 'APPROVED' | 'REJECTED',
    adminRemarks: string,
    studentDbId?: string,
    changes?: any
  ): Promise<void> {
    try {
      await updateDoc(doc(db, REQUESTS_COL, reqId), {
        status,
        adminRemarks,
      });

      if (status === 'APPROVED' && studentDbId && changes) {
        const updates: any = { updatedAt: new Date().toISOString() };
        if (changes.phone) updates.phone = changes.phone;
        if (changes.address) updates.address = changes.address;
        if (changes.name) updates.name = changes.name;
        await updateDoc(doc(db, USERS_COL, studentDbId), updates);
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `${REQUESTS_COL}/${reqId}`);
      throw err;
    }
  },

  // 5. Timetable (Public Read)
  listenToTimetable(callback: (slots: TimetableSlot[]) => void) {
    return onSnapshot(
      collection(db, TIMETABLE_COL),
      (snap) => {
        if (snap.empty) {
          callback(initialTimetable);
          return;
        }
        const list: TimetableSlot[] = [];
        snap.forEach(d => {
          list.push({ id: d.id, ...d.data() } as TimetableSlot);
        });
        callback(list);
      },
      (error) => {
        callback(initialTimetable);
      }
    );
  },

  // 6. Seed initial study materials and timetable if empty
  async seedInitialDataIfAdmin() {
    try {
      const matSnap = await getDocs(collection(db, MATERIALS_COL));
      if (matSnap.empty) {
        for (const mat of initialMaterials) {
          await setDoc(doc(db, MATERIALS_COL, mat.id), mat);
        }
      }
      const ttSnap = await getDocs(collection(db, TIMETABLE_COL));
      if (ttSnap.empty) {
        for (const slot of initialTimetable) {
          await setDoc(doc(db, TIMETABLE_COL, slot.id), slot);
        }
      }
    } catch (e) {
      // Ignore if not admin or already seeded
    }
  },
};
