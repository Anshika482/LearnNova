import React, { useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard, BookOpen, Compass, ClipboardCheck, BarChart3, Sparkles,
  FileText, Database, Users, ShieldCheck, Bell, Settings, LogOut, Menu, X,
  ChevronLeft, ChevronRight, Grid, Brain, History, FileQuestion,
} from 'lucide-react';
import { Logo, Badge } from '../components/ui';
import { useAuth } from '../contexts/AuthContext';
import { api, isUsingMockData } from '../api/client';

interface NavItem { label: string; to: string; icon: React.ReactNode; }

export const AppShellLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!user) return;
    api.get('/notifications')
      .then((r) => setUnreadCount(r.data.unreadCount || 0))
      .catch(() => {});
  }, [user, location.pathname]);

  if (!user) return null;

  const studentNav: NavItem[] = [
    { label: 'Dashboard', to: '/student/dashboard', icon: <LayoutDashboard className="w-4 h-4" /> },
    { label: 'My Learning', to: '/student/my-learning', icon: <BookOpen className="w-4 h-4" /> },
    { label: 'Explore Courses', to: '/courses', icon: <Compass className="w-4 h-4" /> },
    { label: 'Assessments', to: '/student/assessments', icon: <ClipboardCheck className="w-4 h-4" /> },
    { label: 'Learning Gaps', to: '/student/learning-gaps', icon: <Brain className="w-4 h-4" /> },
    { label: 'Topic Mastery', to: '/student/mastery', icon: <BarChart3 className="w-4 h-4" /> },
    { label: 'Practice Lab', to: '/student/practice', icon: <Sparkles className="w-4 h-4" /> },
    { label: 'Practice History', to: '/student/practice-history', icon: <History className="w-4 h-4" /> },
  ];

  const instructorNav: NavItem[] = [
    { label: 'Dashboard', to: '/instructor/dashboard', icon: <LayoutDashboard className="w-4 h-4" /> },
    { label: 'Courses', to: '/instructor/courses', icon: <BookOpen className="w-4 h-4" /> },
    { label: 'Documents', to: '/instructor/documents', icon: <FileText className="w-4 h-4" /> },
    { label: 'AI Quiz Studio', to: '/instructor/ai-studio', icon: <Sparkles className="w-4 h-4" /> },
    { label: 'Question Review', to: '/instructor/question-review', icon: <FileQuestion className="w-4 h-4" /> },
    { label: 'Question Bank', to: '/instructor/question-bank', icon: <Database className="w-4 h-4" /> },
    { label: 'Assessments', to: '/instructor/assessments', icon: <ClipboardCheck className="w-4 h-4" /> },
    { label: 'Analytics', to: '/instructor/analytics', icon: <BarChart3 className="w-4 h-4" /> },
    { label: 'Class Heatmap', to: '/instructor/heatmap', icon: <Grid className="w-4 h-4" /> },
  ];

  const adminNav: NavItem[] = [
    { label: 'Dashboard', to: '/admin/dashboard', icon: <LayoutDashboard className="w-4 h-4" /> },
    { label: 'Approvals', to: '/admin/instructor-requests', icon: <ShieldCheck className="w-4 h-4" /> },
    { label: 'Users', to: '/admin/users', icon: <Users className="w-4 h-4" /> },
    { label: 'Audit Logs', to: '/admin/audit-logs', icon: <FileText className="w-4 h-4" /> },
    { label: 'Settings', to: '/admin/settings', icon: <Settings className="w-4 h-4" /> },
  ];

  const navItems = user.role === 'ADMIN' ? adminNav : user.role === 'INSTRUCTOR' ? instructorNav : studentNav;
  const roleTone = user.role === 'ADMIN' ? 'coral' : user.role === 'INSTRUCTOR' ? 'teal' : 'indigo';
  const mockActive = isUsingMockData();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const SidebarContent = () => (
    <div className="flex flex-col h-full">
      <div className="h-16 px-4 flex items-center justify-between border-b border-slate-200/80">
        {!collapsed && <Link to="/"><Logo size="sm" /></Link>}
        <button
          type="button"
          onClick={() => setCollapsed((c) => !c)}
          aria-label="Toggle sidebar"
          className="hidden lg:inline-flex p-1.5 rounded-lg text-slate-400 hover:text-ink hover:bg-slate-100"
        >
          {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
        </button>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          aria-label="Close navigation"
          className="lg:hidden p-1.5 rounded-lg text-slate-500"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            title={collapsed ? item.label : undefined}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3.5 py-2.5 rounded-full text-sm font-medium transition-all ${
                isActive
                  ? 'bg-ink text-white font-semibold shadow-sm'
                  : 'text-slate-600 hover:bg-sand-100 hover:text-ink'
              }`
            }
          >
            <span className="shrink-0">{item.icon}</span>
            {!collapsed && <span className="truncate">{item.label}</span>}
          </NavLink>
        ))}

        <div className="pt-4 mt-4 border-t border-slate-200/70 space-y-1">
          <NavLink
            to="/notifications"
            className={({ isActive }) =>
              `flex items-center gap-3 px-3.5 py-2.5 rounded-full text-sm font-medium transition-all ${
                isActive ? 'bg-ink text-white font-semibold shadow-sm' : 'text-slate-600 hover:bg-sand-100 hover:text-ink'
              }`
            }
          >
            <Bell className="w-4 h-4 shrink-0" />
            {!collapsed && (
              <span className="flex-1 flex items-center justify-between">
                Notifications
                {unreadCount > 0 && (
                  <span className="bg-coral-500 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full">
                    {unreadCount}
                  </span>
                )}
              </span>
            )}
          </NavLink>
          <NavLink
            to="/settings"
            className={({ isActive }) =>
              `flex items-center gap-3 px-3.5 py-2.5 rounded-full text-sm font-medium transition-all ${
                isActive ? 'bg-ink text-white font-semibold shadow-sm' : 'text-slate-600 hover:bg-sand-100 hover:text-ink'
              }`
            }
          >
            <Settings className="w-4 h-4 shrink-0" />
            {!collapsed && <span>Profile Settings</span>}
          </NavLink>
        </div>
      </div>

      <div className="p-3 border-t border-slate-200/80">
        {!collapsed && (
          <div className="px-3 py-2.5 mb-2 rounded-2xl bg-ivory border border-slate-200/80">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-ink truncate">{user.fullName}</span>
              <Badge tone={roleTone}>{user.role}</Badge>
            </div>
            <p className="text-[11px] text-slate-500 truncate mt-0.5">{user.email}</p>
          </div>
        )}
        <button
          type="button"
          onClick={handleLogout}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-full text-sm font-medium text-red-600 hover:bg-red-50 transition-colors"
        >
          <LogOut className="w-4 h-4" />
          {!collapsed && <span>Log Out</span>}
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex workspace-canvas">
      <aside className={`hidden lg:flex flex-col shrink-0 bg-white/95 backdrop-blur-sm border-r border-slate-200/80 sticky top-0 h-screen transition-all duration-200 ${collapsed ? 'w-[74px]' : 'w-64'}`}>
        <SidebarContent />
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-ink/40" onClick={() => setMobileOpen(false)} />
          <aside className="relative w-64 max-w-[85vw] bg-white h-full shadow-2xl z-10">
            <SidebarContent />
          </aside>
        </div>
      )}

      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 bg-ivory/85 backdrop-blur-md border-b border-slate-200/80 px-4 sm:px-6 flex items-center justify-between gap-4 sticky top-0 z-30">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open menu"
              className="lg:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-xs text-slate-500 truncate">
              <span className="font-bold text-ink">Learnova Portal</span>
              {user.demo && <Badge tone="violet">Demo Mode</Badge>}
              {mockActive && <Badge tone="amber">Local Preview Data</Badge>}
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Link to="/notifications" className="relative p-2 rounded-full text-slate-600 hover:bg-sand-100" aria-label="Notifications">
              <Bell className="w-5 h-5" />
              {unreadCount > 0 && (
                <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-coral-500" />
              )}
            </Link>
            <Link to="/settings" className="hidden sm:flex items-center gap-2.5 pl-3 border-l border-slate-200">
              <div className="w-8 h-8 rounded-full bg-ink text-white flex items-center justify-center text-xs font-bold">
                {user.fullName.split(' ').map((n) => n[0]).slice(0, 2).join('').toUpperCase()}
              </div>
              <div className="text-left leading-tight">
                <p className="text-xs font-bold text-ink">{user.fullName}</p>
                <p className="text-[11px] text-slate-500 capitalize">{user.role.toLowerCase()}</p>
              </div>
            </Link>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
};
