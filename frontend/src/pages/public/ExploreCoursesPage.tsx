import React, { useEffect, useState } from 'react';
import { Search, Compass } from 'lucide-react';
import { PublicLayout } from '../../layouts/PublicLayout';
import { AppShellLayout } from '../../layouts/AppShellLayout';
import { CourseCard } from '../../components/CourseCard';
import { EmptyState, Input, PageHeader, Select, Skeleton } from '../../components/ui';
import { api } from '../../api/client';
import { Course } from '../../types';
import { useAuth } from '../../contexts/AuthContext';

export const ExploreCoursesPage: React.FC = () => {
  const { user } = useAuth();
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState('');
  const [category, setCategory] = useState('');
  const [difficulty, setDifficulty] = useState('');

  useEffect(() => {
    setLoading(true);
    const params: Record<string, string | boolean> = {};
    if (!user) params.demo = true;
    if (q.trim()) params.q = q.trim();
    if (category) params.category = category;
    if (difficulty) params.difficulty = difficulty;

    api.get('/courses', { params })
      .then((r) => setCourses(r.data.content || []))
      .catch(() => setCourses([]))
      .finally(() => setLoading(false));
  }, [user, q, category, difficulty]);

  const inner = (
    <div className={user ? '' : 'max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10'}>
      <PageHeader
        title="Explore Courses"
        subtitle="Discover published courses with grounded assessments and topic mastery insights."
      />
      <div className="grid sm:grid-cols-3 gap-3 mb-8">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
          <Input placeholder="Search courses..." value={q} onChange={(e) => setQ(e.target.value)} className="pl-10" />
        </div>
        <Select value={category} onChange={(e) => setCategory(e.target.value)} aria-label="Filter by category">
          <option value="">All Categories</option>
          <option value="Computer Science">Computer Science</option>
          <option value="Programming">Programming</option>
          <option value="Systems & Networking">Systems & Networking</option>
          <option value="Cloud & DevOps">Cloud & DevOps</option>
        </Select>
        <Select value={difficulty} onChange={(e) => setDifficulty(e.target.value)} aria-label="Filter by difficulty">
          <option value="">All Difficulties</option>
          <option value="BEGINNER">Beginner</option>
          <option value="INTERMEDIATE">Intermediate</option>
          <option value="ADVANCED">Advanced</option>
        </Select>
      </div>

      {loading ? (
        <div className="grid md:grid-cols-3 gap-6">
          <Skeleton className="h-80 rounded-2xl" />
          <Skeleton className="h-80 rounded-2xl" />
          <Skeleton className="h-80 rounded-2xl" />
        </div>
      ) : courses.length === 0 ? (
        <EmptyState
          icon={<Compass className="w-6 h-6" />}
          title="No matching courses found"
          description="Try clearing your search filters or check back after instructors publish new courses."
        />
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {courses.map((c) => (
            <CourseCard
              key={c.id}
              course={c}
              actionHref={user?.role === 'STUDENT' && c.enrolled ? `/student/courses/${c.id}` : `/courses/${c.id}`}
            />
          ))}
        </div>
      )}
    </div>
  );

  return user ? <AppShellLayout>{inner}</AppShellLayout> : <PublicLayout>{inner}</PublicLayout>;
};
