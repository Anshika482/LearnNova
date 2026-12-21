import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Sparkles, CheckCircle2, FileText, Loader2 } from 'lucide-react';
import { AppShellLayout } from '../../layouts/AppShellLayout';
import { Badge, Button, Card, Input, PageHeader, ProgressBar, Select } from '../../components/ui';
import { api, getApiErrorMessage } from '../../api/client';
import { useToast } from '../../contexts/ToastContext';
import { AiGenerationJob, Course, DifficultyLevel, QuestionType, StudyMaterial } from '../../types';

const STAGES = [
  'Preparing documents',
  'Analyzing content',
  'Generating questions',
  'Validating source excerpts',
  'Ready for instructor review',
];

export const AiQuizStudioPage: React.FC = () => {
  const toast = useToast();
  const navigate = useNavigate();
  const [courses, setCourses] = useState<Course[]>([]);
  const [materials, setMaterials] = useState<StudyMaterial[]>([]);
  const [courseId, setCourseId] = useState('');
  const [selectedMaterials, setSelectedMaterials] = useState<number[]>([]);
  const [title, setTitle] = useState('');
  const [count, setCount] = useState(5);
  const [questionType, setQuestionType] = useState<QuestionType>('MULTIPLE_CHOICE');
  const [difficulty, setDifficulty] = useState<DifficultyLevel>('INTERMEDIATE');
  const [topicFocus, setTopicFocus] = useState('');
  const [marks, setMarks] = useState(1);
  const [generating, setGenerating] = useState(false);
  const [job, setJob] = useState<AiGenerationJob | null>(null);
  const [recentJobs, setRecentJobs] = useState<AiGenerationJob[]>([]);

  useEffect(() => {
    api.get<Course[]>('/courses/mine').then((r) => {
      setCourses(r.data);
      if (r.data.length > 0) setCourseId(String(r.data[0].id));
    });
    api.get<AiGenerationJob[]>('/ai/jobs').then((r) => setRecentJobs(r.data)).catch(() => {});
  }, []);

  useEffect(() => {
    if (!courseId) return;
    api.get<StudyMaterial[]>(`/courses/${courseId}/materials`).then((r) => {
      const ready = r.data.filter((m) => m.processingStatus === 'READY');
      setMaterials(ready);
      setSelectedMaterials(ready.map((m) => m.id));
    }).catch(() => setMaterials([]));
  }, [courseId]);

  const toggleMat = (id: number) => {
    setSelectedMaterials((prev) => prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]);
  };

  const generate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedMaterials.length === 0) {
      toast.error('Select at least one processed study material.');
      return;
    }
    setGenerating(true);
    setJob(null);
    try {
      const { data } = await api.post<AiGenerationJob>('/ai/quizzes/generate', {
        courseId: Number(courseId),
        materialIds: selectedMaterials,
        title: title.trim() || 'AI Generated Draft Quiz',
        questionCount: count,
        questionType,
        difficulty,
        topicFocus: topicFocus.trim() || undefined,
        marksPerQuestion: marks,
      });
      setJob(data);
      toast.success(`Generated ${data.generatedCount} draft question(s) (${data.verifiedCount} verified)!`);
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setGenerating(false);
    }
  };

  return (
    <AppShellLayout>
      <PageHeader
        title="AI Quiz Studio"
        subtitle="Generate strictly document-grounded draft questions with verified source excerpts and page citations."
      />

      <div className="grid lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2 p-6 sm:p-8">
          <div className="mb-5 p-4 rounded-2xl gradient-ai text-white flex items-center gap-3">
            <Sparkles className="w-6 h-6 text-cyan-300 shrink-0" />
            <div>
              <h2 className="text-sm font-bold">Source-Grounded Generation Engine</h2>
              <p className="text-xs opacity-85">Document content is isolated as untrusted reference material and every excerpt is verified before review.</p>
            </div>
          </div>

          <form onSubmit={generate} className="space-y-4">
            <div className="grid sm:grid-cols-2 gap-4">
              <Select label="Course" value={courseId} onChange={(e) => setCourseId(e.target.value)} required>
                {courses.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
              </Select>
              <Input label="Quiz / Batch Title" placeholder="e.g. Week 3 Normalization Quiz" value={title} onChange={(e) => setTitle(e.target.value)} required />
            </div>

            <div>
              <span className="block text-sm font-medium text-slate-700 mb-2">Source Study Materials</span>
              {materials.length === 0 ? (
                <p className="text-xs text-amber-700 bg-amber-50 p-3 rounded-xl border border-amber-200">
                  No processed (READY) documents found for this course. Upload one in Documents first.
                </p>
              ) : (
                <div className="grid sm:grid-cols-2 gap-2.5">
                  {materials.map((m) => {
                    const checked = selectedMaterials.includes(m.id);
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => toggleMat(m.id)}
                        className={`p-3 rounded-xl border text-left flex items-center gap-2.5 text-xs transition ${
                          checked ? 'border-indigo-500 bg-indigo-50/70' : 'border-slate-200 bg-white hover:bg-slate-50'
                        }`}
                      >
                        <FileText className={`w-4 h-4 shrink-0 ${checked ? 'text-indigo-600' : 'text-slate-400'}`} />
                        <div className="min-w-0">
                          <p className="font-semibold text-navy truncate">{m.originalFilename}</p>
                          <p className="text-slate-500">{m.sectionCount} sections</p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="grid sm:grid-cols-4 gap-3">
              <Input label="Questions" type="number" min={1} max={20} value={count} onChange={(e) => setCount(Number(e.target.value))} />
              <Select label="Question Type" value={questionType} onChange={(e) => setQuestionType(e.target.value as QuestionType)}>
                <option value="MULTIPLE_CHOICE">Multiple Choice</option>
                <option value="TRUE_FALSE">True / False</option>
                <option value="SHORT_ANSWER">Short Answer</option>
              </Select>
              <Select label="Difficulty" value={difficulty} onChange={(e) => setDifficulty(e.target.value as DifficultyLevel)}>
                <option value="BEGINNER">Beginner</option>
                <option value="INTERMEDIATE">Intermediate</option>
                <option value="ADVANCED">Advanced</option>
              </Select>
              <Input label="Marks Each" type="number" step="0.5" min={0.5} value={marks} onChange={(e) => setMarks(Number(e.target.value))} />
            </div>

            <Input label="Focus Topic / Learning Objective (Optional)" placeholder="e.g. Third Normal Form or TCP Handshake" value={topicFocus} onChange={(e) => setTopicFocus(e.target.value)} />

            <Button type="submit" size="lg" loading={generating} className="w-full">
              <Sparkles className="w-4 h-4" /> Generate Source-Grounded Questions
            </Button>
          </form>
        </Card>

        <div className="space-y-5">
          <Card className="p-6">
            <h3 className="text-sm font-bold text-navy mb-3">Generation Pipeline</h3>
            <div className="space-y-2.5">
              {STAGES.map((st, i) => {
                const done = job?.status === 'COMPLETED' || (generating && i < 2);
                const active = generating && i === 2;
                return (
                  <div key={st} className="flex items-center gap-2.5 text-xs">
                    {done ? (
                      <CheckCircle2 className="w-4 h-4 text-teal-600 shrink-0" />
                    ) : active ? (
                      <Loader2 className="w-4 h-4 text-indigo-600 animate-spin shrink-0" />
                    ) : (
                      <span className="w-4 h-4 rounded-full border border-slate-300 shrink-0" />
                    )}
                    <span className={done ? 'font-semibold text-navy' : 'text-slate-500'}>{st}</span>
                  </div>
                );
              })}
            </div>
            {job && (
              <div className="mt-5 pt-4 border-t border-slate-100 space-y-3">
                <ProgressBar value={job.progressPercent} color={job.status === 'COMPLETED' ? 'teal' : 'indigo'} />
                <div className="text-xs text-slate-600 space-y-1">
                  <p>Provider: <strong>{job.providerName}</strong></p>
                  <p>Generated: <strong>{job.generatedCount}</strong> draft question(s)</p>
                  <p>Evidence verified: <strong className="text-teal-700">{job.verifiedCount}</strong> / {job.generatedCount}</p>
                </div>
                <Button variant="teal" className="w-full" size="sm" onClick={() => navigate('/instructor/question-review')}>
                  Review & Approve Questions →
                </Button>
              </div>
            )}
          </Card>

          <Card className="p-6">
            <h3 className="text-sm font-bold text-navy mb-3">Recent Jobs</h3>
            {recentJobs.length === 0 ? (
              <p className="text-xs text-slate-500">No generation jobs yet.</p>
            ) : (
              <div className="space-y-2.5">
                {recentJobs.slice(0, 5).map((j) => (
                  <div key={j.id} className="p-3 rounded-xl bg-surface border border-slate-200/70 text-xs">
                    <div className="flex justify-between gap-2">
                      <span className="font-semibold text-navy truncate">{j.title}</span>
                      <Badge tone={j.status === 'COMPLETED' ? 'emerald' : 'red'}>{j.status}</Badge>
                    </div>
                    <p className="text-slate-500 mt-0.5">{j.generatedCount} Qs · {j.verifiedCount} verified</p>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      </div>
    </AppShellLayout>
  );
};
