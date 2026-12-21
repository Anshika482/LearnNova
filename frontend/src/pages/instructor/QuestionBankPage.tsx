import React, { useEffect, useState } from 'react';
import {
  CheckCircle2, XCircle, RefreshCw, Edit3, FileSearch, Trash2, Plus, Search, Database,
} from 'lucide-react';
import { AppShellLayout } from '../../layouts/AppShellLayout';
import { Badge, Button, Card, EmptyState, Input, Modal, PageHeader, Select, Skeleton, Textarea } from '../../components/ui';
import { api, getApiErrorMessage } from '../../api/client';
import { useToast } from '../../contexts/ToastContext';
import { Course, DifficultyLevel, Question, QuestionReviewStatus, QuestionType } from '../../types';

export const QuestionBankPage: React.FC<{ defaultStatus?: QuestionReviewStatus }> = ({ defaultStatus }) => {
  const toast = useToast();
  const [questions, setQuestions] = useState<Question[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [courseFilter, setCourseFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>(defaultStatus || '');
  const [qFilter, setQFilter] = useState('');
  const [editing, setEditing] = useState<Question | null>(null);
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState({
    courseId: '', topicName: 'Core Concepts', questionText: '', questionType: 'MULTIPLE_CHOICE' as QuestionType,
    difficulty: 'INTERMEDIATE' as DifficultyLevel, correctAnswer: 'A', explanation: '', marks: 1,
    optA: '', optB: '', optC: '', optD: '',
  });
  const [expandedSrc, setExpandedSrc] = useState<Record<number, boolean>>({});

  const load = () => {
    setLoading(true);
    const params: Record<string, string> = {};
    if (courseFilter) params.courseId = courseFilter;
    if (statusFilter) params.status = statusFilter;
    if (qFilter.trim()) params.q = qFilter.trim();
    api.get<Question[]>('/questions', { params })
      .then((r) => setQuestions(r.data))
      .catch(() => setQuestions([]))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    api.get<Course[]>('/courses/mine').then((r) => {
      setCourses(r.data);
      if (r.data.length > 0) setForm((f) => ({ ...f, courseId: String(r.data[0].id) }));
    });
  }, []);

  useEffect(() => { load(); }, [courseFilter, statusFilter, qFilter]);

  const act = async (id: number, action: 'approve' | 'reject' | 'regenerate' | 'delete') => {
    try {
      if (action === 'delete') await api.delete(`/questions/${id}`);
      else await api.post(`/questions/${id}/${action}`);
      toast.success(`Question ${action === 'delete' ? 'archived' : action + 'd'}.`);
      load();
    } catch (e) {
      toast.error(getApiErrorMessage(e));
    }
  };

  const openEdit = (q: Question) => {
    setEditing(q);
    setCreating(false);
    const findOpt = (k: string) => q.options.find((o) => o.optionKey === k)?.optionText || '';
    setForm({
      courseId: String(q.courseId), topicName: q.topicName, questionText: q.questionText,
      questionType: q.questionType, difficulty: q.difficulty, correctAnswer: q.correctAnswer,
      explanation: q.explanation || '', marks: Number(q.marks),
      optA: findOpt('A'), optB: findOpt('B'), optC: findOpt('C'), optD: findOpt('D'),
    });
  };

  const openCreate = () => {
    setEditing(null);
    setCreating(true);
    setForm((f) => ({
      ...f, topicName: 'Core Concepts', questionText: '', questionType: 'MULTIPLE_CHOICE',
      difficulty: 'INTERMEDIATE', correctAnswer: 'A', explanation: '', marks: 1,
      optA: '', optB: '', optC: '', optD: '',
    }));
  };

  const saveQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    const options = form.questionType === 'MULTIPLE_CHOICE'
      ? [
          { optionKey: 'A', optionText: form.optA },
          { optionKey: 'B', optionText: form.optB },
          { optionKey: 'C', optionText: form.optC },
          { optionKey: 'D', optionText: form.optD },
        ].filter((o) => o.optionText.trim())
      : undefined;

    const payload = {
      courseId: Number(form.courseId),
      topicName: form.topicName,
      questionText: form.questionText,
      questionType: form.questionType,
      difficulty: form.difficulty,
      correctAnswer: form.correctAnswer,
      explanation: form.explanation,
      marks: form.marks,
      options,
    };
    try {
      if (editing) await api.put(`/questions/${editing.id}`, payload);
      else await api.post('/questions', payload);
      toast.success(editing ? 'Question updated.' : 'Manual question added.');
      setEditing(null);
      setCreating(false);
      load();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  return (
    <AppShellLayout>
      <PageHeader
        title={defaultStatus === 'DRAFT' ? 'Question Review Queue' : 'Question Bank'}
        subtitle="Inspect source evidence, edit wording, approve or reject AI drafts, and build assessments."
        action={<Button size="sm" onClick={openCreate}><Plus className="w-4 h-4" /> Add Manual Question</Button>}
      />

      <div className="grid sm:grid-cols-3 gap-3 mb-6">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
          <Input placeholder="Search questions..." value={qFilter} onChange={(e) => setQFilter(e.target.value)} className="pl-10" />
        </div>
        <Select value={courseFilter} onChange={(e) => setCourseFilter(e.target.value)}>
          <option value="">All Courses</option>
          {courses.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
        </Select>
        <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="">All Review Statuses</option>
          <option value="DRAFT">Draft (Needs Review)</option>
          <option value="APPROVED">Approved</option>
          <option value="REJECTED">Rejected</option>
        </Select>
      </div>

      {loading ? (
        <div className="space-y-3"><Skeleton className="h-36 rounded-2xl" /><Skeleton className="h-36 rounded-2xl" /></div>
      ) : questions.length === 0 ? (
        <EmptyState
          icon={<Database className="w-6 h-6" />}
          title="No questions found"
          description="Generate drafts in AI Quiz Studio or create a manual question."
        />
      ) : (
        <div className="space-y-4">
          {questions.map((q) => (
            <Card key={q.id} className="p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone={q.reviewStatus === 'APPROVED' ? 'emerald' : q.reviewStatus === 'REJECTED' ? 'red' : 'amber'}>
                    {q.reviewStatus}
                  </Badge>
                  <Badge tone="indigo">{q.topicName}</Badge>
                  <Badge tone="slate">{q.difficulty}</Badge>
                  <Badge tone="slate">{q.questionType.replace('_', ' ')}</Badge>
                  {q.aiGenerated && (
                    <Badge tone={q.evidenceVerified ? 'teal' : 'amber'}>
                      {q.evidenceVerified ? 'Evidence Verified' : 'Verify Source'}
                    </Badge>
                  )}
                </div>
                <span className="text-xs font-semibold text-slate-500">{q.courseTitle} · {q.marks} pt</span>
              </div>

              <p className="text-sm font-semibold text-navy mt-3">{q.questionText}</p>

              {q.options?.length > 0 && (
                <div className="mt-3 grid sm:grid-cols-2 gap-2 text-xs">
                  {q.options.map((o) => (
                    <div key={o.optionKey} className={`px-3 py-2 rounded-lg border ${o.isCorrect || o.optionKey === q.correctAnswer ? 'bg-teal-50 border-teal-300 text-teal-900 font-semibold' : 'bg-surface border-slate-200 text-slate-600'}`}>
                      <strong>{o.optionKey}.</strong> {o.optionText}
                    </div>
                  ))}
                </div>
              )}

              {q.explanation && <p className="text-xs text-slate-500 mt-2.5"><strong>Explanation:</strong> {q.explanation}</p>}

              {q.sources?.length > 0 && (
                <div className="mt-3">
                  <button
                    type="button"
                    onClick={() => setExpandedSrc((p) => ({ ...p, [q.id]: !p[q.id] }))}
                    className="text-xs font-semibold text-violet-700 hover:underline inline-flex items-center gap-1"
                  >
                    <FileSearch className="w-3.5 h-3.5" />
                    {expandedSrc[q.id] ? 'Hide' : 'Inspect'} Source Evidence ({q.sources[0].documentName})
                  </button>
                  {expandedSrc[q.id] && (
                    <div className="mt-2 p-3.5 rounded-xl bg-lavender/60 border border-violet-200/80 text-xs text-slate-700">
                      <p className="font-bold text-violet-800">
                        {q.sources[0].documentName}
                        {q.sources[0].pageNumber ? ` · Page ${q.sources[0].pageNumber}` : ''}
                        {q.sources[0].sectionHeading ? ` · ${q.sources[0].sectionHeading}` : ''}
                      </p>
                      <p className="italic mt-1">“{q.sources[0].excerpt}”</p>
                      {q.sources[0].verificationNote && (
                        <p className="text-[11px] text-slate-500 mt-1">{q.sources[0].verificationNote}</p>
                      )}
                    </div>
                  )}
                </div>
              )}

              <div className="mt-4 pt-3 border-t border-slate-100 flex flex-wrap gap-2">
                {q.reviewStatus !== 'APPROVED' && (
                  <Button variant="teal" size="sm" onClick={() => act(q.id, 'approve')}>
                    <CheckCircle2 className="w-3.5 h-3.5" /> Approve
                  </Button>
                )}
                {q.reviewStatus !== 'REJECTED' && (
                  <Button variant="outline" size="sm" onClick={() => act(q.id, 'reject')}>
                    <XCircle className="w-3.5 h-3.5" /> Reject
                  </Button>
                )}
                <Button variant="outline" size="sm" onClick={() => openEdit(q)}><Edit3 className="w-3.5 h-3.5" /> Edit</Button>
                {q.aiGenerated && (
                  <Button variant="secondary" size="sm" onClick={() => act(q.id, 'regenerate')}>
                    <RefreshCw className="w-3.5 h-3.5" /> Regenerate
                  </Button>
                )}
                <Button variant="ghost" size="sm" onClick={() => act(q.id, 'delete')} className="text-red-600 ml-auto">
                  <Trash2 className="w-3.5 h-3.5" />
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal open={creating || !!editing} onClose={() => { setCreating(false); setEditing(null); }} title={editing ? 'Edit Question' : 'Create Manual Question'} maxWidth="max-w-xl">
        <form onSubmit={saveQuestion} className="space-y-3.5">
          <div className="grid sm:grid-cols-2 gap-3">
            <Select label="Course" value={form.courseId} onChange={(e) => setForm({ ...form, courseId: e.target.value })} disabled={!!editing}>
              {courses.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
            </Select>
            <Input label="Topic" value={form.topicName} onChange={(e) => setForm({ ...form, topicName: e.target.value })} required />
          </div>
          <Textarea label="Question Text" rows={3} value={form.questionText} onChange={(e) => setForm({ ...form, questionText: e.target.value })} required />
          <div className="grid sm:grid-cols-3 gap-3">
            <Select label="Type" value={form.questionType} onChange={(e) => setForm({ ...form, questionType: e.target.value as QuestionType })}>
              <option value="MULTIPLE_CHOICE">Multiple Choice</option>
              <option value="TRUE_FALSE">True / False</option>
              <option value="SHORT_ANSWER">Short Answer</option>
            </Select>
            <Select label="Difficulty" value={form.difficulty} onChange={(e) => setForm({ ...form, difficulty: e.target.value as DifficultyLevel })}>
              <option value="BEGINNER">Beginner</option>
              <option value="INTERMEDIATE">Intermediate</option>
              <option value="ADVANCED">Advanced</option>
            </Select>
            <Input label="Marks" type="number" step="0.5" min={0.5} value={form.marks} onChange={(e) => setForm({ ...form, marks: Number(e.target.value) })} />
          </div>
          {form.questionType === 'MULTIPLE_CHOICE' && (
            <div className="grid sm:grid-cols-2 gap-2.5">
              <Input label="Option A" value={form.optA} onChange={(e) => setForm({ ...form, optA: e.target.value })} required />
              <Input label="Option B" value={form.optB} onChange={(e) => setForm({ ...form, optB: e.target.value })} required />
              <Input label="Option C" value={form.optC} onChange={(e) => setForm({ ...form, optC: e.target.value })} />
              <Input label="Option D" value={form.optD} onChange={(e) => setForm({ ...form, optD: e.target.value })} />
            </div>
          )}
          <Input label="Correct Answer (A/B/C/D, TRUE/FALSE, or reference text)" value={form.correctAnswer} onChange={(e) => setForm({ ...form, correctAnswer: e.target.value })} required />
          <Textarea label="Explanation" rows={2} value={form.explanation} onChange={(e) => setForm({ ...form, explanation: e.target.value })} />
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => { setCreating(false); setEditing(null); }}>Cancel</Button>
            <Button type="submit">{editing ? 'Save Changes' : 'Add Question'}</Button>
          </div>
        </form>
      </Modal>
    </AppShellLayout>
  );
};
