import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { CheckCircle2, XCircle, Clock, FileSearch, Sparkles, ArrowLeft } from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, Cell } from 'recharts';
import { AppShellLayout } from '../../layouts/AppShellLayout';
import { Badge, Button, Card, PageHeader, Skeleton } from '../../components/ui';
import { api, getApiErrorMessage } from '../../api/client';
import { useToast } from '../../contexts/ToastContext';
import { AttemptResult } from '../../types';

export const AttemptResultsPage: React.FC = () => {
  const { attemptId } = useParams();
  const toast = useToast();
  const [res, setRes] = useState<AttemptResult | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get<AttemptResult>(`/attempts/${attemptId}/results`)
      .then((r) => setRes(r.data))
      .catch((e) => toast.error(getApiErrorMessage(e)))
      .finally(() => setLoading(false));
  }, [attemptId]);

  return (
    <AppShellLayout>
      <Link to="/student/assessments" className="inline-flex items-center gap-1.5 text-sm text-slate-600 hover:text-indigo-600 mb-4">
        <ArrowLeft className="w-4 h-4" /> Back to Assessments
      </Link>
      {loading || !res ? (
        <Skeleton className="h-80 rounded-2xl" />
      ) : (
        <div className="space-y-6">
          <PageHeader
            title={res.assessmentTitle}
            subtitle={`${res.courseTitle} · ${res.status.replace('_', ' ')}`}
            action={
              <Link to="/student/practice">
                <Button size="sm"><Sparkles className="w-4 h-4" /> Practice Weak Topics</Button>
              </Link>
            }
          />

          {!res.resultsVisible ? (
            <Card className="p-10 text-center">
              <Clock className="w-10 h-10 text-indigo-600 mx-auto mb-3" />
              <h2 className="text-lg font-bold text-navy">Results Pending Release</h2>
              <p className="text-sm text-slate-500 mt-1">Your instructor will release detailed scores once the assessment closes.</p>
            </Card>
          ) : (
            <>
              <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-4">
                <Card className="p-5 bg-gradient-to-br from-indigo-600 to-violet-600 text-white border-0">
                  <p className="text-xs uppercase font-bold opacity-80">Score</p>
                  <p className="text-3xl font-extrabold mt-1">{res.percentage}%</p>
                  <p className="text-xs opacity-90 mt-1">{res.score} / {res.totalMarks} marks</p>
                </Card>
                <Card className="p-5">
                  <p className="text-xs uppercase font-bold text-slate-500">Status</p>
                  <div className="mt-2">
                    <Badge tone={res.pendingManualCount > 0 ? 'amber' : res.passed ? 'emerald' : 'red'}>
                      {res.pendingManualCount > 0 ? 'Pending Review' : res.passed ? 'Passed' : 'Needs Review'}
                    </Badge>
                  </div>
                </Card>
                <Card className="p-5">
                  <p className="text-xs uppercase font-bold text-slate-500">Correct</p>
                  <p className="text-2xl font-bold text-teal-600 mt-1">{res.correctCount}</p>
                </Card>
                <Card className="p-5">
                  <p className="text-xs uppercase font-bold text-slate-500">Incorrect</p>
                  <p className="text-2xl font-bold text-red-600 mt-1">{res.incorrectCount}</p>
                </Card>
                <Card className="p-5">
                  <p className="text-xs uppercase font-bold text-slate-500">Time Taken</p>
                  <p className="text-2xl font-bold text-navy mt-1">{Math.floor(res.timeTakenSeconds / 60)}m {res.timeTakenSeconds % 60}s</p>
                </Card>
              </div>

              {res.topicBreakdown?.length > 0 && (
                <Card className="p-6">
                  <h2 className="text-base font-bold text-navy mb-4">Topic-wise Performance</h2>
                  <div className="h-60">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={res.topicBreakdown}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                        <XAxis dataKey="topic" tick={{ fontSize: 12, fill: '#475569' }} />
                        <YAxis domain={[0, 100]} unit="%" tick={{ fontSize: 11, fill: '#64748B' }} />
                        <Tooltip />
                        <Bar dataKey="accuracy" radius={[8, 8, 0, 0]}>
                          {res.topicBreakdown.map((t, i) => (
                            <Cell key={i} fill={t.accuracy >= 70 ? '#0D9488' : t.accuracy >= 50 ? '#F59E0B' : '#DC2626'} />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </Card>
              )}

              <div className="space-y-4">
                <h2 className="text-lg font-bold text-navy">Question Review</h2>
                {res.questions.map((q, i) => (
                  <Card key={q.assessmentQuestionId} className="p-5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-2">
                        <Badge tone="slate">Q{i + 1}</Badge>
                        <Badge tone="indigo">{q.topic}</Badge>
                        {q.isCorrect === true && <Badge tone="emerald"><CheckCircle2 className="w-3 h-3" /> Correct</Badge>}
                        {q.isCorrect === false && <Badge tone="red"><XCircle className="w-3 h-3" /> Incorrect</Badge>}
                        {q.isCorrect === null && <Badge tone="amber">Pending Manual Grade</Badge>}
                      </div>
                      <span className="text-xs font-semibold text-slate-500">{q.marksAwarded} / {q.marks}</span>
                    </div>
                    <p className="text-sm font-semibold text-navy mt-3">{q.questionText}</p>
                    <div className="mt-3 text-xs space-y-1 text-slate-600">
                      <p>Your answer: <strong className="text-navy">{q.studentAnswer || '(Unanswered)'}</strong></p>
                      {q.correctAnswer && <p>Correct answer: <strong className="text-teal-700">{q.correctAnswer}</strong></p>}
                      {q.explanation && <p className="pt-1.5 text-slate-600">{q.explanation}</p>}
                    </div>
                    {q.sources?.length > 0 && (
                      <div className="mt-3 p-3 rounded-xl bg-lavender/50 border border-violet-200/70 text-xs text-slate-700">
                        <div className="font-bold text-violet-700 inline-flex items-center gap-1 mb-0.5">
                          <FileSearch className="w-3.5 h-3.5" /> {q.sources[0].documentName}
                          {q.sources[0].pageNumber ? ` · Page ${q.sources[0].pageNumber}` : ''}
                        </div>
                        <p className="italic">“{q.sources[0].excerpt}”</p>
                      </div>
                    )}
                  </Card>
                ))}
              </div>
            </>
          )}
        </div>
      )}
    </AppShellLayout>
  );
};
