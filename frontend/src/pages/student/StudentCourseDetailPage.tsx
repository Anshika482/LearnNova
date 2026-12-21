import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { FileText, ClipboardCheck, ArrowLeft, Download, Play } from 'lucide-react';
import { AppShellLayout } from '../../layouts/AppShellLayout';
import { Badge, Button, Card, EmptyState, PageHeader, Skeleton } from '../../components/ui';
import { api, getApiErrorMessage } from '../../api/client';
import { useToast } from '../../contexts/ToastContext';
import { Assessment, Course, StudyMaterial } from '../../types';

export const StudentCourseDetailPage: React.FC = () => {
  const { id } = useParams();
  const toast = useToast();
  const [course, setCourse] = useState<Course | null>(null);
  const [materials, setMaterials] = useState<StudyMaterial[]>([]);
  const [assessments, setAssessments] = useState<Assessment[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      api.get<Course>(`/courses/${id}`),
      api.get<StudyMaterial[]>(`/courses/${id}/materials`).catch(() => ({ data: [] })),
      api.get<Assessment[]>(`/assessments/course/${id}`).catch(() => ({ data: [] })),
    ])
      .then(([c, m, a]) => {
        setCourse(c.data);
        setMaterials(m.data);
        setAssessments(a.data);
      })
      .catch((e) => toast.error(getApiErrorMessage(e)))
      .finally(() => setLoading(false));
  }, [id]);

  const downloadMaterial = async (m: StudyMaterial) => {
    try {
      const res = await api.get(`/materials/${m.id}/download`, { responseType: 'blob' });
      const url = URL.createObjectURL(res.data);
      const a = document.createElement('a');
      a.href = url;
      a.download = m.originalFilename;
      a.click();
      URL.revokeObjectURL(url);
    } catch (e) {
      toast.error(getApiErrorMessage(e, 'File not stored on disk for this demo record.'));
    }
  };

  return (
    <AppShellLayout>
      <Link to="/student/my-learning" className="inline-flex items-center gap-1.5 text-sm text-slate-600 hover:text-indigo-600 mb-4">
        <ArrowLeft className="w-4 h-4" /> Back to My Learning
      </Link>
      {loading ? (
        <Skeleton className="h-64 rounded-2xl" />
      ) : course ? (
        <>
          <PageHeader title={course.title} subtitle={`Instructor: ${course.instructorName} · ${course.category}`} />
          <div className="grid lg:grid-cols-2 gap-6">
            <Card className="p-6">
              <h2 className="text-base font-bold text-navy mb-4 inline-flex items-center gap-2">
                <FileText className="w-4 h-4 text-indigo-600" /> Study Materials
              </h2>
              {materials.length === 0 ? (
                <EmptyState icon={<FileText className="w-5 h-5" />} title="No materials yet" description="Your instructor hasn't uploaded study documents yet." />
              ) : (
                <div className="space-y-3">
                  {materials.map((m) => (
                    <div key={m.id} className="p-3.5 rounded-xl bg-surface border border-slate-200/70 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-navy truncate">{m.originalFilename}</p>
                        <p className="text-xs text-slate-500">{m.fileType} · {m.pageCount} pages · {Math.round(m.fileSize / 1024)} KB</p>
                      </div>
                      <Button variant="outline" size="sm" onClick={() => downloadMaterial(m)}>
                        <Download className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </Card>

            <Card className="p-6">
              <h2 className="text-base font-bold text-navy mb-4 inline-flex items-center gap-2">
                <ClipboardCheck className="w-4 h-4 text-teal-600" /> Published Assessments
              </h2>
              {assessments.length === 0 ? (
                <EmptyState icon={<ClipboardCheck className="w-5 h-5" />} title="No assessments available" description="Check back once your instructor publishes an assessment." />
              ) : (
                <div className="space-y-3">
                  {assessments.map((a) => (
                    <div key={a.id} className="p-4 rounded-xl bg-surface border border-slate-200/70">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-sm font-bold text-navy">{a.title}</p>
                          <p className="text-xs text-slate-500 mt-0.5">{a.questionCount} questions · {a.durationMinutes} min · {a.totalMarks} marks</p>
                        </div>
                        {a.latestPercentage !== null && a.latestPercentage !== undefined && (
                          <Badge tone="teal">Best: {a.latestPercentage}%</Badge>
                        )}
                      </div>
                      <div className="mt-3 flex flex-wrap gap-2">
                        <Link to={`/student/assessments/${a.id}`}>
                          <Button size="sm"><Play className="w-3.5 h-3.5" /> {a.activeAttemptId ? 'Resume' : 'View / Start'}</Button>
                        </Link>
                        {a.latestAttemptId && (
                          <Link to={`/student/results/${a.latestAttemptId}`}>
                            <Button variant="outline" size="sm">View Last Result</Button>
                          </Link>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </div>
        </>
      ) : null}
    </AppShellLayout>
  );
};
