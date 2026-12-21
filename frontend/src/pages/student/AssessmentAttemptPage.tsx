import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Clock, CheckCircle2, ArrowLeft, ArrowRight, Send, AlertTriangle } from 'lucide-react';
import { AppShellLayout } from '../../layouts/AppShellLayout';
import { Badge, Button, Card, Modal, Skeleton, Textarea } from '../../components/ui';
import { api, getApiErrorMessage } from '../../api/client';
import { useToast } from '../../contexts/ToastContext';
import { ActiveAttempt, Assessment } from '../../types';

export const AssessmentInstructionsPage: React.FC = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const [assessment, setAssessment] = useState<Assessment | null>(null);
  const [loading, setLoading] = useState(true);
  const [starting, setStarting] = useState(false);

  useEffect(() => {
    api.get(`/assessments/${id}`)
      .then((r) => setAssessment(r.data.assessment))
      .catch((e) => toast.error(getApiErrorMessage(e)))
      .finally(() => setLoading(false));
  }, [id]);

  const start = async () => {
    setStarting(true);
    try {
      const { data } = await api.post<ActiveAttempt>(`/assessments/${id}/start`);
      navigate(`/student/attempts/${data.attemptId}`);
    } catch (e) {
      toast.error(getApiErrorMessage(e));
    } finally {
      setStarting(false);
    }
  };

  return (
    <AppShellLayout>
      <div className="max-w-3xl mx-auto">
        {loading ? (
          <Skeleton className="h-72 rounded-2xl" />
        ) : assessment ? (
          <Card className="p-8 shadow-soft">
            <Badge tone="indigo" className="mb-3">{assessment.courseTitle}</Badge>
            <h1 className="text-3xl font-extrabold text-navy">{assessment.title}</h1>
            <p className="text-sm text-slate-600 mt-2 leading-relaxed">{assessment.description}</p>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 my-6">
              <div className="p-3.5 rounded-xl bg-surface border border-slate-200/70">
                <p className="text-[11px] uppercase font-bold text-slate-500">Duration</p>
                <p className="text-lg font-bold text-navy">{assessment.durationMinutes} min</p>
              </div>
              <div className="p-3.5 rounded-xl bg-surface border border-slate-200/70">
                <p className="text-[11px] uppercase font-bold text-slate-500">Questions</p>
                <p className="text-lg font-bold text-navy">{assessment.questionCount}</p>
              </div>
              <div className="p-3.5 rounded-xl bg-surface border border-slate-200/70">
                <p className="text-[11px] uppercase font-bold text-slate-500">Passing</p>
                <p className="text-lg font-bold text-navy">{assessment.passingPercentage}%</p>
              </div>
              <div className="p-3.5 rounded-xl bg-surface border border-slate-200/70">
                <p className="text-[11px] uppercase font-bold text-slate-500">Attempts</p>
                <p className="text-lg font-bold text-navy">{assessment.attemptsUsed}/{assessment.maxAttempts}</p>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-indigo-50/70 border border-indigo-200/70 text-sm text-slate-700 space-y-1.5">
              <p className="font-bold text-navy">Instructions</p>
              <p>{assessment.instructions || 'Answer every question carefully. Time is enforced by the server and answers autosave continuously.'}</p>
              <p className="text-xs text-slate-500">If you refresh the page, your active attempt and remaining server time will be restored automatically.</p>
            </div>

            <div className="mt-7 flex flex-wrap gap-3">
              <Button size="lg" onClick={start} loading={starting} disabled={!assessment.activeAttemptId && assessment.attemptsUsed >= assessment.maxAttempts}>
                {assessment.activeAttemptId ? 'Resume Active Attempt' : 'Start Assessment'}
              </Button>
              {assessment.latestAttemptId && (
                <Button variant="outline" size="lg" onClick={() => navigate(`/student/results/${assessment.latestAttemptId}`)}>
                  View Previous Result
                </Button>
              )}
            </div>
          </Card>
        ) : null}
      </div>
    </AppShellLayout>
  );
};

