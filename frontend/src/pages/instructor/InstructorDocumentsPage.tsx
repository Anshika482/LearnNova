import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { UploadCloud, FileText, Eye, Trash2, Sparkles } from 'lucide-react';
import { AppShellLayout } from '../../layouts/AppShellLayout';
import { Badge, Button, Card, EmptyState, Modal, PageHeader, Select, Skeleton } from '../../components/ui';
import { api, getApiErrorMessage } from '../../api/client';
import { useToast } from '../../contexts/ToastContext';
import { Course, StudyMaterial } from '../../types';

export const InstructorDocumentsPage: React.FC = () => {
  const toast = useToast();
  const [courses, setCourses] = useState<Course[]>([]);
  const [materials, setMaterials] = useState<StudyMaterial[]>([]);
  const [selectedCourseId, setSelectedCourseId] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [preview, setPreview] = useState<{ title: string; text: string; sections: any[] } | null>(null);

  const load = () => {
    setLoading(true);
    Promise.all([
      api.get<Course[]>('/courses/mine'),
      api.get<StudyMaterial[]>('/materials/mine'),
    ])
      .then(([c, m]) => {
        setCourses(c.data);
        if (!selectedCourseId && c.data.length > 0) setSelectedCourseId(String(c.data[0].id));
        setMaterials(m.data);
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const uploadFile = async (file: File) => {
    if (!selectedCourseId) {
      toast.error('Please select a target course first.');
      return;
    }
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const { data } = await api.post<StudyMaterial>(`/courses/${selectedCourseId}/materials`, fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      if (data.processingStatus === 'READY') {
        toast.success(`"${data.originalFilename}" uploaded and extracted (${data.sectionCount} sections)!`);
      } else {
        toast.error(`Processing failed: ${data.processingError || 'Unable to extract text.'}`);
      }
      load();
    } catch (e) {
      toast.error(getApiErrorMessage(e));
    } finally {
      setUploading(false);
    }
  };

  const viewDetail = async (m: StudyMaterial) => {
    try {
      const { data } = await api.get(`/materials/${m.id}`);
      setPreview({ title: m.originalFilename, text: data.extractedPreview, sections: data.sections || [] });
    } catch (e) {
      toast.error(getApiErrorMessage(e));
    }
  };

  const remove = async (m: StudyMaterial) => {
    try {
      await api.delete(`/materials/${m.id}`);
      toast.info('Material deleted (existing question source excerpts preserved).');
      load();
    } catch (e) {
      toast.error(getApiErrorMessage(e));
    }
  };

  return (
    <AppShellLayout>
      <PageHeader
        title="Study Materials & Documents"
        subtitle="Upload PDF, DOC, or DOCX notes to extract searchable sections for AI quiz generation."
        action={<Link to="/instructor/ai-studio"><Button size="sm"><Sparkles className="w-4 h-4" /> AI Quiz Studio</Button></Link>}
      />

      <Card className="p-6 mb-6">
        <div className="grid sm:grid-cols-3 gap-4 items-end mb-4">
          <Select label="Target Course" value={selectedCourseId} onChange={(e) => setSelectedCourseId(e.target.value)}>
            <option value="">Select a course...</option>
            {courses.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
          </Select>
        </div>
        <div
          onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragOver(false);
            const f = e.dataTransfer.files?.[0];
            if (f) uploadFile(f);
          }}
          className={`border-2 border-dashed rounded-2xl p-8 text-center transition ${
            dragOver ? 'border-indigo-500 bg-indigo-50' : 'border-slate-300 bg-surface'
          }`}
        >
          <UploadCloud className="w-10 h-10 text-indigo-600 mx-auto mb-2" />
          <p className="text-sm font-semibold text-navy">Drag and drop your document here, or click to select</p>
          <p className="text-xs text-slate-500 mt-1">Supports PDF, DOC, and DOCX up to 15 MB · Magic-byte signature validated</p>
          <label className="inline-block mt-4">
            <input
              type="file"
              accept=".pdf,.doc,.docx"
              className="hidden"
              disabled={uploading}
              onChange={(e) => { const f = e.target.files?.[0]; if (f) uploadFile(f); e.target.value = ''; }}
            />
            <span className="inline-flex items-center gap-2 px-4 py-2 rounded-xl gradient-brand text-white text-sm font-semibold cursor-pointer hover:opacity-95">
              {uploading ? 'Uploading & Parsing...' : 'Choose Document'}
            </span>
          </label>
        </div>
      </Card>

      {loading ? (
        <Skeleton className="h-56 rounded-2xl" />
      ) : materials.length === 0 ? (
        <EmptyState icon={<FileText className="w-6 h-6" />} title="No documents uploaded yet" description="Upload a PDF, DOC, or DOCX study guide to power AI Quiz Studio." />
      ) : (
        <Card className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-left text-xs uppercase text-slate-500 border-b border-slate-200">
              <tr>
                <th className="px-5 py-3">Document</th>
                <th className="px-5 py-3">Course</th>
                <th className="px-5 py-3">Type / Size</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3">Sections</th>
                <th className="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {materials.map((m) => (
                <tr key={m.id}>
                  <td className="px-5 py-3.5 font-semibold text-navy">{m.originalFilename}</td>
                  <td className="px-5 py-3.5 text-slate-600">{m.courseTitle}</td>
                  <td className="px-5 py-3.5 text-xs text-slate-500">{m.fileType} · {Math.round(m.fileSize / 1024)} KB</td>
                  <td className="px-5 py-3.5">
                    <Badge tone={m.processingStatus === 'READY' ? 'emerald' : m.processingStatus === 'FAILED' ? 'red' : 'amber'}>
                      {m.processingStatus}
                    </Badge>
                    {m.processingError && <p className="text-[11px] text-red-600 mt-1 max-w-xs">{m.processingError}</p>}
                  </td>
                  <td className="px-5 py-3.5 text-slate-600">{m.sectionCount}</td>
                  <td className="px-5 py-3.5 text-right space-x-1.5 whitespace-nowrap">
                    <Button variant="outline" size="sm" onClick={() => viewDetail(m)}><Eye className="w-3.5 h-3.5" /></Button>
                    <Button variant="ghost" size="sm" onClick={() => remove(m)} className="text-red-600 hover:bg-red-50"><Trash2 className="w-3.5 h-3.5" /></Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}

      <Modal open={!!preview} onClose={() => setPreview(null)} title={`Extracted Content — ${preview?.title || ''}`} maxWidth="max-w-2xl">
        <div className="space-y-4">
          <div className="text-xs text-slate-500">{preview?.sections.length} parsed section(s) ready for source-grounded quiz generation.</div>
          <pre className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-700 whitespace-pre-wrap max-h-96 overflow-y-auto leading-relaxed">
            {preview?.text || 'No extracted text available.'}
          </pre>
        </div>
      </Modal>
    </AppShellLayout>
  );
};
