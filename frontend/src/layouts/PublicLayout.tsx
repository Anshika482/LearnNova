import React from 'react';
import { Link, NavLink } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import { Logo, Button } from '../components/ui';
import { useAuth, getHomePathForUser } from '../contexts/AuthContext';

export const PublicLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  return (
    <div className="min-h-screen flex flex-col">
      <header className="sticky top-0 z-40 bg-ivory/80 backdrop-blur-md border-b border-slate-200/70">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between gap-4">
          <Link to="/" className="shrink-0">
            <Logo />
          </Link>

          {/* Signature centered warm pill navigation bar */}
          <nav className="hidden md:flex items-center gap-1 p-1.5 rounded-full bg-sand-100/90 border border-sand-200/90 shadow-pill text-sm font-medium text-slate-700">
            <NavLink
              to="/"
              end
              className={({ isActive }) =>
                `px-4 py-1.5 rounded-full transition-all ${
                  isActive ? 'bg-white text-ink font-semibold shadow-sm' : 'hover:text-ink hover:bg-white/60'
                }`
              }
            >
              Home
            </NavLink>
            <a href="/#features" className="px-4 py-1.5 rounded-full hover:text-ink hover:bg-white/60 transition-all">
              Features
            </a>
            <a href="/#how-it-works" className="px-4 py-1.5 rounded-full hover:text-ink hover:bg-white/60 transition-all">
              How it Works
            </a>
            <NavLink
              to="/courses"
              className={({ isActive }) =>
                `px-4 py-1.5 rounded-full transition-all ${
                  isActive ? 'bg-white text-ink font-semibold shadow-sm' : 'hover:text-ink hover:bg-white/60'
                }`
              }
            >
              Courses
            </NavLink>
            <Link to="/login" className="px-4 py-1.5 rounded-full hover:text-ink hover:bg-white/60 transition-all">
              Portals
            </Link>
          </nav>

          <div className="flex items-center gap-2.5">
            {user ? (
              <Link to={getHomePathForUser(user)}>
                <Button size="sm">
                  Open Portal <ArrowUpRight className="w-3.5 h-3.5" />
                </Button>
              </Link>
            ) : (
              <>
                <Link to="/login" className="hidden sm:inline-flex">
                  <Button variant="ghost" size="sm">Log In</Button>
                </Link>
                <Link to="/register">
                  <Button size="md">
                    Get Started <ArrowUpRight className="w-4 h-4" />
                  </Button>
                </Link>
              </>
            )}
          </div>
        </div>
      </header>
      <main className="flex-1">{children}</main>
      <footer className="bg-ink text-slate-300 mt-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 grid grid-cols-1 md:grid-cols-4 gap-8">
          <div className="md:col-span-2">
            <Logo light />
            <p className="mt-3 text-sm text-slate-400 max-w-md leading-relaxed">
              Learnova transforms uploaded study materials into source-grounded AI quizzes, mastery analytics, and personalized practice pathways.
            </p>
          </div>
          <div>
            <h4 className="text-sm font-semibold text-white mb-3">Platform</h4>
            <ul className="space-y-2 text-sm text-slate-400">
              <li><Link to="/courses" className="hover:text-white transition">Explore Courses</Link></li>
              <li><a href="/#features" className="hover:text-white transition">Features</a></li>
              <li><a href="/#how-it-works" className="hover:text-white transition">How it Works</a></li>
            </ul>
          </div>
          <div>
            <h4 className="text-sm font-semibold text-white mb-3">Portals</h4>
            <ul className="space-y-2 text-sm text-slate-400">
              <li><Link to="/login" className="hover:text-white transition">Demo Login & Portals</Link></li>
              <li><Link to="/register" className="hover:text-white transition">Create Account</Link></li>
              <li><Link to="/forgot-password" className="hover:text-white transition">Reset Password</Link></li>
            </ul>
          </div>
        </div>
        <div className="border-t border-slate-800 py-5 px-4 text-center text-xs text-slate-500">
          © {new Date().getFullYear()} Learnova Learning Management System. Built with Spring Boot, React & Google Gemini.
        </div>
      </footer>
    </div>
  );
};
