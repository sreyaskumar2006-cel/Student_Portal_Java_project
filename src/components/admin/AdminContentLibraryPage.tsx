"use client";

import React, { useState, useEffect, Fragment } from 'react';
import { useAuth } from '../../context/AuthContext';

interface StudyMaterial {
  id: string;
  title: string;
  description: string;
  type: 'LECTURE_NOTES' | 'ASSIGNMENT' | 'READING' | 'VIDEO' | 'OTHER';
  semester: number;
  department: string;
  fileUrl?: string;
  externalLink?: string;
  downloadCount: number;
  uploadDate: string;
  uploader: string;
}

interface ContentLibraryPageProps {
  onRefresh?: () => void;
}

export const AdminContentLibraryPage: React.FC<ContentLibraryPageProps> = ({
  onRefresh,
}) => {
  const { isAdmin } = useAuth();
  const [materials, setMaterials] = useState<StudyMaterial[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterType, setFilterType] = useState<'ALL' | 'LECTURE_NOTES' | 'ASSIGNMENT' | 'READING' | 'VIDEO' | 'OTHER'>('ALL');
  const [filterSemester, setFilterSemester] = useState<number | null>(null);

  useEffect(() => {
    loadMaterials();
  }, []);

  const loadMaterials = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/materials', {
        method: 'GET',
        headers: { 'Content-Type': 'application/json' },
      });
      const data = await res.json();
      if (data.success) {
        setMaterials(data.materials || []);
      }
    } catch (err) {
      console.error('Failed to load materials:', err);
    } finally {
      setLoading(false);
    }
  };

  const filteredMaterials = materials.filter((material) => {
    const matchesSearch =
      material.title.toLowerCase().includes(search.toLowerCase()) ||
      material.description.toLowerCase().includes(search.toLowerCase()) ||
      material.department.toLowerCase().includes(search.toLowerCase());
    const matchesType =
      filterType === 'ALL' || material.type === filterType;
    const matchesSemester =
      filterSemester === null || (material.semester as number) === filterSemester;
    return matchesSearch && matchesType && matchesSemester;
  });

  const handleViewMaterial = (materialId: string) => {
    alert('View material feature - ID: ' + materialId);
  };

  const handleDownload = (materialId: string) => {
    alert('Download material feature - ID: ' + materialId);
  };

  const handleDelete = async (materialId: string) => {
    try {
      const res = await fetch('/api/materials', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: materialId }),
      });
      const data = await res.json();
      if (data.success) {
        alert('Material deleted');
        loadMaterials();
      } else {
        alert('Failed to delete: ' + (data.message || ''));
      }
    } catch (err) {
      alert('Network error');
    }
  };

  const filterOptions = [
    { value: 'ALL', label: 'All Types' },
    { value: 'LECTURE_NOTES', label: 'Lecture Notes' },
    { value: 'ASSIGNMENT', label: 'Assignments' },
    { value: 'READING', label: 'Reading Material' },
    { value: 'VIDEO', label: 'Video Lectures' },
    { value: 'OTHER', label: 'Other' },
  ];

  const semesterOptions = [
    { value: null, label: 'All Semesters' },
    { value: 3, label: 'Semester 3' },
    { value: 4, label: 'Semester 4' },
    { value: 5, label: 'Semester 5' },
    { value: 6, label: 'Semester 6' },
    { value: 7, label: 'Semester 7' },
    { value: 8, label: 'Semester 8' },
  ];

  if (loading) {
    return (
      <div className="p-8 text-center">
        <div className="h-12 w-12 animate-spin rounded-full border-4 border-primary/20 border-t-primary mx-auto mb-4" />
        <p className="text-base text-on-surface">Loading content library...</p>
      </div>
    );
  }

  const buttonStyle = (
    'rounded-lg border border-white/[0.06] bg-surface-container-high px-3 py-2 text-sm font-medium transition-colors hover:bg-white/[0.04] hover:text-on-surface'
  );

  return (
    <div className="p-4">
      <h2 className="font-bold text-lg text-on-surface mb-4">
        Content Library
      </h2>

      <div className="flex flex-col sm:flex-row gap-2 mb-4">
        <input
          type="text"
          placeholder="Search by title, description, or department..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="flex-1 rounded-lg border border-white/[0.06] bg-surface-container-high px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary transition-colors"
          disabled={!isAdmin}
        />
        <select
          value={filterType}
          onChange={(e) => setFilterType(e.target as unknown as 'ALL' | 'LECTURE_NOTES' | 'ASSIGNMENT' | 'READING' | 'VIDEO' | 'OTHER')}
          disabled={!isAdmin}
          className="rounded-lg border border-white/[0.06] bg-surface-container-high px-3 py-2 text-sm ml-2 focus:outline-none focus:ring-2 focus:ring-primary transition-colors"
        >
          {filterOptions.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <select
          value={filterSemester ?? null}
          onChange={(e) => setFilterSemester(e.target as unknown as number | null)}
          disabled={!isAdmin}
          className="rounded-lg border border-white/[0.06] bg-surface-container-high px-3 py-2 text-sm ml-2 focus:outline-none focus:ring-2 focus:ring-primary transition-colors"
        >
          {semesterOptions.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <div className="p-8 text-center">
          <div className="h-12 w-12 animate-spin rounded-full border-4 border-primary/20 border-t-primary mx-auto mb-4" />
          <p className="text-base text-on-surface">Loading content library...</p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
            {/* Lecture Notes */}
            <div className="glass-panel rounded-xl p-4 border border-white/[0.07]">
              <h3 className="font-medium text-on-surface mb-3">
                {filteredMaterials.filter(m => m.type === 'LECTURE_NOTES').length} Lecture Notes
              </h3>
              <button
                className={buttonStyle}
                onClick={() => alert('Add Lecture Notes feature')}
              >
                Add
              </button>
              <MaterialTable
                materials={filteredMaterials.filter(m => m.type === 'LECTURE_NOTES')}
              />
            </div>

            {/* Assignments */}
            <div className="glass-panel rounded-xl p-4 border border-white/[0.07]">
              <h3 className="font-medium text-on-surface mb-3">
                {filteredMaterials.filter(m => m.type === 'ASSIGNMENT').length} Assignments
              </h3>
              <button
                className={buttonStyle}
                onClick={() => alert('Add Assignment feature')}
              >
                Add
              </button>
              <MaterialTable
                materials={filteredMaterials.filter(m => m.type === 'ASSIGNMENT')}
              />
            </div>

            {/* Reading Material */}
            <div className="glass-panel rounded-xl p-4 border border-white/[0.07]">
              <h3 className="font-medium text-on-surface mb-3">
                {filteredMaterials.filter(m => m.type === 'READING').length} Reading Material
              </h3>
              <button
                className={buttonStyle}
                onClick={() => alert('Add Reading Material feature')}
              >
                Add
              </button>
              <MaterialTable
                materials={filteredMaterials.filter(m => m.type === 'READING')}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
            {/* Video Lectures */}
            <div className="glass-panel rounded-xl p-4 border border-white/[0.07]">
              <h3 className="font-medium text-on-surface mb-3">
                {filteredMaterials.filter(m => m.type === 'VIDEO').length} Video Lectures
              </h3>
              <button
                className={buttonStyle}
                onClick={() => alert('Add Video Lecture feature')}
              >
                Add
              </button>
              <MaterialTable
                materials={filteredMaterials.filter(m => m.type === 'VIDEO')}
              />
            </div>

            {/* Other */}
            <div className="glass-panel rounded-xl p-4 border border-white/[0.07]">
              <h3 className="font-medium text-on-surface mb-3">
                {filteredMaterials.filter(m => m.type === 'OTHER').length} Other
              </h3>
              <button
                className={buttonStyle}
                onClick={() => alert('Add Other Material feature')}
              >
                Add
              </button>
              <MaterialTable
                materials={filteredMaterials.filter(m => m.type === 'OTHER')}
              />
            </div>
          </div>

          <div className="mt-6 text-right">
            <p className="text-sm text-on-surface/60">
              {filteredMaterials.length} of {materials.length} materials{' '}
              {filteredMaterials.length > 0 ? 'showing' : 'no'} matching
            </p>
          </div>
        </div>
      )}

      <div className="mt-6">
        <p className="text-sm text-on-surface/60">
          {materials.length} total materials in library
        </p>
      </div>
    </div>
  );
}

