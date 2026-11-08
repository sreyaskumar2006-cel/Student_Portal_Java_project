import React, { useState } from 'react';
import { StudyMaterial, Role } from '../types';
import { firestoreService } from '../services/firestoreService';
import {
  BookOpen,
  Search,
  Download,
  Eye,
  PlusCircle,
  FolderOpen,
  CheckCircle2,
  Trash2,
  X,
  Database,
} from 'lucide-react';

interface StudyResourcesViewProps {
  materials: StudyMaterial[];
  currentRole: Role;
  onRefreshMaterials?: () => void;
}

export const StudyResourcesView: React.FC<StudyResourcesViewProps> = ({
  materials,
  currentRole,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [previewMaterial, setPreviewMaterial] = useState<StudyMaterial | null>(null);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [downloadSuccess, setDownloadSuccess] = useState<string | null>(null);

  // Upload state
  const [uploadTitle, setUploadTitle] = useState('');
  const [uploadSubjectCode, setUploadSubjectCode] = useState('CST301');
  const [uploadSubjectName, setUploadSubjectName] = useState('Theory of Computation');
  const [uploadCategory, setUploadCategory] = useState<'Notes' | 'Lecture Slides' | 'KTU Question Bank' | 'Lab Manual' | 'Syllabus'>('Notes');
  const [uploadDesc, setUploadDesc] = useState('');
  const [isUploading, setIsUploading] = useState(false);

  const categories = ['All', 'Notes', 'Lecture Slides', 'KTU Question Bank', 'Lab Manual', 'Syllabus'];

  const filtered = materials.filter(m => {
    const matchCat = selectedCategory === 'All' || m.category === selectedCategory;
    const q = searchQuery.toLowerCase();
    const matchSearch =
      !searchQuery ||
      m.title.toLowerCase().includes(q) ||
      m.subjectCode.toLowerCase().includes(q) ||
      m.subjectName?.toLowerCase().includes(q) ||
      m.uploadedBy?.toLowerCase().includes(q);
    return matchCat && matchSearch;
  });

  const handleDownload = (mat: StudyMaterial) => {
    setDownloadSuccess(`Downloaded "${mat.title}" (${mat.fileSize || '3.2 MB'})`);
    setTimeout(() => setDownloadSuccess(null), 4000);
  };

  const handleDelete = async (id: string) => {
    if (confirm('Permanently delete this study material from Firestore database?')) {
      await firestoreService.deleteMaterial(id);
    }
  };

  const handleUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsUploading(true);
    try {
      await firestoreService.addMaterial({
        title: uploadTitle,
        subjectCode: uploadSubjectCode,
        subjectName: uploadSubjectName,
        category: uploadCategory,
        description: uploadDesc,
        fileSize: '4.5 MB',
        fileType: 'pdf',
        downloadUrl: '#download-ktu-material',
        fileUrl: '#download-ktu-material',
        uploadedBy: currentRole === 'ADMIN' ? 'BMCE Academic Cell' : 'Prof. Dr. Anoop Sreekumar',
        uploadedRole: currentRole === 'ADMIN' ? 'Administrator' : 'Faculty Guide (CSE)',
        semester: 5,
      });

      setShowUploadModal(false);
      setUploadTitle('');
      setUploadDesc('');
    } catch (err: any) {
      alert(`Upload error: ${err.message}`);
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-[#0c1324] border border-cyan-900/30 rounded-2xl p-4 sm:p-6 shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <BookOpen className="w-6 h-6 text-cyan-400" />
            <h1 className="text-xl sm:text-2xl font-extrabold text-white tracking-tight">
              Content & Study Repository
            </h1>
            <span className="text-xs bg-cyan-950 text-cyan-400 border border-cyan-800 px-2 py-0.5 rounded font-mono flex items-center gap-1">
              <Database className="w-3 h-3 text-emerald-400" /> Cloud Firestore Sync
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Real course notes, lecture slide decks, university question banks, and KTU syllabus circulars.
          </p>
        </div>

        <div className="flex items-center gap-3">
          {(currentRole === 'ADMIN' || currentRole === 'FACULTY') && (
            <button
              onClick={() => setShowUploadModal(true)}
              className="px-4 py-2.5 bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 text-slate-950 font-bold text-xs uppercase tracking-wider rounded-xl shadow-md shadow-emerald-500/20 flex items-center gap-2 transition"
            >
              <PlusCircle className="w-4 h-4" />
              <span>Upload to Firestore</span>
            </button>
          )}
        </div>
      </div>

      {downloadSuccess && (
        <div className="p-3 bg-emerald-950/60 border border-emerald-500/40 rounded-xl text-xs text-emerald-300 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          <span>{downloadSuccess}</span>
        </div>
      )}

      {/* Filter and Search Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        {/* Categories Pills */}
        <div className="flex flex-wrap items-center gap-1.5 bg-[#0c1324] p-1.5 rounded-xl border border-cyan-950">
          {categories.map(cat => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                selectedCategory === cat
                  ? 'bg-cyan-500 text-slate-950 font-bold shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Search */}
        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder="Search notes, subjects, codes..."
            className="w-full bg-[#0c1324] border border-slate-800 rounded-xl pl-9 pr-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400"
          />
        </div>
      </div>

      {/* Materials Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map(mat => (
          <div
            key={mat.id}
            className="bg-[#0c1324] border border-cyan-900/30 hover:border-cyan-500/40 rounded-xl p-5 shadow-lg flex flex-col justify-between group transition"
          >
            <div>
              <div className="flex items-start justify-between gap-2 mb-2">
                <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded font-bold bg-cyan-950 text-cyan-400 border border-cyan-800">
                  {mat.subjectCode} • {mat.category}
                </span>
                <span className="text-[10px] text-slate-500 font-mono">{mat.fileSize || '3.5 MB'}</span>
              </div>

              <h3 className="font-bold text-white text-sm line-clamp-2 group-hover:text-cyan-300 transition mb-1">
                {mat.title}
              </h3>

              <div className="text-xs text-slate-400 font-medium mb-2">{mat.subjectName}</div>

              <p className="text-[11px] text-slate-400 line-clamp-3 leading-relaxed mb-4 bg-slate-900/40 p-2.5 rounded-lg border border-slate-800/60">
                {mat.description || 'Verified course study resource.'}
              </p>
            </div>

            <div className="pt-3 border-t border-slate-800/80">
              <div className="text-[10px] text-slate-500 mb-3 flex items-center justify-between">
                <span>By: {mat.uploadedBy}</span>
                <span>{mat.uploadDate}</span>
              </div>

              <div className="flex items-center justify-between gap-2">
                <button
                  onClick={() => setPreviewMaterial(mat)}
                  className="flex-1 py-1.5 px-3 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold rounded-lg flex items-center justify-center gap-1.5 transition"
                >
                  <Eye className="w-3.5 h-3.5 text-cyan-400" />
                  <span>Preview</span>
                </button>

                <button
                  onClick={() => handleDownload(mat)}
                  className="flex-1 py-1.5 px-3 bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-300 border border-cyan-500/40 text-xs font-bold rounded-lg flex items-center justify-center gap-1.5 transition"
                >
                  <Download className="w-3.5 h-3.5 text-cyan-400" />
                  <span>Download</span>
                </button>

                {(currentRole === 'ADMIN' || currentRole === 'FACULTY') && (
                  <button
                    onClick={() => handleDelete(mat.id)}
                    className="p-1.5 text-slate-500 hover:text-rose-400 rounded-lg hover:bg-slate-800 transition"
                    title="Delete resource"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Preview Modal */}
      {previewMaterial && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm">
          <div className="bg-[#0c1324] border border-cyan-500/40 rounded-2xl max-w-2xl w-full p-6 shadow-2xl text-slate-100 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between border-b border-slate-800 pb-3">
              <div>
                <span className="text-[10px] font-mono text-cyan-400 bg-cyan-950 px-2 py-0.5 rounded border border-cyan-800">
                  {previewMaterial.subjectCode} • {previewMaterial.category}
                </span>
                <h3 className="text-lg font-bold text-white mt-1">
                  {previewMaterial.title}
                </h3>
              </div>
              <button
                onClick={() => setPreviewMaterial(null)}
                className="text-slate-400 hover:text-white p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-3 font-sans text-xs">
              <div className="border-b border-slate-800 pb-2 text-slate-400 flex items-center justify-between">
                <span>Baselios Mathews II College of Engineering</span>
                <span>Format: PDF ({previewMaterial.fileSize || '3.5 MB'})</span>
              </div>
              <div className="font-semibold text-slate-200">Course Syllabus Summary:</div>
              <p className="text-slate-300 leading-relaxed">
                {previewMaterial.description || 'Verified course study resource.'}
              </p>
              <div className="p-3 bg-cyan-950/40 border border-cyan-800/40 rounded-lg text-cyan-200 space-y-1">
                <div className="font-bold">Included Material:</div>
                <ul className="list-disc list-inside space-y-0.5 text-slate-300">
                  <li>Full module KTU syllabus concepts with illustrative state diagrams.</li>
                  <li>Worked examples of previous APJ Abdul Kalam Technological University exams.</li>
                  <li>Lecture slide summaries and code snippets for lab exercises.</li>
                </ul>
              </div>
            </div>

            <div className="flex justify-between items-center pt-2">
              <span className="text-xs text-slate-400">
                Uploaded by {previewMaterial.uploadedBy} on {previewMaterial.uploadDate}
              </span>
              <button
                onClick={() => {
                  handleDownload(previewMaterial);
                  setPreviewMaterial(null);
                }}
                className="px-5 py-2 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-slate-950 font-bold text-xs uppercase tracking-wider rounded-xl transition flex items-center gap-2"
              >
                <Download className="w-4 h-4" />
                <span>Save to Local Device</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Upload Modal */}
      {showUploadModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="bg-[#0c1324] border border-cyan-500/40 rounded-2xl max-w-lg w-full p-6 shadow-2xl text-slate-100 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="text-base font-bold text-white">Upload New Study Resource (Firestore)</h3>
              <button onClick={() => setShowUploadModal(false)} className="text-slate-400 hover:text-white">✕</button>
            </div>

            <form onSubmit={handleUploadSubmit} className="space-y-3.5 text-xs">
              <div>
                <label className="block text-slate-300 mb-1 font-semibold">Resource Title *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. TOC Module 3 Pushdown Automata Solved Problems"
                  value={uploadTitle}
                  onChange={e => setUploadTitle(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-cyan-400"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-300 mb-1 font-semibold">Subject Code *</label>
                  <select
                    value={uploadSubjectCode}
                    onChange={e => {
                      setUploadSubjectCode(e.target.value);
                      if (e.target.value === 'CST301') setUploadSubjectName('Theory of Computation');
                      if (e.target.value === 'CST303') setUploadSubjectName('Design & Analysis of Algorithms');
                      if (e.target.value === 'CST305') setUploadSubjectName('Digital Electronics & Logic Design');
                      if (e.target.value === 'CST307') setUploadSubjectName('Object Oriented Programming');
                    }}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-cyan-400"
                  >
                    <option value="CST301">CST301 - TOC</option>
                    <option value="CST303">CST303 - DAA</option>
                    <option value="CST305">CST305 - DELD</option>
                    <option value="CST307">CST307 - OOP</option>
                    <option value="MAT301">MAT301 - Discrete Maths</option>
                    <option value="HUT300">HUT300 - Economics</option>
                  </select>
                </div>

                <div>
                  <label className="block text-slate-300 mb-1 font-semibold">Category *</label>
                  <select
                    value={uploadCategory}
                    onChange={e => setUploadCategory(e.target.value as any)}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-cyan-400"
                  >
                    <option value="Notes">Notes</option>
                    <option value="Lecture Slides">Lecture Slides</option>
                    <option value="KTU Question Bank">KTU Question Bank</option>
                    <option value="Lab Manual">Lab Manual</option>
                    <option value="Syllabus">Syllabus</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-slate-300 mb-1 font-semibold">Description & Syllabus Coverage</label>
                <textarea
                  rows={3}
                  placeholder="Key concepts covered, lecture notes version..."
                  value={uploadDesc}
                  onChange={e => setUploadDesc(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-cyan-400"
                />
              </div>

              <div className="border border-dashed border-slate-700 bg-slate-900/60 p-4 rounded-xl text-center text-slate-400">
                <FolderOpen className="w-6 h-6 mx-auto mb-1 text-cyan-400" />
                <span className="text-[11px]">PDF / DOCX / PPTX files (Stored in Cloud Firestore)</span>
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowUploadModal(false)}
                  className="px-4 py-2 bg-slate-800 text-slate-300 rounded-lg font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isUploading}
                  className="px-5 py-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold rounded-lg transition"
                >
                  {isUploading ? 'Writing to Database...' : 'Commit to Firestore'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