export const AssessmentAttemptPage: React.FC = () => {
  const { attemptId } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const [attempt, setAttempt] = useState<ActiveAttempt | null>(null);
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [idx, setIdx] = useState(0);
  const [remaining, setRemaining] = useState(0);
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved'>('idle');
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get<ActiveAttempt>(`/attempts/${attemptId}`)
      .then((r) => {
        if (r.data.status !== 'IN_PROGRESS') {
          navigate(`/student/results/${attemptId}`, { replace: true });
          return;
        }
        setAttempt(r.data);
        setRemaining(r.data.remainingSeconds);
        const init: Record<number, string> = {};
        r.data.questions.forEach((q) => {
          if (q.savedAnswer) init[q.assessmentQuestionId] = q.savedAnswer;
        });
        setAnswers(init);
      })
      .catch((e) => toast.error(getApiErrorMessage(e)))
      .finally(() => setLoading(false));
  }, [attemptId, navigate]);

  const submitFinal = useCallback(async (auto = false) => {
    setSubmitting(true);
    try {
      await api.post(`/attempts/${attemptId}/submit`, { answers });
      toast.success(auto ? 'Time expired — attempt submitted automatically.' : 'Assessment submitted!');
      navigate(`/student/results/${attemptId}`, { replace: true });
    } catch (e) {
      toast.error(getApiErrorMessage(e));
    } finally {
      setSubmitting(false);
      setConfirmOpen(false);
    }
  }, [attemptId, answers, navigate, toast]);

  useEffect(() => {
    if (!attempt) return;
    const t = setInterval(() => {
      setRemaining((r) => {
        if (r <= 1) {
          clearInterval(t);
          submitFinal(true);
          return 0;
        }
        return r - 1;
      });
    }, 1000);
    return () => clearInterval(t);
  }, [attempt, submitFinal]);

  const updateAnswer = (aqId: number, val: string) => {
    setAnswers((prev) => ({ ...prev, [aqId]: val }));
    setSaveState('saving');
    api.put(`/attempts/${attemptId}/answers`, { answers: { [aqId]: val } })
      .then(() => setSaveState('saved'))
      .catch(() => setSaveState('idle'));
  };

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  if (loading || !attempt) {
    return (
      <AppShellLayout>
        <Skeleton className="h-96 rounded-2xl max-w-4xl mx-auto" />
      </AppShellLayout>
    );
  }

  const q = attempt.questions[idx];
  const answeredCount = attempt.questions.filter((item) => !!answers[item.assessmentQuestionId]?.trim()).length;
  const lowTime = remaining < 120;

  return (
    <AppShellLayout>
      <div className="max-w-5xl mx-auto">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-5 bg-white p-4 rounded-2xl border border-slate-200/80 shadow-card sticky top-20 z-20">
          <div>
            <p className="text-xs font-semibold text-indigo-600">{attempt.courseTitle}</p>
            <h1 className="text-lg font-bold text-navy">{attempt.assessmentTitle}</h1>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-xs text-slate-500 hidden sm:inline">
              {saveState === 'saving' ? 'Saving...' : saveState === 'saved' ? '✓ Autosaved' : `${answeredCount}/${attempt.questions.length} answered`}
            </span>
            <div className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-bold font-mono ${
              lowTime ? 'bg-red-50 text-red-700 border border-red-200 animate-pulse' : 'bg-indigo-50 text-indigo-700 border border-indigo-200'
            }`}>
              <Clock className="w-4 h-4" /> {formatTimer(remaining)}
            </div>
            <Button size="sm" variant="teal" onClick={() => setConfirmOpen(true)}>
              <Send className="w-3.5 h-3.5" /> Submit
            </Button>
          </div>
        </div>

        <div className="grid lg:grid-cols-4 gap-6">
          <Card className="lg:col-span-3 p-6 sm:p-8">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Badge tone="indigo">Question {idx + 1} of {attempt.questions.length}</Badge>
                <Badge tone="slate">{q.topic}</Badge>
              </div>
              <span className="text-xs font-semibold text-slate-500">{q.marks} mark(s)</span>
            </div>

            <h2 className="text-lg font-semibold text-navy leading-snug mb-6">{q.questionText}</h2>

            {q.questionType === 'SHORT_ANSWER' ? (
              <Textarea
                rows={5}
                placeholder="Type your response here..."
                value={answers[q.assessmentQuestionId] || ''}
                onChange={(e) => updateAnswer(q.assessmentQuestionId, e.target.value)}
              />
            ) : (
              <div className="space-y-3">
                {q.options.map((opt) => {
                  const selected = answers[q.assessmentQuestionId] === opt.key;
                  return (
                    <button
                      key={opt.key}
                      type="button"
                      onClick={() => updateAnswer(q.assessmentQuestionId, opt.key)}
                      className={`w-full text-left p-4 rounded-xl border transition-all flex items-start gap-3 ${
                        selected
                          ? 'border-indigo-500 bg-indigo-50/70 ring-2 ring-indigo-500/20'
                          : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'
                      }`}
                    >
                      <span className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold shrink-0 ${
                        selected ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-600'
                      }`}>
                        {opt.key}
                      </span>
                      <span className="text-sm text-navy pt-0.5">{opt.text}</span>
                    </button>
                  );
                })}
              </div>
            )}

            <div className="mt-8 pt-5 border-t border-slate-100 flex items-center justify-between">
              <Button variant="outline" disabled={idx === 0} onClick={() => setIdx((i) => i - 1)}>
                <ArrowLeft className="w-4 h-4" /> Previous
              </Button>
              {idx < attempt.questions.length - 1 ? (
                <Button onClick={() => setIdx((i) => i + 1)}>
                  Next <ArrowRight className="w-4 h-4" />
                </Button>
              ) : (
                <Button variant="teal" onClick={() => setConfirmOpen(true)}>
                  Review & Submit <CheckCircle2 className="w-4 h-4" />
                </Button>
              )}
            </div>
          </Card>

          <Card className="p-5 h-fit">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">Question Navigator</h3>
            <div className="grid grid-cols-5 gap-2">
              {attempt.questions.map((item, i) => {
                const answered = !!answers[item.assessmentQuestionId]?.trim();
                const current = i === idx;
                return (
                  <button
                    key={item.assessmentQuestionId}
                    type="button"
                    onClick={() => setIdx(i)}
                    className={`h-9 rounded-lg text-xs font-bold transition ${
                      current
                        ? 'ring-2 ring-indigo-600 bg-indigo-600 text-white'
                        : answered
                        ? 'bg-teal-100 text-teal-800 border border-teal-200'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {i + 1}
                  </button>
                );
              })}
            </div>
            <div className="mt-4 pt-4 border-t border-slate-100 text-[11px] text-slate-500 space-y-1">
              <p>• Answered: {answeredCount}</p>
              <p>• Unanswered: {attempt.questions.length - answeredCount}</p>
            </div>
          </Card>
        </div>

        <Modal open={confirmOpen} onClose={() => setConfirmOpen(false)} title="Submit Assessment?">
          <div className="space-y-4">
            <div className="flex items-start gap-3 p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-sm text-amber-900">
              <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5 text-amber-600" />
              <div>
                <p className="font-semibold">You have answered {answeredCount} of {attempt.questions.length} questions.</p>
                <p className="text-xs mt-0.5">Once submitted, your attempt cannot be changed.</p>
              </div>
            </div>
            <div className="flex justify-end gap-2.5">
              <Button variant="outline" onClick={() => setConfirmOpen(false)}>Keep Working</Button>
              <Button variant="teal" loading={submitting} onClick={() => submitFinal(false)}>Confirm Submit</Button>
            </div>
          </div>
        </Modal>
      </div>
    </AppShellLayout>
  );
};
