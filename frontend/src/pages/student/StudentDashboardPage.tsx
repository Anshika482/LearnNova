import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BookOpen, ClipboardCheck, Award, TrendingUp, Clock, Sparkles, ArrowRight, Brain,
} from 'lucide-react';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { AppShellLayout } from '../../layouts/AppShellLayout';
import { Badge, Button, Card, EmptyState, MasteryBadge, PageHeader, ProgressBar, Skeleton, StatCard } from '../../components/ui';
import { api } from '../../api/client';
import { useAuth } from '../../contexts/AuthContext';
import { MasteryItem } from '../../types';

export const StudentDashboardPage: React.FC = () => {
  const { user } = useAuth();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/analytics/student')
      .then((r) => setData(r.data))
      .catch(() => setData(null))
      .finally(() => setLoading(false));
  }, []);

  return (
    <AppShellLayout>
      <PageHeader
        title={`Welcome back, ${user?.fullName.split(' ')[0] || 'Student'}`}
        subtitle="Track your courses, upcoming assessments, topic mastery, and personalized practice."
        action={
          <Link to="/student/practice">
            <Button size="sm"><Sparkles className="w-4 h-4" /> Start Practice</Button>
          </Link>
        }
      />

      {loading ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-4 mb-6">
          {[1, 2, 3, 4, 5].map((i) => <Skeleton key={i} className="h-28 rounded-2xl" />)}
        </div>
      ) : !data ? (
        <Card className="p-8 text-center text-slate-500">Unable to load dashboard analytics right now.</Card>
      ) : (
        <>
          <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-4 mb-6">
            <StatCard label="Enrolled Courses" value={data.enrolledCourses} icon={<BookOpen className="w-5 h-5" />} accent="indigo" />
            <StatCard label="Completed" value={data.completedAssessments} icon={<ClipboardCheck className="w-5 h-5" />} accent="teal" />
            <StatCard label="Average Score" value={`${data.averageScore}%`} icon={<Award className="w-5 h-5" />} accent="violet" />
            <StatCard label="Overall Progress" value={`${data.overallProgress}%`} icon={<TrendingUp className="w-5 h-5" />} accent="cyan" />
            <StatCard label="Upcoming" value={data.upcomingCount} icon={<Clock className="w-5 h-5" />} accent="amber" />
          </div>

          <div className="grid lg:grid-cols-3 gap-6 mb-6">
            <Card className="lg:col-span-2 p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-base font-bold text-navy">Performance Trend</h2>
                <Link to="/student/learning-gaps" className="text-xs font-semibold text-indigo-600 hover:underline">
                  Open Gap Analyzer →
                </Link>
              </div>
              {data.scoreTrend?.length > 0 ? (
                <div className="h-60">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={data.scoreTrend.map((p: any) => ({ name: p.assessmentTitle.slice(0, 18), score: Number(p.percentage) }))}>
                      <defs>
                        <linearGradient id="scoreGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#4F46E5" stopOpacity={0.28} />
                          <stop offset="95%" stopColor="#4F46E5" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                      <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#64748B' }} />
                      <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#64748B' }} unit="%" />
                      <Tooltip />
                      <Area type="monotone" dataKey="score" stroke="#4F46E5" strokeWidth={2.5} fill="url(#scoreGrad)" />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <EmptyState icon={<TrendingUp className="w-5 h-5" />} title="No attempts yet" description="Complete your first assessment to see your score progression chart." />
              )}
            </Card>

            <Card className="p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-base font-bold text-navy">Upcoming Assessments</h2>
                <Link to="/student/assessments" className="text-xs font-semibold text-indigo-600 hover:underline">View all</Link>
              </div>
              {data.upcomingAssessments?.length > 0 ? (
                <div className="space-y-3">
                  {data.upcomingAssessments.map((a: any) => (
                    <div key={a.id} className="p-3.5 rounded-xl bg-surface border border-slate-200/70">
                      <p className="text-sm font-semibold text-navy">{a.title}</p>
                      <p className="text-xs text-slate-500 mt-0.5">{a.courseTitle} · {a.durationMinutes} min · {a.questionCount} Qs</p>
                      <Link to={`/student/assessments/${a.id}`} className="mt-2.5 inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:underline">
                        Open Assessment <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-slate-500 py-8 text-center">You&apos;re all caught up on assessments!</p>
              )}
            </Card>
          </div>

          <div className="grid lg:grid-cols-2 gap-6">
            <Card className="p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-base font-bold text-navy">My Courses</h2>
                <Link to="/student/my-learning" className="text-xs font-semibold text-indigo-600 hover:underline">My Learning →</Link>
              </div>
              {data.courseProgress?.length > 0 ? (
                <div className="space-y-4">
                  {data.courseProgress.map((c: any) => (
                    <Link key={c.courseId} to={`/student/courses/${c.courseId}`} className="block p-3.5 rounded-xl border border-slate-200/70 hover:border-indigo-300 transition">
                      <div className="flex items-center justify-between gap-2 mb-1.5">
                        <span className="text-sm font-semibold text-navy">{c.title}</span>
                        <Badge tone="indigo">{c.progress}%</Badge>
                      </div>
                      <p className="text-xs text-slate-500 mb-2">{c.completedAssessments}/{c.totalAssessments} assessments · {c.materialCount} materials</p>
                      <ProgressBar value={c.progress} color={c.progress >= 70 ? 'teal' : 'indigo'} />
                    </Link>
                  ))}
                </div>
              ) : (
                <EmptyState
                  icon={<BookOpen className="w-5 h-5" />}
                  title="No courses enrolled yet"
                  description="Explore the course catalog to enroll and start learning."
                  action={<Link to="/courses"><Button size="sm">Explore Courses</Button></Link>}
                />
              )}
            </Card>

            <Card className="p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-base font-bold text-navy inline-flex items-center gap-2">
                  <Brain className="w-4 h-4 text-violet-600" /> Topic Mastery Snapshot
                </h2>
                <Link to="/student/mastery" className="text-xs font-semibold text-indigo-600 hover:underline">Full breakdown →</Link>
              </div>
              {data.mastery?.length > 0 ? (
                <div className="space-y-3">
                  {data.mastery.slice(0, 5).map((m: MasteryItem) => (
                    <div key={`${m.courseId}-${m.topicName}`}>
                      <div className="flex items-center justify-between text-xs mb-1">
                        <span className="font-semibold text-navy">{m.topicName} <span className="text-slate-400 font-normal">· {m.courseTitle}</span></span>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-slate-700">{Math.round(Number(m.masteryScore))}%</span>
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
              ) : (
                <EmptyState icon={<Brain className="w-5 h-5" />} title="No mastery data yet" description="Attempt an assessment to unlock topic-wise mastery tracking." />
              )}
            </Card>
          </div>
        </>
      )}
    </AppShellLayout>
  );
};
