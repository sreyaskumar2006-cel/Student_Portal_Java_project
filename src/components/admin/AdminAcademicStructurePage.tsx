"use client";

import React, { useState, useEffect, Fragment } from 'react';
import { useAuth } from '../../context/AuthContext';

interface Department {
  id: string;
  name: string;
  code: string;
  facultyCount: number;
  studentCount: number;
  status: 'ACTIVE' | 'INACTIVE';
}

interface Course {
  id: string;
  name: string;
  code: string;
  department: string;
  semester: number;
  capacity: number;
  enrolled: number;
  status: 'ACTIVE' | 'INACTIVE';
}

interface AcademicYear {
  id: string;
  year: string;
  startDate: string;
  endDate: string;
  status: 'CURRENT' | 'PREVIOUS' | 'UPCOMING';
}

interface AcademicStructurePageProps {
  onRefresh?: () => void;
}

export const AdminAcademicStructurePage: React.FC<AcademicStructurePageProps> = ({
  onRefresh,
}) => {
  const { isAdmin } = useAuth();
  const [departments, setDepartments] = useState<Department[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [academicYears, setAcademicYears] = useState<AcademicYear[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState<'ALL'>('ALL');

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const [deptRes, courseRes, yearRes] = await Promise.all([
        fetch('/api/departments', { method: 'GET', headers: { 'Content-Type': 'application/json' } }),
        fetch('/api/courses', { method: 'GET', headers: { 'Content-Type': 'application/json' } }),
        fetch('/api/academic-years', { method: 'GET', headers: { 'Content-Type': 'application/json' } }),
      ]);

      const [deptData, courseData, yearData] = await Promise.all([
        deptRes.json(),
        courseRes.json(),
        yearRes.json(),
      ]);

      if (deptData.success) setDepartments(deptData.departments || []);
      if (courseData.success) setCourses(courseData.courses || []);
      if (yearData.success) setAcademicYears(yearData.years || []);
    } catch (err) {
      console.error('Failed to load academic structure:', err);
    } finally {
      setLoading(false);
    }
  };

  const filteredDepartments = departments.filter((dept) => {
    const matchesSearch =
      dept.name.toLowerCase().includes(search.toLowerCase()) ||
      dept.code.toLowerCase().includes(search.toLowerCase());
    const matchesStatus = filterStatus === 'ALL' || dept.status === filterStatus;
    return matchesSearch && matchesStatus;
  });

  const filteredCourses = courses.filter((course) => {
    const matchesSearch =
      course.name.toLowerCase().includes(search.toLowerCase()) ||
      course.code.toLowerCase().includes(search.toLowerCase());
    const matchesStatus = filterStatus === 'ALL' || course.status === filterStatus;
    return matchesSearch && matchesStatus;
  });

  const filteredAcademicYears = academicYears.filter((year) => {
    const matchesSearch = year.year.toLowerCase().includes(search.toLowerCase());
    const matchesStatus =
      filterStatus === 'ALL' || year.status === filterStatus;
    return matchesSearch && matchesStatus;
  });

  const handleToggleDepartmentStatus = async (deptId: string) => {
    try {
      const res = await fetch('/api/departments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'toggleStatus', deptId }),
      });
      const data = await res.json();
      if (data.success) {
        alert('Department status updated');
        loadData();
      } else {
        alert('Failed to update department status: ' + (data.message || ''));
      }
    } catch (err) {
      alert('Network error');
    }
  };

  const handleAddDepartment = () => {
    const newName = prompt('Enter department name:');
    if (newName) {
      alert('Add department feature - name: ' + newName);
    }
  };

  const handleAddCourse = () => {
    const newName = prompt('Enter course name:');
    if (newName) {
      alert('Add course feature - name: ' + newName);
    }
  };

  const handleAddAcademicYear = () => {
    const newYear = prompt('Enter academic year (e.g., 2024-2025):');
    if (newYear) {
      alert('Add academic year feature - year: ' + newYear);
    }
  };

  if (loading) {
    return (
      <div className="p-8 text-center">
        <div className="h-12 w-12 animate-spin rounded-full border-4 border-primary/20 border-t-primary mx-auto mb-4" />
        <p className="text-base text-on-surface">Loading academic structure...</p>
      </div>
    );
  }

  const buttonStyle = (
    'rounded-lg border border-white/[0.06] bg-surface-container-high px-3 py-2 text-sm font-medium transition-colors hover:bg-white/[0.04] hover:text-on-surface'
  );

  return (
    <div className="p-4">
      <h2 className="font-bold text-lg text-on-surface mb-4">
        Academic Structure
      </h2>

      <div className="flex flex-col sm:flex-row gap-2 mb-4">
        <input
          type="text"
          placeholder="Search by name, code, or department..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="flex-1 rounded-lg border border-white/[0.06] bg-surface-container-high px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary transition-colors"
          disabled={!isAdmin}
        />
        <select
          value={filterStatus}
          onChange={(e) => setFilterStatus('ALL')}
          disabled={!isAdmin}
          className="rounded-lg border border-white/[0.06] bg-surface-container-high px-3 py-2 text-sm ml-2 focus:outline-none focus:ring-2 focus:ring-primary transition-colors"
        >
          <option value="ALL">Status</option>
          <option value="ACTIVE">Active</option>
          <option value="INACTIVE">Inactive</option>
        </select>
      </div>

      {loading ? (
        <div className="p-8 text-center">
          <div className="h-12 w-12 animate-spin rounded-full border-4 border-primary/20 border-t-primary mx-auto mb-4" />
          <p className="text-base text-on-surface">Loading academic structure...</p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
            {/* Departments */}
            <div className="glass-panel rounded-xl p-4 border border-white/[0.07]">
              <h3 className="font-medium text-on-surface mb-3">Departments</h3>
              <p className="text-sm text-on-surface/60">
                {departments.length} departments
              </p>
              <button
                className={buttonStyle}
                onClick={() => handleAddDepartment()}
              >
                Add Department
              </button>
              <DepartmentTable
                departments={filteredDepartments}
                onToggleStatus={handleToggleDepartmentStatus}
              />
            </div>

            {/* Courses */}
            <div className="glass-panel rounded-xl p-4 border border-white/[0.07]">
              <h3 className="font-medium text-on-surface mb-3">Courses</h3>
              <p className="text-sm text-on-surface/60">
                {courses.length} courses
              </p>
              <button
                className={buttonStyle}
                onClick={() => handleAddCourse()}
              >
                Add Course
              </button>
              <CourseTable
                courses={filteredCourses}
              />
            </div>

            {/* Academic Years */}
            <div className="glass-panel rounded-xl p-4 border border-white/[0.07]">
              <h3 className="font-medium text-on-surface mb-3">Academic Years</h3>
              <p className="text-sm text-on-surface/60">
                {academicYears.length} academic years
              </p>
              <button
                className={buttonStyle}
                onClick={() => handleAddAcademicYear()}
              >
                Add Academic Year
              </button>
              <AcademicYearTable
                academicYears={filteredAcademicYears}
              />
            </div>
          </div>

          <div className="mt-6 text-right">
            <p className="text-sm text-on-surface/60">
              Showing filtered results{' '}
              {search.length > 0 ? '(with search)' : ''}
            </p>
          </div>
        </div>
      )}

      <div className="mt-6">
        <p className="text-sm text-on-surface/60">
          {departments.length} departments • {courses.length} courses • {academicYears.length} academic years
        </p>
      </div>
    </div>
  );
};

