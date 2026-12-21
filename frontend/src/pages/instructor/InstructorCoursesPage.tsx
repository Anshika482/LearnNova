import React, { useEffect, useState } from 'react';
import { Plus, BookOpen, Users, Globe, Archive, Edit3 } from 'lucide-react';
import { AppShellLayout } from '../../layouts/AppShellLayout';
import { Badge, Button, Card, EmptyState, Input, Modal, PageHeader, Select, Skeleton, Textarea } from '../../components/ui';
import { api, getApiErrorMessage } from '../../api/client';
import { useToast } from '../../contexts/ToastContext';
import { Course, DifficultyLevel } from '../../types';

export const InstructorCoursesPage: React.FC = () => {
  const toast = useToast();
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Course | null>(null);
  const [studentsModal, setStudentsModal] = useState<{ title: string; list: any[] } | null>(null);
  const [form, setForm] = useState({
    title: '', description: '', category: 'Computer Science',
    difficulty: 'INTERMEDIATE' as DifficultyLevel, learningObjectives: '', thumbnailUrl: '/thumbnails/dbms.svg',
  });
  const [saving, setSaving] = useState(false);

  const load = () => {
    setLoading(true);
    api.get<Course[]>('/courses/mine')
      .then((r) => setCourses(r.data))
      .catch(() => setCourses([]))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const openCreate = () => {
    setEditing(null);
    setForm({ title: '', description: '', category: 'Computer Science', difficulty: 'INTERMEDIATE', learningObjectives: '', thumbnailUrl: '/thumbnails/dbms.svg' });
    setModalOpen(true);
  };

  const openEdit = (c: Course) => {
    setEditing(c);
    setForm({
      title: c.title, description: c.description, category: c.category,
      difficulty: c.difficulty, learningObjectives: c.learningObjectives || '', thumbnailUrl: c.thumbnailUrl || '/thumbnails/dbms.svg',
    });
    setModalOpen(true);
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editing) {
        await api.put(`/courses/${editing.id}`, form);
        toast.success('Course updated.');
      } else {
        await api.post('/courses', form);
        toast.success('Course created as draft.');
      }
      setModalOpen(false);
      load();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const publish = async (c: Course) => {
    try {
      await api.post(`/courses/${c.id}/publish`);
      toast.success(`"${c.title}" is now published!`);
      load();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  const archive = async (c: Course) => {
    try {
      await api.post(`/courses/${c.id}/archive`);
      toast.info(`"${c.title}" archived.`);
      load();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  const viewStudents = async (c: Course) => {
    try {
      const { data } = await api.get(`/courses/${c.id}/students`);
      setStudentsModal({ title: c.title, list: data });
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  return (
    <AppShellLayout>
      <PageHeader
        title="Course Management"
        subtitle="Create, edit, publish, and oversee student enrollments for your courses."
        action={<Button onClick={openCreate}><Plus className="w-4 h-4" /> Create Course</Button>}
      />

      {loading ? (
        <div className="grid md:grid-cols-2 gap-5"><Skeleton className="h-56 rounded-2xl" /><Skeleton className="h-56 rounded-2xl" /></div>
      ) : courses.length === 0 ? (
        <EmptyState
          icon={<BookOpen className="w-6 h-6" />}
          title="No courses created yet"
          description="Create your first course to start uploading materials and generating AI quizzes."
          action={<Button onClick={openCreate}>Create First Course</Button>}
        />
      ) : (
        <div className="grid md:grid-cols-2 gap-5">
          {courses.map((c) => (
            <Card key={c.id} className="overflow-hidden flex flex-col">
              <div className="h-32 bg-navy relative">
                <img src={c.thumbnailUrl || '/thumbnails/dbms.svg'} alt={c.title} className="w-full h-full object-cover opacity-80" />
                <div className="absolute top-3 right-3">
                  <Badge tone={c.status === 'PUBLISHED' ? 'emerald' : c.status === 'ARCHIVED' ? 'red' : 'amber'} className="bg-white/95">
                    {c.status}
                  </Badge>
                </div>
              </div>
              <div className="p-5 flex-1 flex flex-col">
                <p className="text-xs font-semibold text-indigo-600 uppercase">{c.category} · {c.difficulty}</p>
                <h3 className="text-lg font-bold text-navy mt-1">{c.title}</h3>
                <p className="text-sm text-slate-500 mt-1 line-clamp-2 flex-1">{c.description}</p>
                <div className="mt-4 flex gap-4 text-xs text-slate-600">
                  <span>{c.enrollmentCount} students</span>
                  <span>{c.materialCount} materials</span>
                  <span>{c.assessmentCount} assessments</span>
                </div>
                <div className="mt-4 pt-4 border-t border-slate-100 flex flex-wrap gap-2">
                  <Button variant="outline" size="sm" onClick={() => openEdit(c)}><Edit3 className="w-3.5 h-3.5" /> Edit</Button>
                  <Button variant="secondary" size="sm" onClick={() => viewStudents(c)}><Users className="w-3.5 h-3.5" /> Students</Button>
                  {c.status !== 'PUBLISHED' && (
                    <Button variant="teal" size="sm" onClick={() => publish(c)}><Globe className="w-3.5 h-3.5" /> Publish</Button>
                  )}
                  {c.status === 'PUBLISHED' && (
                    <Button variant="ghost" size="sm" onClick={() => archive(c)}><Archive className="w-3.5 h-3.5" /> Archive</Button>
                  )}
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Course' : 'Create New Course'} maxWidth="max-w-xl">
        <form onSubmit={save} className="space-y-4">
          <Input label="Course Title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required />
          <Textarea label="Description" rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} required />
          <div className="grid sm:grid-cols-2 gap-3">
            <Input label="Category" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} required />
            <Select label="Difficulty" value={form.difficulty} onChange={(e) => setForm({ ...form, difficulty: e.target.value as DifficultyLevel })}>
              <option value="BEGINNER">Beginner</option>
              <option value="INTERMEDIATE">Intermediate</option>
              <option value="ADVANCED">Advanced</option>
            </Select>
          </div>
          <Select label="Course Cover" value={form.thumbnailUrl} onChange={(e) => setForm({ ...form, thumbnailUrl: e.target.value })}>
            <option value="/thumbnails/dbms.svg">Database / Indigo Illustration</option>
            <option value="/thumbnails/java.svg">Programming / Teal Illustration</option>
            <option value="/thumbnails/networks.svg">Networking / Violet Illustration</option>
            <option value="/thumbnails/cloud.svg">Cloud / Cyan Illustration</option>
          </Select>
          <Textarea label="Learning Objectives (one per line)" rows={3} value={form.learningObjectives} onChange={(e) => setForm({ ...form, learningObjectives: e.target.value })} />
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit" loading={saving}>{editing ? 'Save Changes' : 'Create Course'}</Button>
          </div>
        </form>
      </Modal>

      <Modal open={!!studentsModal} onClose={() => setStudentsModal(null)} title={`Enrolled Students — ${studentsModal?.title || ''}`}>
        {studentsModal?.list.length === 0 ? (
          <p className="text-sm text-slate-500">No students enrolled yet.</p>
        ) : (
          <div className="space-y-2.5">
            {studentsModal?.list.map((s) => (
              <div key={s.studentId} className="p-3 rounded-xl bg-surface border border-slate-200/70 flex items-center justify-between">
                <div>
                  <p className="text-sm font-semibold text-navy">{s.fullName}</p>
                  <p className="text-xs text-slate-500">{s.email} {s.institution ? `· ${s.institution}` : ''}</p>
                </div>
                <span className="text-xs text-slate-400">{new Date(s.enrolledAt).toLocaleDateString()}</span>
              </div>
            ))}
          </div>
        )}
      </Modal>
    </AppShellLayout>
  );
};
