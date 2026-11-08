import { useEffect, useMemo, useState } from 'react';
import type { SemesterScope, StudyMaterial, TimetableSlot } from '../../types';
import { contentService } from '../../services/contentService';

export interface CourseOption {
  code: string;
  name: string;
}

export const useTimetableSlots = (semester: SemesterScope): TimetableSlot[] => {
  const [slots, setSlots] = useState<TimetableSlot[]>([]);

  useEffect(() => {
    const unsubscribe = contentService.listenTimetable(
      { semester, deptCode: 'ALL', batch: 'ALL' },
      setSlots
    );
    return () => unsubscribe();
  }, [semester]);

  return slots;
};

export const useCourseOptions = (
  semester: SemesterScope,
  materials: StudyMaterial[]
): CourseOption[] => {
  const slots = useTimetableSlots(semester);

  return useMemo(() => {
    const map = new Map<string, string>();
    slots.forEach(slot => {
      if (slot.subjectCode && !map.has(slot.subjectCode)) {
        map.set(slot.subjectCode, slot.subjectName || slot.subjectCode);
      }
    });
    materials.forEach(material => {
      if (material.subjectCode && !map.has(material.subjectCode)) {
        map.set(material.subjectCode, material.subjectName || material.subjectCode);
      }
    });
    return Array.from(map.entries())
      .map(([code, name]) => ({ code, name }))
      .sort((a, b) => a.code.localeCompare(b.code));
  }, [slots, materials]);
};
