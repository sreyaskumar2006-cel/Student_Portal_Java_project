"use client";

import React, { useState, useEffect, Fragment } from 'react';
import { useAuth } from '../../context/AuthContext';

interface TimetableSlot {
  id: string;
  day: 'Monday' | 'Tuesday' | 'Wednesday' | 'Thursday' | 'Friday';
  period: number;
  courseCode: string;
  courseName: string;
  faculty: string;
  room: string;
  studentCount: number;
  status: 'SCHEDULED' | 'CANCELLED' | 'RESCHEDULED';
}

interface Timetable {
  id: string;
  name: string;
  semester: number;
  year: string;
  slots: TimetableSlot[];
}

interface TimetableSlotForm {
  day: 'Monday' | 'Tuesday' | 'Wednesday' | 'Thursday' | 'Friday';
  period: number;
  courseCode: string;
  courseName: string;
  faculty: string;
  room: string;
}

interface TimetablePageProps {
  onRefresh?: () => void;
}

export const AdminTimetablesPage: React.FC<TimetablePageProps> = ({
  onRefresh,
}) => {
  const { isAdmin } = useAuth();
  const [timetables, setTimetables] = useState<Timetable[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTimetable, setActiveTimetable] = useState<Timetable | null>(null);
  const [search, setSearch] = useState('');
  const [filterSemester, setFilterSemester] = useState<number | null>(null);

  useEffect(() => {
    loadTimetables();
  }, []);

  const loadTimetables = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/timetables', {
        method: 'GET',
        headers: { 'Content-Type': 'application/json' },
      });
      const data = await res.json();
      if (data.success) {
        setTimetables(data.timetables || []);
        if (data.active) {
          setActiveTimetable(data.active);
        }
      }
    } catch (err) {
      console.error('Failed to load timetables:', err);
    } finally {
      setLoading(false);
    }
  };

  const slotsToRender = activeTimetable?.slots || [];
  const filteredSlots = slotsToRender.filter((slot) => {
    const matchesSearch =
      slot.courseCode.toLowerCase().includes(search.toLowerCase()) ||
      slot.courseName.toLowerCase().includes(search.toLowerCase()) ||
      slot.room.toLowerCase().includes(search.toLowerCase());
    const matchesSemester = filterSemester === null || String(slot.courseCode).includes(`S${filterSemester}`);
    return matchesSearch && matchesSemester;
  });

  const handleAddSlot = () => {
    if (!activeTimetable) {
      alert('Please select a timetable first');
      return;
    }
    const newSlot: TimetableSlot = {
      id: Date.now().toString(),
      day: 'Monday',
      period: 1,
      courseCode: '',
      courseName: '',
      faculty: '',
      room: '',
      studentCount: 0,
      status: 'SCHEDULED',
    };
    alert('Add slot feature - course: ' + newSlot.courseCode);
  };

  const handleDeleteSlot = (slotId: string) => {
    if (!activeTimetable) return;
    alert('Delete slot feature - ID: ' + slotId);
  };

  const handleEditSlot = (slotId: string) => {
    if (!activeTimetable) return;
    alert('Edit slot feature - ID: ' + slotId);
  };

  if (loading) {
    return (
      <div className="p-8 text-center">
        <div className="h-12 w-12 animate-spin rounded-full border-4 border-primary/20 border-t-primary mx-auto mb-4" />
        <p className="text-base text-on-surface">Loading timetables...</p>
      </div>
    );
  }

  const timetableListStyle = (
    'rounded-lg border border-white/[0.06] bg-surface-container-high px-4 py-3 text-sm transition-colors hover:bg-white/[0.04]'
  );

  return (
    <div className="p-4">
      <h2 className="font-bold text-lg text-on-surface mb-4">
        Timetable Management
      </h2>

      {/* Timetable Selection */}
      {activeTimetable ? (
        <div className="glass-panel rounded-xl p-4 border border-white/[0.07] mb-6">
          <div className="flex items-center justify-between mb-3">
            <span className="font-medium text-on-surface">
              Active Timetable: {activeTimetable.name} - Semester {activeTimetable.semester}
            </span>
            <button
              className="text-primary text-[10px] hover:underline"
              onClick={() => setActiveTimetable(null)}
            >
              Change
            </button>
          </div>
          <p className="text-sm text-on-surface/60">
            {activeTimetable.slots.length} slots scheduled for {activeTimetable.semester}th semester
          </p>
        </div>
      ) : (
        <div className="glass-panel rounded-xl p-4 border border-white/[0.07] mb-6">
          <h3 className="font-medium text-on-surface mb-3">Select Timetable</h3>
          <p className="text-sm text-on-surface/60">No active timetable selected</p>
          <p className="mt-2 text-[10px] uppercase tracking-wider text-on-surface/60">
            Create or select a timetable to manage slots
          </p>
        </div>
      )}

      {/* Add Slot Button */}
      {activeTimetable ? (
        <button
          className="rounded-lg border border-white/[0.06] bg-surface-container-high px-4 py-2 text-sm font-medium transition-colors hover:bg-white/[0.04] hover:text-on-surface w-full mb-3"
          onClick={() => handleAddSlot()}
        >
          Add Slot
        </button>
      ) : (
        <p className="text-sm text-on-surface/60">Select a timetable above to add slots</p>
      )}

      {/* Slots Table */}
      {activeTimetable ? (
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-white/[0.07]">
            <thead>
              <tr className="bg-surface/90">
                <th className="p-3 text-[10px] uppercase tracking-wider text-on-surface/60">
                  Day
                </th>
                <th className="p-3 text-[10px] uppercase tracking-wider text-on-surface/60">
                  Period
                </th>
                <th className="p-3 text-[10px] uppercase tracking-wider text-on-surface/60">
                  Course Code
                </th>
                <th className="p-3 text-[10px] uppercase tracking-wider text-on-surface/60">
                  Course Name
                </th>
                <th className="p-3 text-[10px] uppercase tracking-wider text-on-surface/60">
                  Faculty
                </th>
                <th className="p-3 text-[10px] uppercase tracking-wider text-on-surface/60">
                  Room
                </th>
                <th className="p-3 text-[10px] uppercase tracking-wider text-on-surface/60">
                  Students
                </th>
                <th className="p-3 text-[10px] uppercase tracking-wider text-on-surface/60">
                  Status
                </th>
                <th className="p-3 text-[10px] uppercase tracking-wider text-on-surface/60">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody>
              {filteredSlots.map((slot) => (
                <Fragment key={slot.id}>
                  <tr
                    className="border-b border-white/[0.05] hover:bg-white/[0.02] transition-colors"
                  >
                    <td className="p-3 text-[10px] text-on-surface/60">
                      {slot.day}
                    </td>
                    <td className="p-3 text-[10px] font-mono uppercase tracking-wider text-on-surface/60">
                      P{slot.period}
                    </td>
                    <td className="p-3 font-mono text-[9px] uppercase tracking-wider text-on-surface/60">
                      {slot.courseCode}
                    </td>
                    <td className="p-3 font-medium cursor-pointer text-on-surface hover:underline">
                      {slot.courseName}
                    </td>
                    <td className="p-3 text-[10px] text-on-surface/60">
                      {slot.faculty}
                    </td>
                    <td className="p-3 text-[10px] text-on-surface/60">
                      {slot.room}
                    </td>
                    <td className="p-3 text-[10px] text-on-surface/60">
                      {slot.studentCount}
                    </td>
                    <td className="p-3">
                      <span
                        className={
                          slot.status === 'SCHEDULED'
                            ? 'px-2 py-1 rounded text-[9px] font-medium bg-primary/10 text-primary'
                            : slot.status === 'CANCELLED'
                              ? 'px-2 py-1 rounded text-[9px] font-medium bg-error/10 text-error'
                              : 'px-2 py-1 rounded text-[9px] font-medium bg-warning/10 text-warning'
                        }
                      >
                        {slot.status}
                      </span>
                    </td>
                    <td className="p-3">
                      <button
                        className="text-primary text-[10px] hover:underline mr-1"
                        title="Edit slot"
                      >
                        Edit
                      </button>
                      <button
                        className="text-error text-[10px] hover:underline ml-1"
                        title="Delete slot"
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                  <tr className="bg-white/[0.03]">
                    <td colSpan={8} className="p-3 text-on-surface/60 font-mono text-xs">
                      <strong>Slot Details:</strong> {slot.day} Period {slot.period} - {slot.courseCode} {slot.courseName} in {slot.room} (Faculty: {slot.faculty}, Students: {slot.studentCount})
                    </td>
                  </tr>
                </Fragment>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="p-8 text-center">
          <p className="text-base text-on-surface">
            No timetable selected. Please create a new timetable or select an existing one.
          </p>
        </div>
      )}

      {/* Semester Filter */}
      {activeTimetable ? (
        <div className="mt-6">
          <p className="text-sm text-on-surface/60">
            Filter by semester: {'S'}{activeTimetable.semester}
          </p>
        </div>
      ) : (
        <div className="mt-6">
          <p className="text-sm text-on-surface/60">Create a timetable to apply filters</p>
        </div>
      )}

      {/* Timetable Creation Section */}
      {activeTimetable ? (
        <div className="mt-8 glass-panel rounded-xl p-6 border border-white/[0.07]">
          <h3 className="font-medium text-on-surface mb-4">Add New Slot</h3>
          <div className="grid grid-cols-2 gap-3 mb-4">
            <div>
              <label className="block text-[10px] uppercase tracking-wider text-on-surface/60 mb-1">
                Day
              </label>
              <select
                className="rounded-lg border border-white/[0.06] bg-surface-container-high px-2 py-1 text-[10px] focus:outline-none focus:ring-2 focus:ring-primary transition-colors"
              >
                <option value="Monday">Monday</option>
                <option value="Tuesday">Tuesday</option>
                <option value="Wednesday">Wednesday</option>
                <option value="Thursday">Thursday</option>
                <option value="Friday">Friday</option>
              </select>
            </div>
            <div>
              <label className="block text-[10px] uppercase tracking-wider text-on-surface/60 mb-1">
                Period
              </label>
              <select
                className="rounded-lg border border-white/[0.06] bg-surface-container-high px-2 py-1 text-[10px] focus:outline-none focus:ring-2 focus:ring-primary transition-colors"
              >
                <option value="1">1</option>
                <option value="2">2</option>
                <option value="3">3</option>
                <option value="4">4</option>
                <option value="5">5</option>
                <option value="6">6</option>
                <option value="7">7</option>
                <option value="8">8</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3 mb-4">
            <div>
              <label className="block text-[10px] uppercase tracking-wider text-on-surface/60 mb-1">
                Course Code
              </label>
              <input
                type="text"
                placeholder="e.g., CS101"
                className="w-full rounded-lg border border-white/[0.06] bg-surface-container-high px-2 py-2 text-[10px] focus:outline-none focus:ring-2 focus:ring-primary transition-colors"
              />
            </div>
            <div>
              <label className="block text-[10px] uppercase tracking-wider text-on-surface/60 mb-1">
                Room
              </label>
              <input
                type="text"
                placeholder="e.g., A-201"
                className="w-full rounded-lg border border-white/[0.06] bg-surface-container-high px-2 py-2 text-[10px] focus:outline-none focus:ring-2 focus:ring-primary transition-colors"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[10px] uppercase tracking-wider text-on-surface/60 mb-1">
                Faculty
              </label>
              <input
                type="text"
                placeholder="e.g., Prof. Smith"
                className="w-full rounded-lg border border-white/[0.06] bg-surface-container-high px-2 py-2 text-[10px] focus:outline-none focus:ring-2 focus:ring-primary transition-colors"
              />
            </div>
            <div>
              <label className="block text-[10px] uppercase tracking-wider text-on-surface/60 mb-1">
                Student Count
              </label>
              <input
                type="number"
                min="0"
                className="w-full rounded-lg border border-white/[0.06] bg-surface-container-high px-2 py-2 text-[10px] focus:outline-none focus:ring-2 focus:ring-primary transition-colors"
              />
            </div>
          </div>
          <div className="mt-4">
            <button
              className="w-full rounded-lg border border-primary bg-primary px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-primary/90"
            >
              Add Slot to Timetable
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
};

export default AdminTimetablesPage;