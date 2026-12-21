import React, { useEffect, useState } from 'react';
import { Grid, AlertTriangle, BarChart3 } from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, Cell } from 'recharts';
import { AppShellLayout } from '../../layouts/AppShellLayout';
import { Badge, Card, EmptyState, PageHeader, Select, Skeleton } from '../../components/ui';
import { api } from '../../api/client';
import { Course } from '../../types';

export const InstructorAnalyticsPage: React.FC = () => {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/analytics/instructor')
      .then((r) => setData(r.data))
      .catch(() => setData(null))
      .finally(() => setLoading(false));
  }, []);

  return (
    <AppShellLayout>
      <PageHeader title="Instructor Analytics" subtitle="Class performance, score distributions, and topic mastery averages across your courses." />
      {loading ? (
        <Skeleton className="h-72 rounded-2xl" />
      ) : !data ? (
        <EmptyState icon={<BarChart3 className="w-6 h-6" />} title="No analytics available" description="Publish assessments to collect performance data." />
      ) : (
        <div className="grid lg:grid-cols-2 gap-6">
          <Card className="p-6">
            <h2 className="text-base font-bold text-navy mb-4">Score Distribution</h2>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.scoreDistribution}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="range" tick={{ fontSize: 12, fill: '#475569' }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748B' }} />
                  <Tooltip />
                  <Bar dataKey="count" fill="#4F46E5" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>

          <Card className="p-6">
            <h2 className="text-base font-bold text-navy mb-4">Average Mastery by Topic</h2>
            {data.topicAverages?.length > 0 ? (
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.topicAverages}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis dataKey="topic" tick={{ fontSize: 11, fill: '#475569' }} />
                    <YAxis domain={[0, 100]} unit="%" tick={{ fontSize: 11, fill: '#64748B' }} />
                    <Tooltip />
                    <Bar dataKey="averageScore" radius={[8, 8, 0, 0]}>
                      {data.topicAverages.map((t: any, i: number) => (
                        <Cell key={i} fill={t.averageScore >= 75 ? '#0D9488' : t.averageScore >= 55 ? '#F59E0B' : '#DC2626'} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <p className="text-sm text-slate-500 py-10 text-center">No topic mastery records yet.</p>
            )}
          </Card>
        </div>
      )}
    </AppShellLayout>
  );
};

export const ClassHeatmapPage: React.FC = () => {
  const [courses, setCourses] = useState<Course[]>([]);
  const [courseId, setCourseId] = useState('');
  const [heatmap, setHeatmap] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get<Course[]>('/courses/mine').then((r) => {
      const pub = r.data;
      setCourses(pub);
      if (pub.length > 0) setCourseId(String(pub[0].id));
      else setLoading(false);
    });
  }, []);

  useEffect(() => {
    if (!courseId) return;
    setLoading(true);
    api.get(`/analytics/courses/${courseId}/heatmap`)
      .then((r) => setHeatmap(r.data))
      .catch(() => setHeatmap(null))
      .finally(() => setLoading(false));
  }, [courseId]);

  const cellStyle = (score: number | null) => {
    if (score === null || score === undefined) return 'bg-slate-100 text-slate-400';
    if (score >= 85) return 'bg-emerald-100 text-emerald-900 border-emerald-200';
    if (score >= 70) return 'bg-teal-100 text-teal-900 border-teal-200';
    if (score >= 50) return 'bg-amber-100 text-amber-900 border-amber-200';
    return 'bg-red-100 text-red-900 border-red-200';
  };

  return (
    <AppShellLayout>
      <PageHeader
        title="Class Performance Heatmap"
        subtitle="Identify struggling topics across your cohort at a glance. Missing data is distinguished from 0%."
        action={
          <div className="w-64">
            <Select value={courseId} onChange={(e) => setCourseId(e.target.value)} aria-label="Select course">
              {courses.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
            </Select>
          </div>
        }
      />

      {loading ? (
        <Skeleton className="h-72 rounded-2xl" />
      ) : !heatmap || !heatmap.topics?.length ? (
        <EmptyState icon={<Grid className="w-6 h-6" />} title="No heatmap data yet" description="Once enrolled students complete assessments in this course, topic mastery cells will populate here." />
      ) : (
        <div className="space-y-6">
          {heatmap.insights?.length > 0 && (
            <div className="grid md:grid-cols-2 gap-4">
              {heatmap.insights.map((ins: any, i: number) => (
                <Card key={i} className="p-4 border-amber-200 bg-amber-50/40 flex items-start gap-3">
                  <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-bold text-navy">{ins.title}</p>
                    <p className="text-xs text-slate-600 mt-0.5">{ins.description}</p>
                  </div>
                </Card>
              ))}
            </div>
          )}

          <Card className="p-6 overflow-x-auto">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <h2 className="text-base font-bold text-navy">{heatmap.courseTitle} — Student × Topic Matrix</h2>
              <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold">
                <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-900">≥85% Mastered</span>
                <span className="px-2 py-0.5 rounded bg-teal-100 text-teal-900">70–84% Proficient</span>
                <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-900">50–69% Developing</span>
                <span className="px-2 py-0.5 rounded bg-red-100 text-red-900">&lt;50% Needs Practice</span>
                <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-500">— No Data</span>
              </div>
            </div>

            <table className="w-full text-sm border-separate border-spacing-1.5">
              <thead>
                <tr>
                  <th className="text-left text-xs uppercase text-slate-500 px-3 py-2">Student</th>
                  {heatmap.topics.map((t: string) => (
                    <th key={t} className="text-center text-xs font-bold text-slate-700 px-3 py-2 whitespace-nowrap">{t}</th>
                  ))}
                  <th className="text-center text-xs uppercase text-slate-500 px-3 py-2">Avg</th>
                </tr>
              </thead>
              <tbody>
                {heatmap.rows.map((row: any) => (
                  <tr key={row.studentId}>
                    <td className="px-3 py-2 font-semibold text-navy whitespace-nowrap">{row.studentName}</td>
                    {row.cells.map((cell: any) => (
                      <td
                        key={cell.topic}
                        className={`text-center px-3 py-2.5 rounded-xl border text-xs font-bold ${cellStyle(cell.score)}`}
                        title={cell.score === null ? 'No attempts yet' : `${cell.score}% (${cell.totalAnswered} answered)`}
                      >
                        {cell.score === null ? '—' : `${Math.round(cell.score)}%`}
                      </td>
                    ))}
                    <td className="text-center px-3 py-2 font-extrabold text-indigo-700">
                      {row.averageScore === null ? '—' : `${row.averageScore}%`}
                    </td>
                  </tr>
                ))}
                <tr>
                  <td className="px-3 py-2 text-xs font-bold uppercase text-slate-500">Class Avg</td>
                  {heatmap.columnAverages.map((col: any) => (
                    <td key={col.topic} className="text-center px-3 py-2">
                      <Badge tone={col.average === null ? 'slate' : col.average < 55 ? 'red' : col.average < 75 ? 'amber' : 'teal'}>
                        {col.average === null ? '—' : `${col.average}%`}
                      </Badge>
                    </td>
                  ))}
                  <td />
                </tr>
              </tbody>
            </table>
          </Card>
        </div>
      )}
    </AppShellLayout>
  );
};
