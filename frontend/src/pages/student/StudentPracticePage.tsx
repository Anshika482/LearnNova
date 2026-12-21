import React, { useEffect, useState } from 'react';
import { Sparkles, Play, CheckCircle2, XCircle, History } from 'lucide-react';
import { AppShellLayout } from '../../layouts/AppShellLayout';
import { Badge, Button, Card, EmptyState, MasteryBadge, PageHeader, Skeleton } from '../../components/ui';
import { api, getApiErrorMessage } from '../../api/client';
import { useToast } from '../../contexts/ToastContext';
import { PracticeRecommendation } from '../../types';

export const StudentPracticePage: React.FC = () => {
  const toast = useToast();
  const [recs, setRecs] = useState<PracticeRecommendation[]>([]);
  const [loading, setLoading] = useState(true);
  const [session, setSession] = useState<any>(null);
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [result, setResult] = useState<any>(null);
  const [busy, setBusy] = useState(false);

  const load = () => {
    setLoading(true);
    api.get<PracticeRecommendation[]>('/practice/recommendations')
      .then((r) => setRecs(r.data))
      .catch(() => setRecs([]))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const start = async (rec: PracticeRecommendation) => {
    setBusy(true);
    setResult(null);
    setAnswers({});
    try {
      const { data } = await api.post('/practice/sessions', {
        courseId: rec.courseId,
        topicName: rec.topicName,
        questionCount: 5,
      });
      setSession(data);
    } catch (e) {
      toast.error(getApiErrorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const submit = async () => {
    setBusy(true);
    try {
      const { data } = await api.post(`/practice/sessions/${session.sessionId}/submit`, { answers });
      setResult(data);
      toast.success(`Practice complete! Score: ${data.scorePercentage}%`);
      load();
    } catch (e) {
      toast.error(getApiErrorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AppShellLayout>
      <PageHeader
        title="Personalized Practice Lab"
        subtitle="Targeted practice sets generated from approved course questions in your weakest topics."
      />

      {result ? (
        <Card className="p-6 max-w-3xl mx-auto space-y-5">
          <div className="flex items-center justify-between flex-wrap gap-3">
            <div>
              <Badge tone="teal">Session Complete</Badge>
              <h2 className="text-2xl font-bold text-navy mt-1">{result.scorePercentage}% ({result.correctCount}/{result.totalQuestions})</h2>
              <p className="text-sm text-slate-600">Updated topic mastery: <strong>{result.updatedMasteryScore}%</strong> ({result.updatedMasteryLevel.replace('_', ' ')})</p>
            </div>
            <Button onClick={() => { setSession(null); setResult(null); }}>Back to Recommendations</Button>
          </div>
          <div className="space-y-3">
            {result.review.map((r: any, i: number) => (
              <div key={r.questionId} className="p-4 rounded-xl bg-surface border border-slate-200/70">
                <div className="flex items-center gap-2 mb-1">
                  <Badge tone="slate">Q{i + 1}</Badge>
                  {r.isCorrect ? <Badge tone="emerald"><CheckCircle2 className="w-3 h-3" /> Correct</Badge> : <Badge tone="red"><XCircle className="w-3 h-3" /> Incorrect</Badge>}
                </div>
                <p className="text-sm font-semibold text-navy">{r.questionText}</p>
                <p className="text-xs text-slate-600 mt-1">Your answer: <strong>{r.studentAnswer || '(none)'}</strong> · Correct: <strong className="text-teal-700">{r.correctAnswer}</strong></p>
                {r.explanation && <p className="text-xs text-slate-500 mt-1">{r.explanation}</p>}
              </div>
            ))}
          </div>
        </Card>
      ) : session ? (
        <Card className="p-6 max-w-3xl mx-auto space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-indigo-600">{session.courseTitle}</p>
              <h2 className="text-xl font-bold text-navy">Practice: {session.topicName}</h2>
            </div>
            <Button variant="ghost" size="sm" onClick={() => setSession(null)}>Cancel</Button>
          </div>
          {session.questions.map((q: any, i: number) => (
            <div key={q.id} className="p-4 rounded-xl bg-surface border border-slate-200/70 space-y-3">
              <p className="text-sm font-semibold text-navy">{i + 1}. {q.questionText}</p>
              <div className="grid sm:grid-cols-2 gap-2">
                {q.options.map((o: any) => (
                  <button
                    key={o.key}
                    type="button"
                    onClick={() => setAnswers((p) => ({ ...p, [q.id]: o.key }))}
                    className={`p-3 rounded-xl border text-left text-xs transition ${
                      answers[q.id] === o.key
                        ? 'border-indigo-500 bg-indigo-50 font-semibold text-navy'
                        : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-700'
                    }`}
                  >
                    <strong>{o.key}.</strong> {o.text}
                  </button>
                ))}
              </div>
            </div>
          ))}
          <Button onClick={submit} loading={busy} size="lg" className="w-full">Submit Practice Session</Button>
        </Card>
      ) : loading ? (
        <Skeleton className="h-60 rounded-2xl" />
      ) : recs.length === 0 ? (
        <EmptyState
          icon={<Sparkles className="w-6 h-6" />}
          title="No practice recommendations right now"
          description="Either you've mastered every assessed topic or you haven't completed an assessment yet."
        />
      ) : (
        <div className="grid md:grid-cols-2 gap-5">
          {recs.map((rec) => (
            <Card key={`${rec.courseId}-${rec.topicName}`} className="p-6 flex flex-col">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-xs font-semibold text-indigo-600 uppercase tracking-wide">{rec.courseTitle}</p>
                  <h3 className="text-lg font-bold text-navy mt-1">{rec.topicName}</h3>
                </div>
                <MasteryBadge level={rec.masteryLevel} />
              </div>
              <p className="text-sm text-slate-600 mt-2.5 flex-1">{rec.reason}</p>
              <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                <span>Current mastery: <strong className="text-navy">{Math.round(Number(rec.masteryScore))}%</strong></span>
                <span>{rec.availableQuestions} approved Qs</span>
              </div>
              <Button className="mt-4 w-full" size="sm" loading={busy} onClick={() => start(rec)}>
                <Play className="w-3.5 h-3.5" /> Start Targeted Practice
              </Button>
            </Card>
          ))}
        </div>
      )}
    </AppShellLayout>
  );
};

export const PracticeHistoryPage: React.FC = () => {
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/practice/history')
      .then((r) => setItems(r.data))
      .catch(() => setItems([]))
      .finally(() => setLoading(false));
  }, []);

  return (
    <AppShellLayout>
      <PageHeader title="Practice History" subtitle="Review your completed adaptive practice sessions." />
      {loading ? (
        <Skeleton className="h-56 rounded-2xl" />
      ) : items.length === 0 ? (
        <EmptyState icon={<History className="w-6 h-6" />} title="No practice sessions yet" description="Start a recommended practice set to build your history." />
      ) : (
        <Card className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-left text-xs uppercase text-slate-500 border-b border-slate-200">
              <tr>
                <th className="px-5 py-3">Topic</th>
                <th className="px-5 py-3">Course</th>
                <th className="px-5 py-3">Score</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {items.map((p) => (
                <tr key={p.id}>
                  <td className="px-5 py-3.5 font-semibold text-navy">{p.topicName}</td>
                  <td className="px-5 py-3.5 text-slate-600">{p.courseTitle}</td>
                  <td className="px-5 py-3.5 font-bold text-indigo-600">{p.scorePercentage}% ({p.correctCount}/{p.totalQuestions})</td>
                  <td className="px-5 py-3.5"><Badge tone={p.status === 'COMPLETED' ? 'emerald' : 'amber'}>{p.status}</Badge></td>
                  <td className="px-5 py-3.5 text-slate-500 text-xs">{new Date(p.createdAt).toLocaleDateString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}
    </AppShellLayout>
  );
};
