import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Brain, AlertTriangle, TrendingUp, CheckCircle2, Sparkles } from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, Cell } from 'recharts';
import { AppShellLayout } from '../../layouts/AppShellLayout';
import { Button, Card, EmptyState, MasteryBadge, PageHeader, ProgressBar, Skeleton } from '../../components/ui';
import { api } from '../../api/client';
import { MasteryItem } from '../../types';

export const LearningGapPage: React.FC = () => {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/analytics/student')
      .then((r) => setData(r.data))
      .catch(() => setData(null))
      .finally(() => setLoading(false));
  }, []);

  const mastery: MasteryItem[] = data?.mastery || [];
  const strong: MasteryItem[] = data?.strongTopics || [];
  const developing: MasteryItem[] = data?.developingTopics || [];
  const weak: MasteryItem[] = data?.weakTopics || [];

  return (
    <AppShellLayout>
      <PageHeader
        title="AI Learning Gap Analyzer"
        subtitle="Transparent topic-level mastery diagnostics calculated from your real assessment and practice attempts."
        action={
          <Link to="/student/practice">
            <Button size="sm"><Sparkles className="w-4 h-4" /> Recommended Practice</Button>
          </Link>
        }
      />
      {loading ? (
        <Skeleton className="h-72 rounded-2xl" />
      ) : mastery.length === 0 ? (
        <EmptyState
          icon={<Brain className="w-6 h-6" />}
          title="Complete an assessment to unlock Learning Intelligence"
          description="Once you attempt questions mapped to topics, Learnova identifies your strengths and gaps automatically."
          action={<Link to="/student/assessments"><Button size="sm">View Assessments</Button></Link>}
        />
      ) : (
        <div className="space-y-6">
          <div className="grid md:grid-cols-3 gap-5">
            <Card className="p-5 border-emerald-200/80">
              <div className="flex items-center gap-2 text-emerald-700 font-bold text-sm mb-3">
                <CheckCircle2 className="w-4 h-4" /> Strong Topics ({strong.length})
              </div>
              {strong.length === 0 ? <p className="text-xs text-slate-500">Keep practicing to build strong mastery.</p> : (
                <ul className="space-y-2 text-sm">
                  {strong.map((m) => (
                    <li key={`${m.courseId}-${m.topicName}`} className="flex justify-between">
                      <span className="font-medium text-navy">{m.topicName}</span>
                      <span className="font-bold text-emerald-700">{Math.round(Number(m.masteryScore))}%</span>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
            <Card className="p-5 border-amber-200/80">
              <div className="flex items-center gap-2 text-amber-700 font-bold text-sm mb-3">
                <TrendingUp className="w-4 h-4" /> Developing ({developing.length})
              </div>
              {developing.length === 0 ? <p className="text-xs text-slate-500">No topics currently in Developing range.</p> : (
                <ul className="space-y-2 text-sm">
                  {developing.map((m) => (
                    <li key={`${m.courseId}-${m.topicName}`} className="flex justify-between">
                      <span className="font-medium text-navy">{m.topicName}</span>
                      <span className="font-bold text-amber-700">{Math.round(Number(m.masteryScore))}%</span>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
            <Card className="p-5 border-red-200/80">
              <div className="flex items-center gap-2 text-red-700 font-bold text-sm mb-3">
                <AlertTriangle className="w-4 h-4" /> Needs Practice ({weak.length})
              </div>
              {weak.length === 0 ? <p className="text-xs text-slate-500">Great work — no weak topics flagged!</p> : (
                <ul className="space-y-2 text-sm">
                  {weak.map((m) => (
                    <li key={`${m.courseId}-${m.topicName}`} className="flex justify-between">
                      <span className="font-medium text-navy">{m.topicName}</span>
                      <span className="font-bold text-red-600">{Math.round(Number(m.masteryScore))}%</span>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </div>

          <Card className="p-6">
            <h2 className="text-base font-bold text-navy mb-4">Mastery by Topic</h2>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={mastery.map((m) => ({ name: m.topicName, score: Number(m.masteryScore) }))}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#475569' }} />
                  <YAxis domain={[0, 100]} unit="%" tick={{ fontSize: 11, fill: '#64748B' }} />
                  <Tooltip />
                  <Bar dataKey="score" radius={[8, 8, 0, 0]}>
                    {mastery.map((m, i) => (
                      <Cell key={i} fill={Number(m.masteryScore) >= 85 ? '#0D9488' : Number(m.masteryScore) >= 70 ? '#4F46E5' : Number(m.masteryScore) >= 50 ? '#F59E0B' : '#DC2626'} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
            <p className="text-xs text-slate-500 mt-4 bg-slate-50 p-3 rounded-xl border border-slate-200/70">
              <strong>Formula:</strong> Mastery score = (correct answers ÷ total answered questions) × 100. Levels require at least 2 answered questions:
              &ge;85% Mastered · &ge;70% Proficient · &ge;50% Developing · &lt;50% Needs Practice.
            </p>
          </Card>

          <Card className="p-6">
            <h2 className="text-base font-bold text-navy mb-4">Detailed Topic Breakdown</h2>
            <div className="space-y-4">
              {mastery.map((m) => (
                <div key={`${m.courseId}-${m.topicName}`} className="p-4 rounded-xl bg-surface border border-slate-200/70">
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                    <div>
                      <p className="text-sm font-bold text-navy">{m.topicName}</p>
                      <p className="text-xs text-slate-500">{m.courseTitle} · {m.correctCount}/{m.totalAnswered} correct</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-extrabold text-navy">{Math.round(Number(m.masteryScore))}%</span>
                      <MasteryBadge level={m.masteryLevel} />
                    </div>
                  </div>
                  <ProgressBar
                    value={Number(m.masteryScore)}
                    color={Number(m.masteryScore) >= 85 ? 'teal' : Number(m.masteryScore) >= 70 ? 'indigo' : Number(m.masteryScore) >= 50 ? 'amber' : 'red'}
                  />
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}
    </AppShellLayout>
  );
};
