import React from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, Users, CheckCircle2, ArrowUpRight } from 'lucide-react';
import { Course } from '../types';
import { Badge, Button, Card } from './ui';

export const CourseCard: React.FC<{ course: Course; actionHref?: string; actionLabel?: string }> = ({
  course, actionHref, actionLabel,
}) => {
  const diffTone = course.difficulty === 'ADVANCED' ? 'violet' : course.difficulty === 'INTERMEDIATE' ? 'indigo' : 'teal';
  return (
    <Card className="overflow-hidden flex flex-col hover:shadow-soft hover:border-slate-300 transition-all group">
      <div className="relative h-44 bg-ink overflow-hidden">
        <img
          src={course.thumbnailUrl || '/thumbnails/dbms.svg'}
          alt={course.title}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
        />
        <div className="absolute top-3 left-3 flex items-center gap-1.5">
          <Badge tone={diffTone} className="bg-white/95 backdrop-blur-sm shadow-sm">{course.difficulty}</Badge>
        </div>
        {course.enrolled && (
          <div className="absolute top-3 right-3">
            <Badge tone="emerald" className="bg-white/95 backdrop-blur-sm shadow-sm">
              <CheckCircle2 className="w-3 h-3" /> Enrolled
            </Badge>
          </div>
        )}
      </div>
      <div className="p-5 flex-1 flex flex-col">
        <p className="text-[11px] font-bold text-coral-600 uppercase tracking-wider">{course.category}</p>
        <h3 className="text-base font-display font-bold text-ink mt-1 line-clamp-2">{course.title}</h3>
        <p className="text-sm text-slate-600 mt-1.5 line-clamp-2 flex-1">{course.description}</p>
        <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
          <span className="truncate font-semibold text-slate-700">{course.instructorName}</span>
          <div className="flex items-center gap-3 shrink-0">
            <span className="inline-flex items-center gap-1"><Users className="w-3.5 h-3.5" />{course.enrollmentCount}</span>
            <span className="inline-flex items-center gap-1"><BookOpen className="w-3.5 h-3.5" />{course.materialCount}</span>
          </div>
        </div>
        <Link to={actionHref || `/courses/${course.id}`} className="mt-4 block">
          <Button variant={course.enrolled ? 'teal' : 'primary'} className="w-full" size="sm">
            {actionLabel || (course.enrolled ? 'Continue Learning' : 'View Course')}
            <ArrowUpRight className="w-3.5 h-3.5" />
          </Button>
        </Link>
      </div>
    </Card>
  );
};
