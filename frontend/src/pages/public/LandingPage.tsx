import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Sparkles, FileCheck2, Brain, Target, BarChart3, ShieldCheck,
  ArrowUpRight, CheckCircle2, GraduationCap, Presentation,
} from 'lucide-react';
import { PublicLayout } from '../../layouts/PublicLayout';
import { Button, Card, Badge, Skeleton } from '../../components/ui';
import { CourseCard } from '../../components/CourseCard';
import { api } from '../../api/client';
import { Course } from '../../types';

export const LandingPage: React.FC = () => {
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/courses', { params: { demo: true, size: 3 } })
      .then((r) => {
        if (r.data.content?.length > 0) {
          setCourses(r.data.content);
        } else {
          return api.get('/courses', { params: { size: 3 } }).then((res) => setCourses(res.data.content || []));
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const features = [
    { icon: <Sparkles className="w-5 h-5" />, title: 'AI Quiz Generation', desc: 'Turn PDF, DOC, and DOCX study materials into structured MCQs, True/False, and short-answer drafts with Google Gemini.', tone: 'bg-periwinkle-100 text-indigo-700' },
    { icon: <FileCheck2 className="w-5 h-5" />, title: 'Document-Grounded Questions', desc: 'Every generated question carries verbatim source excerpts and page references verified against your uploaded documents.', tone: 'bg-lavender text-violet-700' },
    { icon: <Brain className="w-5 h-5" />, title: 'Topic Mastery Tracking', desc: 'Transparent mastery levels distinguish Mastered, Proficient, Developing, and Needs Practice topics per student.', tone: 'bg-sage-100 text-teal-700' },
    { icon: <Target className="w-5 h-5" />, title: 'Personalized Practice', desc: 'Adaptive practice sets automatically pull approved questions from weak topics to close knowledge gaps.', tone: 'bg-cyan-50 text-cyan-700' },
    { icon: <BarChart3 className="w-5 h-5" />, title: 'Class Performance Analytics', desc: 'Interactive heatmaps reveal exactly which topics challenge your cohort so you can intervene early.', tone: 'bg-sand-100 text-amber-800' },
    { icon: <ShieldCheck className="w-5 h-5" />, title: 'Instructor Review Workflow', desc: 'Edit, inspect source evidence, regenerate, approve, or reject questions before any assessment goes live.', tone: 'bg-coral-50 text-coral-600' },
  ];

  const steps = [
    { n: '01', title: 'Upload Study Material', desc: 'Instructors upload PDF, DOC, or DOCX notes parsed into searchable sections.' },
    { n: '02', title: 'AI Generates Questions', desc: 'Learnova prompts Gemini with strict grounding rules and verifies excerpts.' },
    { n: '03', title: 'Review & Publish', desc: 'Instructors inspect citations, refine questions, approve, and publish.' },
    { n: '04', title: 'Students Attempt Quizzes', desc: 'Server-timed assessments autosave progress and grade objective items.' },
    { n: '05', title: 'Analyze Performance', desc: 'Learning Gap Analyzer computes topic mastery and builds class heatmaps.' },
    { n: '06', title: 'Targeted Practice', desc: 'Students receive personalized practice recommendations to boost mastery.' },
  ];

  return (
    <PublicLayout>
      {/* Signature Editorial Hero */}
      <section className="gradient-hero border-b border-slate-200/70">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-24 grid lg:grid-cols-12 gap-12 lg:gap-10 items-center">
          {/* Left Editorial Headline */}
          <div className="lg:col-span-6">
            <Badge tone="coral" className="mb-5 px-3 py-1">
              <Sparkles className="w-3.5 h-3.5" /> Grounded AI Assessment &amp; Mastery Platform
            </Badge>
            <h1 className="text-4xl sm:text-5xl lg:text-[58px] font-display font-extrabold tracking-[-0.03em] text-ink leading-[1.06]">
              Learn anytime,
              <br />
              anywhere—on
              <br />
              your schedule.
            </h1>
            <p className="mt-6 text-base sm:text-lg text-slate-600 leading-relaxed max-w-lg">
              Learnova transforms uploaded study materials into source-verified AI quizzes, tracks topic-wise mastery, and guides students with personalized practice.
            </p>
            <div className="mt-9 flex flex-wrap items-center gap-3.5">
              <Link to="/register">
                <Button size="lg">
                  Get Started <ArrowUpRight className="w-4 h-4" />
                </Button>
              </Link>
              <Link to="/login">
                <Button variant="outline" size="lg">
                  Explore Demo Portals
                </Button>
              </Link>
            </div>
            <div className="mt-8 flex flex-wrap gap-5 text-xs font-medium text-slate-600">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-teal-600" /> Verified Source Citations
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-indigo-600" /> Server-Timed Exams
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-coral-500" /> Role-Based Demo Access
              </span>
            </div>
          </div>

          {/* Right Side-by-Side Pastel Editorial Showcase Cards */}
          <div className="lg:col-span-6">
            <div className="grid grid-cols-2 gap-4 sm:gap-5 max-w-xl lg:ml-auto">
              {/* Student Pastel Periwinkle Card */}
              <Link
                to="/login"
                className="editorial-card rounded-3xl bg-periwinkle-100 p-5 sm:p-6 flex flex-col justify-between min-h-[295px] sm:min-h-[330px] transition-transform duration-200 hover:-translate-y-1"
              >
                <div>
                  <span className="inline-flex px-3 py-1 rounded-full bg-white text-ink text-xs font-bold shadow-sm">
                    Student
                  </span>
                </div>
                <div className="my-6 flex items-center justify-center">
                  <svg viewBox="0 0 120 120" className="w-28 h-28 sm:w-32 sm:h-32" aria-hidden="true">
                    <circle cx="60" cy="40" r="19" fill="#1E242B" />
                    <path d="M28 96c2-22 15-34 32-34s30 12 32 34H28z" fill="#D95D39" />
                    <rect x="41" y="64" width="38" height="27" rx="5" fill="#FFFFFF" stroke="#1E242B" strokeWidth="3.5" />
                    <line x1="49" y1="74" x2="71" y2="74" stroke="#3B5BDB" strokeWidth="3" strokeLinecap="round" />
                    <line x1="49" y1="82" x2="64" y2="82" stroke="#939DAE" strokeWidth="3" strokeLinecap="round" />
                  </svg>
                </div>
                <div className="text-center">
                  <p className="text-sm sm:text-base font-display font-bold text-ink">Interactive Study</p>
                  <p className="text-[11px] text-slate-600 mt-0.5">Mastery &amp; Practice Lab</p>
                </div>
              </Link>

              {/* Educator Pastel Sage-Mint Card */}
              <Link
                to="/login"
                className="editorial-card rounded-3xl bg-sage-100 p-5 sm:p-6 flex flex-col justify-between min-h-[295px] sm:min-h-[330px] transition-transform duration-200 hover:-translate-y-1"
              >
                <div>
                  <span className="inline-flex px-3 py-1 rounded-full bg-white text-ink text-xs font-bold shadow-sm">
                    Educator
                  </span>
                </div>
                <div className="my-6 flex items-center justify-center">
                  <svg viewBox="0 0 120 120" className="w-28 h-28 sm:w-32 sm:h-32" aria-hidden="true">
                    {/* Graduation / Educator Cap */}
                    <path d="M60 15L28 29l32 14 32-14-32-14z" fill="#D95D39" stroke="#1E242B" strokeWidth="2" />
                    <path d="M84 32v14" stroke="#1E242B" strokeWidth="2.5" strokeLinecap="round" />
                    <circle cx="60" cy="48" r="17" fill="#1E242B" />
                    <path d="M29 98c3-22 15-34 31-34s28 12 31 34H29z" fill="#4D7A78" />
                    <path d="M49 66l11 11 11-11" fill="none" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </div>
                <div className="text-center">
                  <p className="text-sm sm:text-base font-display font-bold text-ink">AI Assessment Prep</p>
                  <p className="text-[11px] text-slate-600 mt-0.5">Quiz Studio &amp; Heatmaps</p>
                </div>
              </Link>
            </div>

            {/* Subtle overlapping monogram strip (mirrors editorial rhythm without fabricated metrics) */}
            <div className="mt-5 flex items-center justify-end gap-3.5 max-w-xl lg:ml-auto">
              <div className="flex -space-x-2">
                {[
                  { ch: 'S', cls: 'bg-coral-500 text-white' },
                  { ch: 'E', cls: 'bg-teal-600 text-white' },
                  { ch: 'A', cls: 'bg-indigo-600 text-white' },
                  { ch: 'I', cls: 'bg-ink text-white' },
                ].map((b) => (
                  <span
                    key={b.ch}
                    className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold ring-2 ring-ivory ${b.cls}`}
                  >
                    {b.ch}
                  </span>
                ))}
              </div>
              <div className="text-xs leading-tight">
                <p className="font-bold text-ink">3 Interactive Portals</p>
                <p className="text-slate-500">Student · Educator · Admin</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <Badge tone="indigo" className="mb-3">Core Capabilities</Badge>
          <h2 className="text-3xl sm:text-4xl font-display font-extrabold tracking-tight text-ink">
            Built for Academic Rigor and Real Insight
          </h2>
          <p className="mt-3 text-slate-600">
            Every workflow connects source documents, instructor oversight, and measurable student mastery.
          </p>
        </div>
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {features.map((f) => (
            <Card key={f.title} className="p-6 hover:shadow-soft hover:border-slate-300 transition-all">
              <div className={`w-11 h-11 rounded-2xl flex items-center justify-center mb-4 ${f.tone}`}>{f.icon}</div>
              <h3 className="text-base font-display font-bold text-ink">{f.title}</h3>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">{f.desc}</p>
            </Card>
          ))}
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="bg-ivory/90 border-y border-slate-200/80 py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <Badge tone="teal" className="mb-3">How It Works</Badge>
            <h2 className="text-3xl sm:text-4xl font-display font-extrabold tracking-tight text-ink">
              From Document Upload to Topic Mastery
            </h2>
          </div>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
            {steps.map((s) => (
              <div key={s.n} className="p-6 rounded-2xl bg-white border border-slate-200/80 shadow-card">
                <span className="inline-flex px-2.5 py-0.5 rounded-full bg-sand-100 text-coral-600 text-[11px] font-extrabold tracking-wider">
                  STEP {s.n}
                </span>
                <h3 className="text-base font-display font-bold text-ink mt-3">{s.title}</h3>
                <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Role Benefits */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
        <div className="grid lg:grid-cols-2 gap-7">
          <div className="p-8 rounded-3xl bg-periwinkle-50 border border-periwinkle-200">
            <div className="w-12 h-12 rounded-2xl bg-white text-indigo-700 flex items-center justify-center mb-4 shadow-sm border border-periwinkle-200">
              <GraduationCap className="w-6 h-6" />
            </div>
            <h3 className="text-xl font-display font-bold text-ink">For Students</h3>
            <p className="text-sm text-slate-600 mt-1">Go beyond a single score and understand exactly which concepts to study next.</p>
            <ul className="mt-5 space-y-2.5 text-sm text-slate-700">
              {['Browse and enroll in published courses', 'Attempt server-timed assessments with autosave', 'Inspect topic-wise mastery and Learning Gap insights', 'Launch targeted practice sets for weak topics'].map((item) => (
                <li key={item} className="flex items-start gap-2"><CheckCircle2 className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />{item}</li>
              ))}
            </ul>
          </div>
          <div className="p-8 rounded-3xl bg-sage-50 border border-sage-200">
            <div className="w-12 h-12 rounded-2xl bg-white text-teal-700 flex items-center justify-center mb-4 shadow-sm border border-sage-200">
              <Presentation className="w-6 h-6" />
            </div>
            <h3 className="text-xl font-display font-bold text-ink">For Educators</h3>
            <p className="text-sm text-slate-600 mt-1">Generate grounded quiz drafts in seconds while keeping full editorial control.</p>
            <ul className="mt-5 space-y-2.5 text-sm text-slate-700">
              {['Upload PDF, DOC, and DOCX study materials', 'Generate source-verified quiz drafts in AI Studio', 'Review, edit, regenerate, and approve every question', 'Monitor cohort gaps via interactive class heatmaps'].map((item) => (
                <li key={item} className="flex items-start gap-2"><CheckCircle2 className="w-4 h-4 text-teal-600 shrink-0 mt-0.5" />{item}</li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* Featured Courses */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <Badge tone="coral" className="mb-2">Course Catalog</Badge>
            <h2 className="text-3xl font-display font-extrabold tracking-tight text-ink">Featured Courses</h2>
          </div>
          <Link to="/courses" className="text-sm font-semibold text-ink hover:text-indigo-600 transition">
            Browse all courses →
          </Link>
        </div>
        {loading ? (
          <div className="grid md:grid-cols-3 gap-6">
            <Skeleton className="h-80 w-full rounded-2xl" />
            <Skeleton className="h-80 w-full rounded-2xl" />
            <Skeleton className="h-80 w-full rounded-2xl" />
          </div>
        ) : courses.length > 0 ? (
          <div className="grid md:grid-cols-3 gap-6">
            {courses.map((c) => <CourseCard key={c.id} course={c} />)}
          </div>
        ) : (
          <Card className="p-10 text-center text-slate-500">
            <p className="text-sm">Published courses will appear here once created by an approved instructor.</p>
          </Card>
        )}
      </section>
    </PublicLayout>
  );
};
