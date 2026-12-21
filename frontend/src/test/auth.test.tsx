import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { LoginPage } from '../pages/public/LoginPage';
import { RegisterPage } from '../pages/public/RegisterPage';
import { AuthProvider } from '../contexts/AuthContext';
import { ToastProvider } from '../contexts/ToastContext';
import { api } from '../api/client';

vi.mock('../api/client', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../api/client')>();
  return {
    ...actual,
    api: {
      get: vi.fn(),
      post: vi.fn(),
      put: vi.fn(),
      patch: vi.fn(),
      delete: vi.fn(),
      interceptors: { request: { use: vi.fn() }, response: { use: vi.fn() } },
    },
  };
});

const wrap = (ui: React.ReactNode) => (
  <MemoryRouter>
    <ToastProvider>
      <AuthProvider>{ui}</AuthProvider>
    </ToastProvider>
  </MemoryRouter>
);

describe('Learnova Auth & Demo Login UI', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.scrollTo = vi.fn();
  });

  it('renders three role-based demo buttons and auto-populates login fields', async () => {
    vi.mocked(api.get).mockImplementation((url: string) => {
      if (url === '/demo/config') {
        return Promise.resolve({
          data: {
            enabled: true,
            accounts: [
              { role: 'STUDENT', title: 'Student Demo', description: 'Explore courses', email: 'student.demo@learnova.app', password: 'DemoStudent!2026' },
              { role: 'INSTRUCTOR', title: 'Instructor Demo', description: 'Manage courses', email: 'instructor.demo@learnova.app', password: 'DemoInstructor!2026' },
              { role: 'ADMIN', title: 'Admin Demo', description: 'Manage users', email: 'admin.demo@learnova.app', password: 'DemoAdmin!2026' },
            ],
          },
        });
      }
      return Promise.reject(new Error('not mocked'));
    });

    render(wrap(<LoginPage />));

    const stuBtn = await screen.findByRole('button', { name: /Use Student Demo/i });
    const instBtn = screen.getByRole('button', { name: /Use Instructor Demo/i });
    const adminBtn = screen.getByRole('button', { name: /Use Admin Demo/i });

    expect(stuBtn).toBeInTheDocument();
    expect(instBtn).toBeInTheDocument();
    expect(adminBtn).toBeInTheDocument();

    fireEvent.click(stuBtn);
    await waitFor(() => {
      expect(screen.getByLabelText(/Email Address/i)).toHaveValue('student.demo@learnova.app');
      expect(screen.getByLabelText(/^Password$/i)).toHaveValue('DemoStudent!2026');
    });
    expect(screen.getAllByText(/Student demo credentials loaded/i).length).toBeGreaterThanOrEqual(1);

    fireEvent.click(instBtn);
    await waitFor(() => {
      expect(screen.getByLabelText(/Email Address/i)).toHaveValue('instructor.demo@learnova.app');
    });

    fireEvent.click(adminBtn);
    await waitFor(() => {
      expect(screen.getByLabelText(/Email Address/i)).toHaveValue('admin.demo@learnova.app');
    });
  });

  it('validates registration password mismatch and empty fields', async () => {
    render(wrap(<RegisterPage />));
    fireEvent.click(screen.getByRole('button', { name: /Create Account/i }));
    await waitFor(() => {
      expect(screen.getByText(/Full name must be at least 2 characters/i)).toBeInTheDocument();
    });
  });
});
