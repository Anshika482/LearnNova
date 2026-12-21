import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Eye, EyeOff, GraduationCap, Presentation } from 'lucide-react';
import { PublicLayout } from '../../layouts/PublicLayout';
import { Button, Card, Input, PasswordStrength } from '../../components/ui';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import { getApiErrorMessage } from '../../api/client';

const registerSchema = z.object({
  fullName: z.string().trim().min(2, 'Full name must be at least 2 characters.').max(120),
  email: z.string().trim().email('Please enter a valid email address.'),
  password: z.string()
    .min(8, 'Password must be at least 8 characters.')
    .regex(/[A-Z]/, 'Include at least one uppercase letter.')
    .regex(/[a-z]/, 'Include at least one lowercase letter.')
    .regex(/[0-9]/, 'Include at least one number.')
    .regex(/[^A-Za-z0-9]/, 'Include at least one special character.'),
  confirmPassword: z.string(),
  role: z.enum(['STUDENT', 'INSTRUCTOR']),
  institution: z.string().max(180).optional(),
  externalId: z.string().max(80).optional(),
}).refine((d) => d.password === d.confirmPassword, {
  message: 'Passwords do not match.',
  path: ['confirmPassword'],
});

type RegisterForm = z.infer<typeof registerSchema>;

export const RegisterPage: React.FC = () => {
  const { register: registerUser } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  const [showPass, setShowPass] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const { register, handleSubmit, watch, setValue, formState: { errors, isSubmitting } } = useForm<RegisterForm>({
    resolver: zodResolver(registerSchema),
    defaultValues: { role: 'STUDENT' },
  });

  const role = watch('role');
  const password = watch('password') || '';

  const onSubmit = async (values: RegisterForm) => {
    setServerError(null);
    try {
      await registerUser(values);
      toast.success('Account created! Please verify your email address.');
      navigate('/verify-email', { replace: true });
    } catch (e) {
      setServerError(getApiErrorMessage(e));
    }
  };

  return (
    <PublicLayout>
      <div className="max-w-lg mx-auto px-4 sm:px-6 py-12">
        <div className="text-center mb-7">
          <h1 className="text-3xl font-extrabold tracking-tight text-navy">Create your Learnova Account</h1>
          <p className="text-sm text-slate-500 mt-1.5">Choose your role to get started</p>
        </div>

        <Card className="p-7 sm:p-8 shadow-soft">
          {serverError && (
            <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-medium text-red-700" role="alert">
              {serverError}
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
            <div>
              <span className="block text-sm font-medium text-slate-700 mb-2">I am joining as a</span>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setValue('role', 'STUDENT')}
                  className={`p-3.5 rounded-xl border text-left transition-all flex items-center gap-3 ${
                    role === 'STUDENT'
                      ? 'border-indigo-500 bg-indigo-50/70 ring-2 ring-indigo-500/20'
                      : 'border-slate-200 bg-white hover:bg-slate-50'
                  }`}
                >
                  <GraduationCap className={`w-5 h-5 ${role === 'STUDENT' ? 'text-indigo-600' : 'text-slate-400'}`} />
                  <div>
                    <div className="text-sm font-bold text-navy">Student</div>
                    <div className="text-[11px] text-slate-500">Learn & practice</div>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => setValue('role', 'INSTRUCTOR')}
                  className={`p-3.5 rounded-xl border text-left transition-all flex items-center gap-3 ${
                    role === 'INSTRUCTOR'
                      ? 'border-teal-500 bg-teal-50/70 ring-2 ring-teal-500/20'
                      : 'border-slate-200 bg-white hover:bg-slate-50'
                  }`}
                >
                  <Presentation className={`w-5 h-5 ${role === 'INSTRUCTOR' ? 'text-teal-600' : 'text-slate-400'}`} />
                  <div>
                    <div className="text-sm font-bold text-navy">Instructor</div>
                    <div className="text-[11px] text-slate-500">Requires approval</div>
                  </div>
                </button>
              </div>
            </div>

            <Input label="Full Name" placeholder="e.g. Ananya Sharma" error={errors.fullName?.message} {...register('fullName')} />
            <Input label="Email Address" type="email" placeholder="you@institution.edu" error={errors.email?.message} {...register('email')} />

            <div className="grid sm:grid-cols-2 gap-3">
              <Input label="Institution (Optional)" placeholder="University or Organization" {...register('institution')} />
              <Input
                label={role === 'INSTRUCTOR' ? 'Instructor ID (Optional)' : 'Student ID (Optional)'}
                placeholder={role === 'INSTRUCTOR' ? 'FAC-104' : 'STU-2026-10'}
                {...register('externalId')}
              />
            </div>

            <div>
              <div className="relative">
                <Input
                  label="Password"
                  type={showPass ? 'text' : 'password'}
                  placeholder="Min 8 chars, upper, lower, number, symbol"
                  error={errors.password?.message}
                  {...register('password')}
                />
                <button
                  type="button"
                  onClick={() => setShowPass((s) => !s)}
                  aria-label="Toggle password visibility"
                  className="absolute right-3 top-[34px] text-slate-400 hover:text-navy"
                >
                  {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              <PasswordStrength password={password} />
            </div>

            <Input
              label="Confirm Password"
              type={showPass ? 'text' : 'password'}
              placeholder="Re-enter your password"
              error={errors.confirmPassword?.message}
              {...register('confirmPassword')}
            />

            <Button type="submit" loading={isSubmitting} className="w-full" size="lg">
              Create Account
            </Button>
          </form>

          <p className="text-center text-sm text-slate-500 mt-5">
            Already have an account?{' '}
            <Link to="/login" className="font-semibold text-indigo-600 hover:text-indigo-700">Log In</Link>
          </p>
        </Card>
      </div>
    </PublicLayout>
  );
};
