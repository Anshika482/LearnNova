import React, { useEffect, useState } from 'react';
import { Plus, Globe, ClipboardCheck, Lock, Eye } from 'lucide-react';
import { AppShellLayout } from '../../layouts/AppShellLayout';
import { Badge, Button, Card, EmptyState, Input, Modal, PageHeader, Select, Skeleton, Textarea } from '../../components/ui';
import { api, getApiErrorMessage } from '../../api/client';
import { useToast } from '../../contexts/ToastContext';
import { Assessment, AttemptResult, Course, Question } from '../../types';

export const InstructorAssessmentsPage: React.FC = () => {
  const toast = useToast();
  const [assessments, setAssessments] = useState<Assessment[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [approvedQs, setApprovedQs] = useState<Question[]>([]);
  const [loading, setLoading] = useState(true);
  const [openCreate, setOpenCreate] = useState(false);
  const [submissions, setSubmissions] = useState<{ title: string; list: AttemptResult[] } | null>(null);
  const [form, setForm] = useState({
    courseId: '', title: '', description: '', instructions: 'Read each question carefully. Time is enforced by the server.',
    durationMinutes: 20, passingPercentage: 50, maxAttempts: 2, shuffleQuestions: true, shuffleOptions: true,
    resultVisibility: 'IMMEDIATE', explanationVisibility: 'AFTER_SUBMIT', questionIds: [] as number[],
  });

  const load = () => {
    setLoading(true);
    Promise.all([
      api.get<Assessment[]>('/assessments/mine'),
      api.get<Course[]>('/courses/mine'),
    ])
      .then(([a, c]) => {
        setAssessments(a.data);
        setCourses(c.data);
        if (!form.courseId && c.data.length > 0) setForm((f) => ({ ...f, courseId: String(c.data[0].id) }));
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  useEffect(() => {
    if (!form.courseId || !openCreate) return;
    api.get<Question[]>('/questions', { params: { courseId: form.courseId, status: 'APPROVED' } })
      .then((r) => setApprovedQs(r.data))
      .catch(() => setApprovedQs([]));
  }, [form.courseId, openCreate]);

  const toggleQ = (id: number) => {
    setForm((f) => ({
      ...f,
      questionIds: f.questionIds.includes(id) ? f.questionIds.filter((x) => x !== id) : [...f.questionIds, id],
    }));
  };

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    if (form.questionIds.length === 0) {
      toast.error('Select at least one approved question.');
      return;
    }
    try {
      await api.post('/assessments', { ...form, courseId: Number(form.courseId), practice: false });
      toast.success('Assessment created as draft.');
      setOpenCreate(false);
      setForm((f) => ({ ...f, title: '', description: '', questionIds: [] }));
      load();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  const publish = async (a: Assessment) => {
    try {
      await api.post(`/assessments/${a.id}/publish`);
      toast.success(`"${a.title}" published to enrolled students!`);
      load();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  const close = async (a: Assessment) => {
    try {
      await api.post(`/assessments/${a.id}/close`);
      toast.info(`"${a.title}" closed.`);
      load();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  const viewSubmissions = async (a: Assessment) => {
    try {
      const { data } = await api.get<AttemptResult[]>(`/assessments/${a.id}/attempts`);
      setSubmissions({ title: a.title, list: data });
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  return (
    <AppShellLayout>
      <PageHeader
        title="Assessments"
        subtitle="Build assessments from approved questions, configure rules, publish, and inspect submissions."
        action={<Button onClick={() => setOpenCreate(true)}><Plus className="w-4 h-4" /> Create Assessment</Button>}
      />

      {loading ? (
        <Skeleton className="h-56 rounded-2xl" />
      ) : assessments.length === 0 ? (
        <EmptyState
          icon={<ClipboardCheck className="w-6 h-6" />}
          title="No assessments yet"
          description="Create an assessment from approved questions in your question bank."
          action={<Button onClick={() => setOpenCreate(true)}>Create Assessment</Button>}
        />
      ) : (
        <div className="grid md:grid-cols-2 gap-5">
          {assessments.map((a) => (
            <Card key={a.id} className="p-6 flex flex-col">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-xs font-semibold text-indigo-600 uppercase">{a.courseTitle}</p>
                  <h3 className="text-lg font-bold text-navy mt-1">{a.title}</h3>
                </div>
                <Badge tone={a.status === 'PUBLISHED' ? 'emerald' : a.status === 'CLOSED' ? 'red' : 'amber'}>{a.status}</Badge>
              </div>
              <p className="text-sm text-slate-500 mt-1.5 flex-1">{a.description}</p>
              <div className="mt-4 flex flex-wrap gap-4 text-xs text-slate-600">
                <span>{a.questionCount} questions</span>
                <span>{a.durationMinutes} min</span>
                <span>{a.totalMarks} marks</span>
                <span>Pass: {a.passingPercentage}%</span>
              </div>
              <div className="mt-4 pt-4 border-t border-slate-100 flex flex-wrap gap-2">
                {a.status === 'DRAFT' && (
                  <Button variant="teal" size="sm" onClick={() => publish(a)}><Globe className="w-3.5 h-3.5" /> Publish</Button>
                )}
                {a.status === 'PUBLISHED' && (
                  <Button variant="outline" size="sm" onClick={() => close(a)}><Lock className="w-3.5 h-3.5" /> Close</Button>
                )}
                <Button variant="secondary" size="sm" onClick={() => viewSubmissions(a)}><Eye className="w-3.5 h-3.5" /> Submissions</Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal open={openCreate} onClose={() => setOpenCreate(false)} title="Assessment Builder" maxWidth="max-w-2xl">
        <form onSubmit={create} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-3">
            <Select label="Course" value={form.courseId} onChange={(e) => setForm({ ...form, courseId: e.target.value, questionIds: [] })}>
              {courses.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
            </Select>
            <Input label="Assessment Title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required />
          </div>
          <Textarea label="Description" rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          <div className="grid sm:grid-cols-3 gap-3">
            <Input label="Duration (min)" type="number" min={1} max={300} value={form.durationMinutes} onChange={(e) => setForm({ ...form, durationMinutes: Number(e.target.value) })} />
            <Input label="Passing (%)" type="number" min={0} max={100} value={form.passingPercentage} onChange={(e) => setForm({ ...form, passingPercentage: Number(e.target.value) })} />
            <Input label="Max Attempts" type="number" min={1} max={10} value={form.maxAttempts} onChange={(e) => setForm({ ...form, maxAttempts: Number(e.target.value) })} />
          </div>
          <div className="grid sm:grid-cols-2 gap-3">
            <Select label="Result Visibility" value={form.resultVisibility} onChange={(e) => setForm({ ...form, resultVisibility: e.target.value })}>
              <option value="IMMEDIATE">Immediate after submission</option>
              <option value="HIDE_UNTIL_CLOSED">Release after assessment closes</option>
            </Select>
            <Select label="Explanation Visibility" value={form.explanationVisibility} onChange={(e) => setForm({ ...form, explanationVisibility: e.target.value })}>
              <option value="AFTER_SUBMIT">After submission</option>
              <option value="AFTER_CLOSE">After close</option>
            </Select>
          </div>
          <div className="flex gap-5 text-xs font-medium text-slate-700">
            <label className="inline-flex items-center gap-2"><input type="checkbox" checked={form.shuffleQuestions} onChange={(e) => setForm({ ...form, shuffleQuestions: e.target.checked })} /> Shuffle questions</label>
            <label className="inline-flex items-center gap-2"><input type="checkbox" checked={form.shuffleOptions} onChange={(e) => setForm({ ...form, shuffleOptions: e.target.checked })} /> Shuffle options</label>
          </div>
          <div>
            <p className="text-sm font-medium text-slate-700 mb-2">Select Approved Questions ({form.questionIds.length} selected)</p>
            <div className="max-h-56 overflow-y-auto space-y-2 border border-slate-200 rounded-xl p-3 bg-surface">
              {approvedQs.length === 0 ? (
                <p className="text-xs text-slate-500">No approved questions in this course yet.</p>
              ) : approvedQs.map((q) => (
                <label key={q.id} className="flex items-start gap-2.5 p-2 rounded-lg bg-white border border-slate-200/70 text-xs cursor-pointer">
                  <input type="checkbox" className="mt-0.5" checked={form.questionIds.includes(q.id)} onChange={() => toggleQ(q.id)} />
                  <div className="min-w-0">
                    <p className="font-semibold text-navy">{q.questionText}</p>
                    <p className="text-slate-500">{q.topicName} · {q.difficulty} · {q.marks} pt</p>
                  </div>
                </label>
              ))}
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setOpenCreate(false)}>Cancel</Button>
            <Button type="submit">Create Draft Assessment</Button>
          </div>
        </form>
      </Modal>

      <Modal open={!!submissions} onClose={() => setSubmissions(null)} title={`Submissions — ${submissions?.title || ''}`} maxWidth="max-w-2xl">
        {submissions?.list.length === 0 ? (
          <p className="text-sm text-slate-500">No student submissions yet.</p>
        ) : (
          <div className="space-y-2.5">
            {submissions?.list.map((s) => (
              <div key={s.attemptId} className="p-3.5 rounded-xl bg-surface border border-slate-200/70 flex items-center justify-between">
                <div>
                  <p className="text-sm font-semibold text-navy">{s.studentName}</p>
                  <p className="text-xs text-slate-500">{s.correctCount} correct · {s.incorrectCount} incorrect · {Math.floor(s.timeTakenSeconds / 60)}m</p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-bold text-indigo-600">{s.percentage}%</p>
                  <Badge tone={s.passed ? 'emerald' : 'red'}>{s.passed ? 'Passed' : 'Below Pass'}</Badge>
                </div>
              </div>
            ))}
          </div>
        )}
      </Modal>
    </AppShellLayout>
  );
};
