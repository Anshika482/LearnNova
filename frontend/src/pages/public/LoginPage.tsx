import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Eye, EyeOff, GraduationCap, Presentation, ShieldCheck, Sparkles, Info, ArrowUpRight } from 'lucide-react';
import { PublicLayout } from '../../layouts/PublicLayout';
import { Button, Card, Input } from '../../components/ui';
import { useAuth, getHomePathForUser } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import { api, getApiErrorMessage } from '../../api/client';
import { DemoAccountCard, DemoConfig } from '../../types';

const loginSchema = z.object({
  email: z.string().email('Please enter a valid email address.'),
  password: z.string().min(1, 'Password is required.'),
});
type LoginForm = z.infer<typeof loginSchema>;

export const LoginPage: React.FC = () => {
  const { login } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  const [showPass, setShowPass] = useState(false);
  const [demoConfig, setDemoConfig] = useState<DemoConfig | null>(null);
  const [loadedDemoRole, setLoadedDemoRole] = useState<string | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);

  const { register, handleSubmit, setValue, formState: { errors, isSubmitting } } = useForm<LoginForm>({
    resolver: zodResolver(loginSchema),
  });

  useEffect(() => {
    api.get<DemoConfig>('/demo/config')
      .then((r) => setDemoConfig(r.data))
      .catch(() => setDemoConfig({ enabled: false, accounts: [] }));
  }, []);

  const onSubmit = async (values: LoginForm) => {
    setServerError(null);
    try {
      const user = await login(values.email, values.password);
      toast.success(`Welcome back, ${user.fullName}!`);
      navigate(getHomePathForUser(user), { replace: true });
    } catch (e) {
      setServerError(getApiErrorMessage(e, 'Invalid email or password.'));
    }
  };

  const applyDemo = (acct: DemoAccountCard) => {
    setValue('email', acct.email, { shouldValidate: true });
    setValue('password', acct.password, { shouldValidate: true });
    setServerError(null);
    const label = acct.role === 'STUDENT' ? 'Student' : acct.role === 'INSTRUCTOR' ? 'Instructor' : 'Admin';
    setLoadedDemoRole(label);
    toast.info(`${label} demo credentials loaded. Click Login to continue.`);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const roleStyle = (role: string) => {
    if (role === 'STUDENT') {
      return {
        icon: <GraduationCap className="w-6 h-6 text-indigo-700" />,
        surface: 'bg-periwinkle-100',
        pill: 'bg-white text-indigo-700',
        btn: 'primary' as const,
        btnLabel: 'Use Student Demo',
      };
    }
    if (role === 'INSTRUCTOR') {
      return {
        icon: <Presentation className="w-6 h-6 text-teal-700" />,
        surface: 'bg-sage-100',
        pill: 'bg-white text-teal-700',
        btn: 'teal' as const,
        btnLabel: 'Use Instructor Demo',
      };
    }
    return {
      icon: <ShieldCheck className="w-6 h-6 text-coral-600" />,
      surface: 'bg-sand-100',
      pill: 'bg-white text-coral-600',
      btn: 'outline' as const,
      btnLabel: 'Use Admin Demo',
    };
  };

  return (
    <PublicLayout>
      <div className="gradient-hero min-h-[calc(100vh-80px)]">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-12 lg:py-16">
          <div className="max-w-md mx-auto">
            <div className="text-center mb-7">
              <h1 className="text-3xl font-display font-extrabold tracking-tight text-ink">Welcome Back</h1>
              <p className="text-sm text-slate-600 mt-1.5">Sign in to your Learnova portal</p>
            </div>

            <Card className="p-7 sm:p-8 shadow-soft border-slate-200">
              {loadedDemoRole && (
                <div className="mb-4 flex items-start gap-2.5 p-3 rounded-xl bg-periwinkle-100 border border-periwinkle-200 text-xs font-medium text-ink">
                  <Info className="w-4 h-4 shrink-0 mt-0.5 text-indigo-700" />
                  <span>{loadedDemoRole} demo credentials loaded. Click Login to continue.</span>
                </div>
              )}
              {serverError && (
                <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-medium text-red-700" role="alert">
                  {serverError}
                </div>
              )}
              <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
                <Input
                  label="Email Address"
                  type="email"
                  placeholder="you@institution.edu"
                  autoComplete="email"
                  error={errors.email?.message}
                  {...register('email')}
                />
                <div className="relative">
                  <Input
                    label="Password"
                    type={showPass ? 'text' : 'password'}
                    placeholder="Enter your password"
                    autoComplete="current-password"
                    error={errors.password?.message}
                    {...register('password')}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPass((s) => !s)}
                    aria-label={showPass ? 'Hide password' : 'Show password'}
                    className="absolute right-3 top-[34px] text-slate-400 hover:text-ink"
                  >
                    {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                <div className="flex items-center justify-end">
                  <Link to="/forgot-password" className="text-xs font-semibold text-indigo-600 hover:text-indigo-700">
                    Forgot Password?
                  </Link>
                </div>
                <Button type="submit" loading={isSubmitting} className="w-full" size="lg">
                  Login <ArrowUpRight className="w-4 h-4" />
                </Button>
              </form>
              <p className="text-center text-sm text-slate-500 mt-5">
                Don&apos;t have an account?{' '}
                <Link to="/register" className="font-semibold text-ink underline decoration-coral-500 underline-offset-4 hover:text-coral-600">
                  Create Account
                </Link>
              </p>
            </Card>
          </div>

          {/* Editorial Role-Based Demo Login Section */}
          {demoConfig?.enabled && demoConfig.accounts.length > 0 && (
            <section className="mt-14" aria-labelledby="demo-accounts-heading">
              <div className="text-center mb-6">
                <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-white border border-slate-200 text-ink text-xs font-semibold mb-2 shadow-sm">
                  <Sparkles className="w-3.5 h-3.5 text-coral-500" /> Interactive Reviewer Sandbox
                </div>
                <h2 id="demo-accounts-heading" className="text-2xl font-display font-extrabold text-ink">
                  Explore Demo Accounts
                </h2>
                <p className="text-sm text-slate-600 mt-1">
                  Pick a portal below to auto-fill credentials and explore rich, realistic sample data.
                </p>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                {demoConfig.accounts.map((acct) => {
                  const st = roleStyle(acct.role);
                  return (
                    <div
                      key={acct.role}
                      className={`editorial-card rounded-3xl p-6 flex flex-col transition-transform duration-200 hover:-translate-y-1 ${st.surface}`}
                    >
                      <div className="flex items-center justify-between mb-4">
                        <span className={`px-3 py-1 rounded-full text-xs font-bold shadow-sm ${st.pill}`}>
                          {acct.role === 'STUDENT' ? 'Student' : acct.role === 'INSTRUCTOR' ? 'Educator' : 'Admin'}
                        </span>
                        <div className="w-10 h-10 rounded-xl bg-white/80 flex items-center justify-center shadow-sm">
                          {st.icon}
                        </div>
                      </div>
                      <h3 className="text-lg font-display font-bold text-ink">{acct.title}</h3>
                      <p className="text-sm text-slate-700 mt-1.5 flex-1 leading-relaxed">{acct.description}</p>
                      <div className="mt-4 pt-3 border-t border-ink/10 text-[11px] text-slate-700 font-mono truncate">
                        {acct.email}
                      </div>
                      <Button
                        type="button"
                        variant={st.btn}
                        size="sm"
                        onClick={() => applyDemo(acct)}
                        className="mt-3 w-full"
                      >
                        {st.btnLabel}
                      </Button>
                    </div>
                  );
                })}
              </div>
            </section>
          )}
        </div>
      </div>
    </PublicLayout>
  );
};
