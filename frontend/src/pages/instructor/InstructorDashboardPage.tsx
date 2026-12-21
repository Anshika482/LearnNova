import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BookOpen, Users, FileText, ClipboardCheck, Award, Sparkles, Upload, Plus, BarChart3,
} from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { AppShellLayout } from '../../layouts/AppShellLayout';
import { Badge, Button, Card, EmptyState, PageHeader, Skeleton, StatCard } from '../../components/ui';
import { api } from '../../api/client';

export const InstructorDashboardPage: React.FC = () => {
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
      <PageHeader
        title="Instructor Dashboard"
        subtitle="Manage courses, upload study materials, generate verified AI quizzes, and analyze performance."
        action={
          <div className="flex flex-wrap gap-2">
            <Link to="/instructor/courses"><Button variant="outline" size="sm"><Plus className="w-4 h-4" /> New Course</Button></Link>
            <Link to="/instructor/documents"><Button variant="secondary" size="sm"><Upload className="w-4 h-4" /> Upload Material</Button></Link>
            <Link to="/instructor/ai-studio"><Button size="sm"><Sparkles className="w-4 h-4" /> AI Quiz Studio</Button></Link>
          </div>
        }
      />

      {loading ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-6 gap-4"><Skeleton className="h-28 rounded-2xl" /><Skeleton className="h-28 rounded-2xl" /><Skeleton className="h-28 rounded-2xl" /><Skeleton className="h-28 rounded-2xl" /><Skeleton className="h-28 rounded-2xl" /><Skeleton className="h-28 rounded-2xl" /></div>
      ) : !data ? (
        <Card className="p-8 text-center text-slate-500">Unable to load instructor metrics.</Card>
      ) : (
        <div className="space-y-6">
          <div className="grid sm:grid-cols-2 lg:grid-cols-6 gap-4">
            <StatCard label="Courses" value={data.totalCourses} icon={<BookOpen className="w-5 h-5" />} accent="indigo" />
            <StatCard label="Published" value={data.publishedCourses} icon={<BookOpen className="w-5 h-5" />} accent="teal" />
            <StatCard label="Students" value={data.enrolledStudents} icon={<Users className="w-5 h-5" />} accent="violet" />
            <StatCard label="Materials" value={data.uploadedMaterials} icon={<FileText className="w-5 h-5" />} accent="cyan" />
            <StatCard label="Assessments" value={data.publishedAssessments} icon={<ClipboardCheck className="w-5 h-5" />} accent="amber" />
            <StatCard label="Avg Score" value={`${data.averagePerformance}%`} icon={<Award className="w-5 h-5" />} accent="teal" />
          </div>

          <div className="grid lg:grid-cols-3 gap-6">
            <Card className="lg:col-span-2 p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-base font-bold text-navy">Score Distribution</h2>
                <Link to="/instructor/analytics" className="text-xs font-semibold text-indigo-600 hover:underline">Full Analytics →</Link>
              </div>
              {data.totalSubmissions > 0 ? (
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
              ) : (
                <EmptyState icon={<BarChart3 className="w-5 h-5" />} title="No submissions yet" description="Publish an assessment to start tracking student score distributions." />
              )}
            </Card>

            <Card className="p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-base font-bold text-navy">Weakest Class Topics</h2>
                <Link to="/instructor/heatmap" className="text-xs font-semibold text-indigo-600 hover:underline">Heatmap →</Link>
              </div>
              {data.weakestTopics?.length > 0 ? (
                <div className="space-y-3">
                  {data.weakestTopics.map((t: any) => (
                    <div key={t.topic} className="p-3 rounded-xl bg-surface border border-slate-200/70 flex items-center justify-between gap-2">
                      <div>
                        <p className="text-sm font-semibold text-navy">{t.topic}</p>
                        <p className="text-xs text-slate-500">{t.studentCount} student(s) assessed</p>
                      </div>
                      <Badge tone={t.averageScore < 55 ? 'red' : t.averageScore < 75 ? 'amber' : 'teal'}>
                        {t.averageScore}%
                      </Badge>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-slate-500 py-8 text-center">No topic data available yet.</p>
              )}
            </Card>
          </div>

          <Card className="p-6 overflow-x-auto">
            <h2 className="text-base font-bold text-navy mb-4">Course Overview</h2>
            {data.courseComparison?.length > 0 ? (
              <table className="w-full text-sm">
                <thead className="text-left text-xs uppercase text-slate-500 border-b border-slate-200">
                  <tr>
                    <th className="py-2.5 pr-4">Course</th>
                    <th className="py-2.5 px-3">Status</th>
                    <th className="py-2.5 px-3">Students</th>
                    <th className="py-2.5 px-3">Materials</th>
                    <th className="py-2.5 px-3">Attempts</th>
                    <th className="py-2.5 pl-3">Avg Score</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.courseComparison.map((c: any) => (
                    <tr key={c.courseId}>
                      <td className="py-3 pr-4 font-semibold text-navy">{c.title}</td>
                      <td className="py-3 px-3"><Badge tone={c.status === 'PUBLISHED' ? 'emerald' : 'slate'}>{c.status}</Badge></td>
                      <td className="py-3 px-3 text-slate-600">{c.students}</td>
                      <td className="py-3 px-3 text-slate-600">{c.materials}</td>
                      <td className="py-3 px-3 text-slate-600">{c.attempts}</td>
                      <td className="py-3 pl-3 font-bold text-indigo-600">{c.averageScore}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <p className="text-sm text-slate-500">Create your first course to get started.</p>
            )}
          </Card>
        </div>
      )}
    </AppShellLayout>
  );
};
