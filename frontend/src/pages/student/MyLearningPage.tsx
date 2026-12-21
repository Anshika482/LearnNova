import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen } from 'lucide-react';
import { AppShellLayout } from '../../layouts/AppShellLayout';
import { Button, EmptyState, PageHeader, Skeleton } from '../../components/ui';
import { CourseCard } from '../../components/CourseCard';
import { api } from '../../api/client';
import { Course } from '../../types';

export const MyLearningPage: React.FC = () => {
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get<Course[]>('/courses/mine')
      .then((r) => setCourses(r.data))
      .catch(() => setCourses([]))
      .finally(() => setLoading(false));
  }, []);

  return (
    <AppShellLayout>
      <PageHeader
        title="My Learning"
        subtitle="Access study materials and assessments across your enrolled courses."
        action={<Link to="/courses"><Button variant="outline" size="sm">Browse Catalog</Button></Link>}
      />
      {loading ? (
        <div className="grid md:grid-cols-3 gap-6"><Skeleton className="h-72 rounded-2xl" /><Skeleton className="h-72 rounded-2xl" /></div>
      ) : courses.length === 0 ? (
        <EmptyState
          icon={<BookOpen className="w-6 h-6" />}
          title="You haven't enrolled in any courses yet"
          description="Explore published courses and enroll to unlock study materials and timed quizzes."
          action={<Link to="/courses"><Button>Explore Courses</Button></Link>}
        />
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {courses.map((c) => (
            <CourseCard key={c.id} course={{ ...c, enrolled: true }} actionHref={`/student/courses/${c.id}`} actionLabel="Open Course" />
          ))}
        </div>
      )}
    </AppShellLayout>
  );
};
