import {
  collection,
  doc,
  setDoc,
  deleteDoc,
  onSnapshot,
  query,
  where,
  writeBatch,
  type DocumentData,
  type Query,
} from 'firebase/firestore';
import {
  ref as storageRef,
  uploadBytesResumable,
  getDownloadURL,
  deleteObject,
} from 'firebase/storage';
import { auth, db, storage, handleFirestoreError, OperationType } from '../firebase';
import type {
  Announcement,
  AttendanceRecord,
  AuditAction,
  AuditLogEntry,
  BatchScope,
  DeptCode,
  FeeRecord,
  MarksRecord,
  SemesterScope,
  StudyMaterial,
  TimetableSlot,
} from '../types';

const COL = {
  materials: 'materials',
  announcements: 'announcements',
  timetable: 'timetable',
  examNotices: 'examNotices',
  marks: 'marks',
  attendance: 'attendance',
  fees: 'fees',
  auditLogs: 'auditLogs',
} as const;

export const toScopeToken = (semester: SemesterScope): string =>
  semester === 'ALL' ? 'all' : `s${semester}`;

export const scopeToStoragePath = (
  semester: SemesterScope,
  deptCode: DeptCode,
  courseCode: string,
  fileName: string
): string => {
  const course = slugPart(courseCode || 'general');
  return `content/${toScopeToken(semester)}/${deptCode}/${course}/${Date.now()}-${slugPart(fileName)}`;
};

export const slugPart = (value: string): string =>
  value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48) || 'item';

export const makeTimetableId = (
  semester: SemesterScope,
  deptCode: DeptCode,
  batch: BatchScope,
  day: string,
  periodIndex: number
): string => [toScopeToken(semester), deptCode, batch, day, `p${periodIndex}`].join('-');

export const makeMarksId = (
  semester: SemesterScope,
  deptCode: DeptCode,
  studentUid: string,
  courseCode: string,
  series: string
): string => [toScopeToken(semester), deptCode, studentUid, slugPart(courseCode), series].join('-');

export const makeAttendanceId = (
  semester: SemesterScope,
  deptCode: DeptCode,
  studentUid: string,
  courseCode: string
): string => [toScopeToken(semester), deptCode, studentUid, slugPart(courseCode)].join('-');

export const makeFeeId = (studentUid: string, semester: SemesterScope): string =>
  `${studentUid}-${toScopeToken(semester)}`;

const newId = (): string => {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
};

const semesterClause = (
  semester: SemesterScope
): [string, 'in', (number | 'ALL')[]] | null =>
  semester === 'ALL' ? null : ['semester', 'in', [semester, 'ALL']];

const buildQuery = (
  colName: string,
  semester: SemesterScope,
  extraEqual: Array<[string, unknown]> = []
): Query<DocumentData> => {
  const clauses: any[] = [];
  const semesterFilter = semesterClause(semester);
  if (semesterFilter) clauses.push(where(...semesterFilter));
  extraEqual.forEach(([field, value]) => {
    if (value !== undefined && value !== null && value !== 'ALL') {
      clauses.push(where(field, '==', value));
    }
  });
  return clauses.length > 0
    ? query(collection(db, colName), ...clauses)
    : query(collection(db, colName));
};

const timestampOf = (value: unknown): number => {
  if (typeof value === 'string') {
    const parsed = Date.parse(value);
    return Number.isNaN(parsed) ? 0 : parsed;
  }
  return 0;
};

