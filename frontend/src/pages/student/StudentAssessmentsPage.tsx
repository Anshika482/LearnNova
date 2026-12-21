import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ClipboardCheck, Clock, Award, Play } from 'lucide-react';
import { AppShellLayout } from '../../layouts/AppShellLayout';
import { Badge, Button, Card, EmptyState, PageHeader, Skeleton } from '../../components/ui';
import { api } from '../../api/client';
import { Assessment } from '../../types';

export const StudentAssessmentsPage: React.FC = () => {
  const [list, setList] = useState<Assessment[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get<Assessment[]>('/assessments/mine')
      .then((r) => setList(r.data))
      .catch(() => setList([]))
      .finally(() => setLoading(false));
  }, []);

  return (
    <AppShellLayout>
      <PageHeader title="Assessments" subtitle="Available timed assessments across your enrolled courses." />
      {loading ? (
        <div className="grid md:grid-cols-2 gap-4"><Skeleton className="h-44 rounded-2xl" /><Skeleton className="h-44 rounded-2xl" /></div>
      ) : list.length === 0 ? (
        <EmptyState icon={<ClipboardCheck className="w-6 h-6" />} title="No assessments yet" description="Enroll in a course to access published assessments." />
      ) : (
        <div className="grid md:grid-cols-2 gap-5">
          {list.map((a) => (
            <Card key={a.id} className="p-6 flex flex-col">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-xs font-semibold text-indigo-600 uppercase tracking-wide">{a.courseTitle}</p>
                  <h3 className="text-lg font-bold text-navy mt-1">{a.title}</h3>
                </div>
                {a.activeAttemptId ? (
                  <Badge tone="amber">In Progress</Badge>
                ) : a.latestAttemptId ? (
                  <Badge tone="teal">{a.latestPercentage}%</Badge>
                ) : (
                  <Badge tone="indigo">Open</Badge>
                )}
              </div>
              <p className="text-sm text-slate-500 mt-2 line-clamp-2 flex-1">{a.description}</p>
              <div className="mt-4 flex flex-wrap gap-4 text-xs text-slate-600">
                <span className="inline-flex items-center gap-1"><Clock className="w-3.5 h-3.5" />{a.durationMinutes} min</span>
                <span className="inline-flex items-center gap-1"><ClipboardCheck className="w-3.5 h-3.5" />{a.questionCount} questions</span>
                <span className="inline-flex items-center gap-1"><Award className="w-3.5 h-3.5" />{a.attemptsUsed}/{a.maxAttempts} attempts</span>
              </div>
              <div className="mt-5 flex flex-wrap gap-2">
                <Link to={`/student/assessments/${a.id}`}>
                  <Button size="sm"><Play className="w-3.5 h-3.5" /> {a.activeAttemptId ? 'Resume Attempt' : 'Open Instructions'}</Button>
                </Link>
                {a.latestAttemptId && (
                  <Link to={`/student/results/${a.latestAttemptId}`}>
                    <Button variant="outline" size="sm">View Result</Button>
                  </Link>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}
    </AppShellLayout>
  );
};
