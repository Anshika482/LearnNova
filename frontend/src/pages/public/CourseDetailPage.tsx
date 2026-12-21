import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { BookOpen, Users, CheckCircle2, ClipboardCheck, ArrowLeft } from 'lucide-react';
import { PublicLayout } from '../../layouts/PublicLayout';
import { AppShellLayout } from '../../layouts/AppShellLayout';
import { Badge, Button, Card, Skeleton } from '../../components/ui';
import { api, getApiErrorMessage } from '../../api/client';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import { Course } from '../../types';

export const CourseDetailPage: React.FC = () => {
  const { id } = useParams();
  const { user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [course, setCourse] = useState<Course | null>(null);
  const [loading, setLoading] = useState(true);
  const [enrolling, setEnrolling] = useState(false);

  useEffect(() => {
    api.get<Course>(`/courses/${id}`)
      .then((r) => setCourse(r.data))
      .catch((e) => toast.error(getApiErrorMessage(e, 'Course not found')))
      .finally(() => setLoading(false));
  }, [id]);

  const handleEnroll = async () => {
    if (!user) {
      navigate('/login');
      return;
    }
    setEnrolling(true);
    try {
      await api.post(`/courses/${id}/enroll`);
      toast.success('Successfully enrolled in the course!');
      navigate(`/student/courses/${id}`);
    } catch (e) {
      toast.error(getApiErrorMessage(e));
    } finally {
      setEnrolling(false);
    }
  };

  const inner = loading ? (
    <div className="max-w-5xl mx-auto p-6 space-y-4">
      <Skeleton className="h-64 rounded-2xl" />
      <Skeleton className="h-40 rounded-2xl" />
    </div>
  ) : !course ? (
    <div className="max-w-4xl mx-auto p-10 text-center text-slate-500">Course not found.</div>
  ) : (
    <div className={user ? 'max-w-5xl mx-auto' : 'max-w-5xl mx-auto px-4 sm:px-6 py-10'}>
      <Link to="/courses" className="inline-flex items-center gap-1.5 text-sm text-slate-600 hover:text-indigo-600 mb-5">
        <ArrowLeft className="w-4 h-4" /> Back to Explore Courses
      </Link>
      <Card className="overflow-hidden">
        <div className="relative h-60 bg-navy">
          <img src={course.thumbnailUrl || '/thumbnails/dbms.svg'} alt={course.title} className="w-full h-full object-cover opacity-85" />
          <div className="absolute inset-0 bg-gradient-to-t from-navy/85 via-navy/25 to-transparent" />
          <div className="absolute bottom-6 left-6 right-6 text-white">
            <div className="flex flex-wrap items-center gap-2 mb-2">
              <Badge tone="cyan" className="bg-white/90">{course.category}</Badge>
              <Badge tone="indigo" className="bg-white/90">{course.difficulty}</Badge>
            </div>
            <h1 className="text-3xl font-extrabold tracking-tight">{course.title}</h1>
            <p className="text-sm text-slate-200 mt-1">Instructor: {course.instructorName}</p>
          </div>
        </div>
        <div className="p-6 sm:p-8 grid lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-6">
            <div>
              <h2 className="text-lg font-bold text-navy mb-2">About this Course</h2>
              <p className="text-sm text-slate-600 leading-relaxed whitespace-pre-line">{course.description}</p>
            </div>
            {course.learningObjectives && (
              <div>
                <h2 className="text-lg font-bold text-navy mb-2">Learning Objectives</h2>
                <ul className="space-y-2 text-sm text-slate-700">
                  {course.learningObjectives.split('\n').filter(Boolean).map((line, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-teal-600 shrink-0 mt-0.5" />
                      {line}
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {course.topics?.length > 0 && (
              <div>
                <h2 className="text-lg font-bold text-navy mb-2">Covered Topics</h2>
                <div className="flex flex-wrap gap-2">
                  {course.topics.map((t) => <Badge key={t.id} tone="slate">{t.name}</Badge>)}
                </div>
              </div>
            )}
          </div>
          <div className="space-y-4">
            <Card className="p-5 bg-surface">
              <div className="space-y-3 text-sm text-slate-700">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-2 text-slate-500"><Users className="w-4 h-4" /> Enrolled</span>
                  <span className="font-semibold">{course.enrollmentCount}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-2 text-slate-500"><BookOpen className="w-4 h-4" /> Study Materials</span>
                  <span className="font-semibold">{course.materialCount}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-2 text-slate-500"><ClipboardCheck className="w-4 h-4" /> Assessments</span>
                  <span className="font-semibold">{course.assessmentCount}</span>
                </div>
              </div>
              <div className="mt-5">
                {user?.role === 'STUDENT' && course.enrolled ? (
                  <Link to={`/student/courses/${course.id}`} className="block">
                    <Button variant="teal" className="w-full">Continue Learning</Button>
                  </Link>
                ) : user?.role === 'INSTRUCTOR' && user.id === course.instructorId ? (
                  <Link to="/instructor/courses" className="block">
                    <Button variant="secondary" className="w-full">Manage Course</Button>
                  </Link>
                ) : (
                  <Button onClick={handleEnroll} loading={enrolling} className="w-full">
                    {user ? 'Enroll Now' : 'Sign In to Enroll'}
                  </Button>
                )}
              </div>
            </Card>
          </div>
        </div>
      </Card>
    </div>
  );

  return user ? <AppShellLayout>{inner}</AppShellLayout> : <PublicLayout>{inner}</PublicLayout>;
};