interface MaterialTableProps {
  materials: StudyMaterial[];
}

const MaterialTable: React.FC<MaterialTableProps> = ({ materials }) => {
  return (
    <table className="min-w-full divide-y divide-white/[0.07]">
      <thead>
        <tr className="bg-surface/90">
          <th className="p-3 text-[10px] uppercase tracking-wider text-on-surface/60">
            Title
          </th>
          <th className="p-3 text-[10px] uppercase tracking-wider text-on-surface/60">
            Type
          </th>
          <th className="p-3 text-[10px] uppercase tracking-wider text-on-surface/60">
            Department
          </th>
          <th className="p-3 text-[10px] uppercase tracking-wider text-on-surface/60">
            Semester
          </th>
          <th className="p-3 text-[10px] uppercase tracking-wider text-on-surface/60">
            Downloads
          </th>
          <th className="p-3 text-[10px] uppercase tracking-wider text-on-surface/60">
            Actions
          </th>
        </tr>
      </thead>
      <tbody>
        {materials.map((material) => (
          <Fragment key={material.id}>
            <tr
              className="border-b border-white/[0.05] hover:bg-white/[0.02] transition-colors"
            >
              <td className="p-3 font-medium cursor-pointer text-on-surface hover:underline" onClick={() => alert('View material feature - ID: ' + material.id)}>
                {material.title}
              </td>
              <td className="p-3">
                <span
                  className={material.type === 'LECTURE_NOTES' ? 'text-primary' : material.type === 'ASSIGNMENT' ? 'text-cyan-400' : material.type === 'READING' ? 'text-green-400' : material.type === 'VIDEO' ? 'text-purple-400' : 'text-gray-400'}
                >
                  {material.type}
                </span>
              </td>
              <td className="p-3 text-[10px] text-on-surface/60">
                {material.department}
              </td>
              <td className="p-3 text-[10px] text-on-surface/60">
                S{material.semester}
              </td>
              <td className="p-3 text-[10px] text-on-surface/60">
                {material.downloadCount}
              </td>
              <td className="p-3">
                <button
                  className="text-primary text-[10px] hover:underline mr-1"
                  title="Download"
                  onClick={() => alert('Download material feature - ID: ' + material.id)}
                >
                  Download
                </button>
                <button
                  className="text-error text-[10px] hover:underline ml-1"
                  title="Delete"
                  onClick={() => alert('Material deleted - ID: ' + material.id)}
                >
                  Delete
                </button>
              </td>
            </tr>
            <tr className="bg-white/[0.03]">
              <td colSpan={6} className="p-3 text-on-surface/60 font-mono text-xs">
                <strong>Description:</strong> {material.description}
              </td>
            </tr>
          </Fragment>
        ))}
      </tbody>
    </table>
  );
};

export default AdminContentLibraryPage;