interface DepartmentTableProps {
  departments: Department[];
  onToggleStatus: (deptId: string) => void;
}

const DepartmentTable: React.FC<DepartmentTableProps> = ({
  departments,
  onToggleStatus,
}) => {
  return (
    <table className="min-w-full divide-y divide-white/[0.07]">
      <thead>
        <tr className="bg-surface/90">
          <th className="p-3 text-[10px] uppercase tracking-wider text-on-surface/60">
            Name
          </th>
          <th className="p-3 text-[10px] uppercase tracking-wider text-on-surface/60">
            Code
          </th>
          <th className="p-3 text-[10px] uppercase tracking-wider text-on-surface/60">
            Faculty
          </th>
          <th className="p-3 text-[10px] uppercase tracking-wider text-on-surface/60">
            Students
          </th>
          <th className="p-3 text-[10px] uppercase tracking-wider text-on-surface/60">
            Status
          </th>
        </tr>
      </thead>
      <tbody>
        {departments.map((dept) => (
          <Fragment key={dept.id}>
            <tr
              className="border-b border-white/[0.05] hover:bg-white/[0.02] transition-colors"
            >
              <td className="p-3 font-medium cursor-pointer text-on-surface hover:underline">
                {dept.name}
              </td>
              <td className="p-3 font-mono text-[9px] uppercase tracking-wider text-on-surface/60">
                {dept.code}
              </td>
              <td className="p-3 text-[10px] text-on-surface/60">
                {dept.facultyCount}
              </td>
              <td className="p-3 text-[10px] text-on-surface/60">
                {dept.studentCount}
              </td>
              <td className="p-3">
                <span
                  className={dept.status === 'ACTIVE'
                    ? 'px-2 py-1 rounded text-[9px] font-medium bg-primary/10 text-primary'
                    : 'px-2 py-1 rounded text-[9px] font-medium bg-warning/10 text-warning'}
                >
                  {dept.status}
                </span>
              </td>
            </tr>
            <tr className="bg-white/[0.03]">
              <td colSpan={5} className="p-3 text-on-surface/60 font-mono text-xs">
                <strong>Description:</strong> Department of {dept.name} offers undergraduate and graduate programs in various fields of study.
              </td>
            </tr>
          </Fragment>
        ))}
      </tbody>
    </table>
  );
};