export const logAudit = async (
  entry: Omit<AuditLogEntry, 'id' | 'createdAt' | 'source'> & { source?: 'client' | 'server' }
): Promise<void> => {
  try {
    const id = newId();
    await setDoc(doc(db, COL.auditLogs, id), {
      ...entry,
      id,
      createdAt: new Date().toISOString(),
      source: entry.source ?? 'client',
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, COL.auditLogs);
  }
};

const auditActor = (actorName?: string) => ({
  actorUid: auth.currentUser?.uid ?? 'unknown',
  actorName: actorName || auth.currentUser?.displayName || auth.currentUser?.email || 'Administrator',
});

export interface MaterialUploadMeta {
  title: string;
  description?: string;
  courseCode: string;
  courseName: string;
  category: StudyMaterial['category'];
  semester: SemesterScope;
  deptCode?: DeptCode;
  batch?: BatchScope;
  uploadedByName?: string;
}

export const contentService = {
  // ----------------------------- Study materials -----------------------------
  listenMaterials(
    options: { semester: SemesterScope; deptCode?: DeptCode; category?: string },
    callback: (materials: StudyMaterial[]) => void
  ) {
    const q = buildQuery(COL.materials, options.semester, [
      ['deptCode', options.deptCode],
      ['category', options.category],
    ]);
    return onSnapshot(
      q,
      snap => {
        const list: StudyMaterial[] = [];
        snap.forEach(d => list.push({ id: d.id, ...d.data() } as StudyMaterial));
        list.sort((a, b) => timestampOf(b.uploadDate) - timestampOf(a.uploadDate));
        callback(list);
      },
      error => handleFirestoreError(error, OperationType.LIST, COL.materials)
    );
  },

  async uploadMaterial(
    file: File,
    meta: MaterialUploadMeta,
    onProgress?: (percent: number) => void
  ): Promise<StudyMaterial> {
    const deptCode: DeptCode = meta.deptCode ?? 'ALL';
    const batch: BatchScope = meta.batch ?? 'ALL';
    const storagePath = scopeToStoragePath(meta.semester, deptCode, meta.courseCode, file.name);
    const task = uploadBytesResumable(storageRef(storage, storagePath), file, {
      contentType: file.type || 'application/octet-stream',
    });

    task.on('state_changed', snapshot => {
      if (snapshot.totalBytes > 0) {
        onProgress?.(Math.round((snapshot.bytesTransferred / snapshot.totalBytes) * 100));
      }
    });

    await task;
    const downloadUrl = await getDownloadURL(task.snapshot.ref);

    const id = newId();
    const now = new Date().toISOString();
    const record: StudyMaterial = {
      id,
      title: meta.title,
      description: meta.description ?? '',
      subjectCode: meta.courseCode,
      subjectName: meta.courseName,
      courseName: meta.courseName,
      category: meta.category,
      semester: meta.semester,
      deptCode,
      batch,
      fileName: file.name,
      fileSize: formatBytes(file.size),
      fileSizeBytes: file.size,
      mimeType: file.type,
      fileType: inferFileType(file.name),
      storagePath,
      downloadUrl,
      fileUrl: downloadUrl,
      uploadedBy: auth.currentUser?.uid ?? 'unknown',
      uploadedRole: 'ADMIN',
      uploadedByName: meta.uploadedByName ?? auth.currentUser?.displayName ?? 'Administrator',
      uploadDate: now.split('T')[0],
      downloadCount: 0,
    };

    try {
      await setDoc(doc(db, COL.materials, id), record);
      await logAudit({
        ...auditActor(meta.uploadedByName),
        action: 'UPLOAD',
        targetCollection: COL.materials,
        targetId: id,
        summary: `Uploaded ${record.fileName} for ${record.subjectCode} (${String(record.semester)})`,
      });
      return record;
    } catch (err) {
      await deleteObject(storageRef(storage, storagePath)).catch(() => undefined);
      handleFirestoreError(err, OperationType.CREATE, `${COL.materials}/${id}`);
      throw err;
    }
  },

  async deleteMaterial(id: string, storagePath?: string): Promise<void> {
    try {
      if (storagePath) {
        await deleteObject(storageRef(storage, storagePath)).catch(() => undefined);
      }
      await deleteDoc(doc(db, COL.materials, id));
      await logAudit({
        ...auditActor(),
        action: 'DELETE',
        targetCollection: COL.materials,
        targetId: id,
        summary: `Deleted study material ${id}`,
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `${COL.materials}/${id}`);
      throw err;
    }
  },

  // ------------------------------ Announcements ------------------------------
  listenAnnouncements(
    options: { semester: SemesterScope; includeDrafts?: boolean },
    callback: (announcements: Announcement[]) => void
  ) {
    const q = buildQuery(COL.announcements, options.semester);
    return onSnapshot(
      q,
      snap => {
        const list: Announcement[] = [];
        snap.forEach(d => {
          const item = { id: d.id, ...d.data() } as Announcement;
          if (options.includeDrafts || item.status === 'PUBLISHED') list.push(item);
        });
        list.sort((a, b) => {
          if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
          return timestampOf(b.publishAt) - timestampOf(a.publishAt);
        });
        callback(list);
      },
      error => handleFirestoreError(error, OperationType.LIST, COL.announcements)
    );
  },

  async saveAnnouncement(
    payload: Partial<Announcement> & { id?: string; publishNow?: boolean },
    authorName?: string
  ): Promise<Announcement> {
    const now = new Date().toISOString();
    const id = payload.id ?? newId();
    const status = payload.publishNow
      ? 'PUBLISHED'
      : payload.status ?? 'DRAFT';
    const record: Announcement = {
      id,
      title: payload.title ?? 'Untitled announcement',
      body: payload.body ?? '',
      type: payload.type ?? 'GENERAL',
      priority: payload.priority ?? 'NORMAL',
      pinned: payload.pinned ?? false,
      status,
      publishAt: payload.publishNow ? now : payload.publishAt ?? now,
      expiresAt: payload.expiresAt,
      semester: payload.semester ?? 'ALL',
      deptCode: payload.deptCode ?? 'ALL',
      batch: payload.batch ?? 'ALL',
      authorUid: payload.authorUid ?? auth.currentUser?.uid ?? 'unknown',
      authorName: authorName ?? payload.authorName ?? auth.currentUser?.displayName ?? 'Administrator',
      createdAt: payload.createdAt ?? now,
      updatedAt: now,
    };

    try {
      await setDoc(doc(db, COL.announcements, id), record);
      await logAudit({
        ...auditActor(authorName),
        action: status === 'PUBLISHED' ? 'PUBLISH' : 'CREATE',
        targetCollection: COL.announcements,
        targetId: id,
        summary: `${status === 'PUBLISHED' ? 'Published' : 'Saved'} announcement "${record.title}"`,
      });
      return record;
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `${COL.announcements}/${id}`);
      throw err;
    }
  },

  async deleteAnnouncement(id: string): Promise<void> {
    try {
      await deleteDoc(doc(db, COL.announcements, id));
      await logAudit({
        ...auditActor(),
        action: 'DELETE',
        targetCollection: COL.announcements,
        targetId: id,
        summary: `Deleted announcement ${id}`,
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `${COL.announcements}/${id}`);
      throw err;
    }
  },

  // -------------------------------- Timetable --------------------------------
  listenTimetable(
    options: { semester: SemesterScope; deptCode?: DeptCode; batch?: BatchScope },
    callback: (slots: TimetableSlot[]) => void
  ) {
    const q = buildQuery(COL.timetable, options.semester);
    return onSnapshot(
      q,
      snap => {
        const list: TimetableSlot[] = [];
        snap.forEach(d => {
          const slot = { id: d.id, ...d.data() } as TimetableSlot;
          const deptOk = !options.deptCode || options.deptCode === 'ALL'
            || !slot.deptCode || slot.deptCode === 'ALL' || slot.deptCode === options.deptCode;
          const batchOk = !options.batch || options.batch === 'ALL'
            || !slot.batch || slot.batch === 'ALL' || slot.batch === options.batch;
          if (deptOk && batchOk) list.push(slot);
        });
        callback(list);
      },
      error => handleFirestoreError(error, OperationType.LIST, COL.timetable)
    );
  },

  async upsertSlot(slot: TimetableSlot): Promise<TimetableSlot> {
    const semester = slot.semester ?? 'ALL';
    const deptCode = slot.deptCode ?? 'ALL';
    const batch = slot.batch ?? 'ALL';
    const id = slot.id || makeTimetableId(semester, deptCode, batch, slot.day, slot.periodIndex);
    const record: TimetableSlot = { ...slot, id, semester, deptCode, batch };

    try {
      await setDoc(doc(db, COL.timetable, id), record);
      await logAudit({
        ...auditActor(),
        action: 'UPDATE',
        targetCollection: COL.timetable,
        targetId: id,
        summary: `Saved ${slot.day} P${slot.periodIndex} ${slot.subjectCode}`,
      });
      return record;
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `${COL.timetable}/${id}`);
      throw err;
    }
  },

  async deleteSlot(id: string): Promise<void> {
    try {
      await deleteDoc(doc(db, COL.timetable, id));
      await logAudit({
        ...auditActor(),
        action: 'DELETE',
        targetCollection: COL.timetable,
        targetId: id,
        summary: `Deleted timetable slot ${id}`,
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `${COL.timetable}/${id}`);
      throw err;
    }
  },

  // --------------------------------- Marks -----------------------------------
  listenMarks(
    options: { semester: SemesterScope; courseCode?: string },
    callback: (records: MarksRecord[]) => void
  ) {
    const q = buildQuery(COL.marks, options.semester, [['courseCode', options.courseCode]]);
    return onSnapshot(
      q,
      snap => {
        const list: MarksRecord[] = [];
        snap.forEach(d => list.push({ id: d.id, ...d.data() } as MarksRecord));
        callback(list);
      },
      error => handleFirestoreError(error, OperationType.LIST, COL.marks)
    );
  },

  async saveMarksBatch(
    rows: Array<Omit<MarksRecord, 'id' | 'updatedAt' | 'updatedBy'> & { id?: string }>,
    actorName?: string
  ): Promise<number> {
    const now = new Date().toISOString();
    const actorUid = auth.currentUser?.uid ?? 'unknown';
    const chunkSize = 400;
    let written = 0;

    try {
      for (let offset = 0; offset < rows.length; offset += chunkSize) {
        const batch = writeBatch(db);
        rows.slice(offset, offset + chunkSize).forEach(row => {
          const id = row.id ?? makeMarksId(
            row.semester,
            row.deptCode,
            row.studentUid,
            row.courseCode,
            row.series
          );
          batch.set(doc(db, COL.marks, id), {
            ...row,
            id,
            updatedBy: actorUid,
            updatedAt: now,
          });
          written += 1;
        });
        await batch.commit();
      }
      await logAudit({
        ...auditActor(actorName),
        action: 'UPDATE',
        targetCollection: COL.marks,
        targetId: `batch-${Date.now()}`,
        summary: `Committed ${written} marks record(s)`,
      });
      return written;
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, COL.marks);
      throw err;
    }
  },

  // ------------------------------- Attendance --------------------------------
  listenAttendance(
    options: { semester: SemesterScope; courseCode?: string },
    callback: (records: AttendanceRecord[]) => void
  ) {
    const q = buildQuery(COL.attendance, options.semester, [['courseCode', options.courseCode]]);
    return onSnapshot(
      q,
      snap => {
        const list: AttendanceRecord[] = [];
        snap.forEach(d => list.push({ id: d.id, ...d.data() } as AttendanceRecord));
        callback(list);
      },
      error => handleFirestoreError(error, OperationType.LIST, COL.attendance)
    );
  },

  async saveAttendanceBatch(
    rows: Array<Omit<AttendanceRecord, 'id' | 'updatedAt' | 'updatedBy' | 'percentage'> & { id?: string }>
  ): Promise<number> {
    const now = new Date().toISOString();
    const actorUid = auth.currentUser?.uid ?? 'unknown';
    const chunkSize = 400;
    let written = 0;

    try {
      for (let offset = 0; offset < rows.length; offset += chunkSize) {
        const batch = writeBatch(db);
        rows.slice(offset, offset + chunkSize).forEach(row => {
          const id = row.id ?? makeAttendanceId(
            row.semester,
            row.deptCode,
            row.studentUid,
            row.courseCode
          );
          const percentage = row.held > 0 ? Math.round((row.attended / row.held) * 1000) / 10 : 0;
          batch.set(doc(db, COL.attendance, id), {
            ...row,
            id,
            percentage,
            updatedBy: actorUid,
            updatedAt: now,
          });
          written += 1;
        });
        await batch.commit();
      }
      await logAudit({
        ...auditActor(),
        action: 'UPDATE',
        targetCollection: COL.attendance,
        targetId: `batch-${Date.now()}`,
        summary: `Committed ${written} attendance record(s)`,
      });
      return written;
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, COL.attendance);
      throw err;
    }
  },

  listenFees(
    options: { semester: SemesterScope },
    callback: (records: FeeRecord[]) => void
  ) {
    const q = buildQuery(COL.fees, options.semester);
    return onSnapshot(
      q,
      snap => {
        const list: FeeRecord[] = [];
        snap.forEach(d => list.push({ id: d.id, ...d.data() } as FeeRecord));
        callback(list);
      },
      error => handleFirestoreError(error, OperationType.LIST, COL.fees)
    );
  },

  async saveFee(record: Omit<FeeRecord, 'id' | 'updatedAt' | 'updatedBy' | 'status'>): Promise<FeeRecord> {
    const now = new Date().toISOString();
    const id = makeFeeId(record.studentUid, record.semester);
    const status: FeeRecord['status'] = record.paid <= 0
      ? 'PENDING'
      : record.paid >= record.total
        ? 'PAID'
        : 'PARTIAL';
    const next: FeeRecord = {
      ...record,
      id,
      status,
      updatedBy: auth.currentUser?.uid ?? 'unknown',
      updatedAt: now,
    };
    try {
      await setDoc(doc(db, COL.fees, id), next);
      await logAudit({
        ...auditActor(),
        action: 'UPDATE',
        targetCollection: COL.fees,
        targetId: id,
        summary: `Fee record updated for ${record.studentId}`,
      });
      return next;
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `${COL.fees}/${id}`);
      throw err;
    }
  },

  // --------------------------------- Audit -----------------------------------
  listenAuditLogs(
    options: { targetCollection?: string; max?: number } = {},
    callback: (entries: AuditLogEntry[]) => void
  ) {
    const q = buildQuery(COL.auditLogs, 'ALL', [['targetCollection', options.targetCollection]]);
    return onSnapshot(
      q,
      snap => {
        const list: AuditLogEntry[] = [];
        snap.forEach(d => list.push({ id: d.id, ...d.data() } as AuditLogEntry));
        list.sort((a, b) => timestampOf(b.createdAt) - timestampOf(a.createdAt));
        callback(options.max ? list.slice(0, options.max) : list);
      },
      error => handleFirestoreError(error, OperationType.LIST, COL.auditLogs)
    );
  },
};

function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  const index = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  const value = bytes / 1024 ** index;
  return `${value >= 10 || index === 0 ? Math.round(value) : value.toFixed(1)} ${units[index]}`;
}

function inferFileType(fileName: string): StudyMaterial['fileType'] {
  const lower = fileName.toLowerCase();
  if (lower.endsWith('.docx')) return 'docx';
  if (lower.endsWith('.pptx')) return 'pptx';
  return 'pdf';
}

export type { AuditAction };