interface CourseTableProps {
  courses: Course[];
}

const CourseTable: React.FC<CourseTableProps> = ({ courses }) => {
  return (
    <table className="min-w-full divide-y divide-white/[0.07]">
      <thead>
        <tr className="bg-surface/90">
          <th className="p-3 text-[10px] uppercase tracking-wider text-on-surface/60">
            Name
          </th>
          <th className="p-3 text-[10px] uppercase tracking-wider text-on-surface/60">
            Code
          </th>
          <th className="p-3 text-[10px] uppercase tracking-wider text-on-surface/60">
            Department
          </th>
          <th className="p-3 text-[10px] uppercase tracking-wider text-on-surface/60">
            Semester
          </th>
          <th className="p-3 text-[10px] uppercase tracking-wider text-on-surface/60">
            Capacity
          </th>
          <th className="p-3 text-[10px] uppercase tracking-wider text-on-surface/60">
            Enrolled
          </th>
          <th className="p-3 text-[10px] uppercase tracking-wider text-on-surface/60">
            Status
          </th>
        </tr>
      </thead>
      <tbody>
        {courses.map((course) => (
          <Fragment key={course.id}>
            <tr
              className="border-b border-white/[0.05] hover:bg-white/[0.02] transition-colors"
            >
              <td className="p-3 font-medium cursor-pointer text-on-surface hover:underline">
                {course.name}
              </td>
              <td className="p-3 font-mono text-[9px] uppercase tracking-wider text-on-surface/60">
                {course.code}
              </td>
              <td className="p-3 text-[10px] text-on-surface/60">
                {course.department}
              </td>
              <td className="p-3 text-[10px] text-on-surface/60">
                S{course.semester}
              </td>
              <td className="p-3 text-[10px] text-on-surface/60">
                {course.capacity}
              </td>
              <td className="p-3 text-[10px] text-on-surface/60">
                {course.enrolled}
              </td>
              <td className="p-3">
                <span
                  className={course.status === 'ACTIVE'
                    ? 'px-2 py-1 rounded text-[9px] font-medium bg-primary/10 text-primary'
                    : 'px-2 py-1 rounded text-[9px] font-medium bg-error/10 text-error'}
                >
                  {course.status}
                </span>
              </td>
            </tr>
            <tr className="bg-white/[0.03]">
              <td colSpan={7} className="p-3 text-on-surface/60 font-mono text-xs">
                <strong>Description:</strong> {course.name} {course.code} - {course.department} Department, Semester {course.semester}
              </td>
            </tr>
          </Fragment>
        ))}
      </tbody>
    </table>
  );
};

interface AcademicYearTableProps {
  academicYears: AcademicYear[];
}

const AcademicYearTable: React.FC<AcademicYearTableProps> = ({
  academicYears,
}) => {
  return (
    <table className="min-w-full divide-y divide-white/[0.07]">
      <thead>
        <tr className="bg-surface/90">
          <th className="p-3 text-[10px] uppercase tracking-wider text-on-surface/60">
            Year
          </th>
          <th className="p-3 text-[10px] uppercase tracking-wider text-on-surface/60">
            Start Date
          </th>
          <th className="p-3 text-[10px] uppercase tracking-wider text-on-surface/60">
            End Date
          </th>
          <th className="p-3 text-[10px] uppercase tracking-wider text-on-surface/60">
            Status
          </th>
        </tr>
      </thead>
      <tbody>
        {academicYears.map((year) => (
          <Fragment key={year.id}>
            <tr
              className="border-b border-white/[0.05] hover:bg-white/[0.02] transition-colors"
            >
              <td className="p-3 font-medium cursor-pointer text-on-surface hover:underline">
                {year.year}
              </td>
              <td className="p-3 text-[10px] text-on-surface/60">
                {year.startDate}
              </td>
              <td className="p-3 text-[10px] text-on-surface/60">
                {year.endDate}
              </td>
              <td className="p-3">
                <span
                  className={year.status === 'CURRENT'
                    ? 'px-2 py-1 rounded text-[9px] font-medium bg-primary/10 text-primary'
                    : year.status === 'PREVIOUS'
                      ? 'px-2 py-1 rounded text-[9px] font-medium bg-success/10 text-success'
                      : 'px-2 py-1 rounded text-[9px] font-medium bg-warning/10 text-warning'}
                >
                  {year.status}
                </span>
              </td>
            </tr>
            <tr className="bg-white/[0.03]">
              <td colSpan={4} className="p-3 text-on-surface/60 font-mono text-xs">
                <strong>Description:</strong> {year.year} academic session from {year.startDate} to {year.endDate}
              </td>
            </tr>
          </Fragment>
        ))}
      </tbody>
    </table>
  );
};

export default AdminAcademicStructurePage;