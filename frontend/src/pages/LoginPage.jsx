import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Eye, EyeOff, Lock, LogIn, Mail } from 'lucide-react';
import useAuth from '../hooks/useAuth.js';
import { getErrorMessage, getFieldErrors } from '../utils/formatters.js';
import Button from '../components/ui/Button.jsx';
import Input from '../components/ui/input.jsx';

const EMAIL_PATTERN = /^\S+@\S+\.\S+$/;

// After a successful login this page does nothing else: PublicOnlyRoute sees
// the user is signed in and redirects to the requested page or the dashboard.
export default function LoginPage() {
  const { login } = useAuth();
  const location = useLocation();
  const redirected = Boolean(location.state?.from);

  const [form, setForm] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState(null);
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const set = (field) => (event) => {
    const { value } = event.target;
    setForm((previous) => ({ ...previous, [field]: value }));
    setErrors((previous) => (previous[field] ? { ...previous, [field]: undefined } : previous));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (submitting) return;

    const email = form.email.trim();
    const found = {};
    if (!email) found.email = 'Email is required';
    else if (!EMAIL_PATTERN.test(email)) found.email = 'Enter a valid email address';
    if (!form.password) found.password = 'Password is required';

    setErrors(found);
    setFormError(null);
    if (Object.keys(found).length > 0) return;

    setSubmitting(true);
    try {
      await login({ email, password: form.password });
      toast.success('Welcome back!');
    } catch (error) {
      const fieldErrors = getFieldErrors(error);
      setErrors(fieldErrors);
      if (Object.keys(fieldErrors).length === 0) setFormError(getErrorMessage(error));
      setSubmitting(false);
    }
  };

  return (
    <div className="animate-fade-in">
      <h1 className="text-3xl font-bold tracking-tight text-white">Welcome back</h1>
      <p className="mt-2 text-sm text-slate-400">Log in to continue your learning journey.</p>

      {redirected && (
        <p className="mt-5 rounded-xl border border-accent-500/30 bg-accent-500/10 px-3.5 py-2.5 text-sm text-accent-200">
          Please log in to view that page.
        </p>
      )}

      <form onSubmit={handleSubmit} noValidate className="mt-8 space-y-5">
        {formError && (
          <p role="alert" className="rounded-xl border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-sm text-red-300">
            {formError}
          </p>
        )}

        <Input
          label="Email"
          type="email"
          name="email"
          autoComplete="email"
          icon={Mail}
          value={form.email}
          onChange={set('email')}
          error={errors.email}
          placeholder="you@example.com"
          disabled={submitting}
        />

        <Input
          label="Password"
          type={showPassword ? 'text' : 'password'}
          name="password"
          autoComplete="current-password"
          icon={Lock}
          value={form.password}
          onChange={set('password')}
          error={errors.password}
          placeholder="Your password"
          disabled={submitting}
          rightElement={
            <button
              type="button"
              onClick={() => setShowPassword((value) => !value)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              aria-pressed={showPassword}
              className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition hover:bg-navy-700 hover:text-white"
            >
              {showPassword ? <EyeOff size={16} aria-hidden="true" /> : <Eye size={16} aria-hidden="true" />}
            </button>
          }
        />

        <Button type="submit" size="lg" icon={LogIn} loading={submitting} fullWidth>
          Log in
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-slate-400">
        New to SkillForge?{' '}
        <Link to="/register" className="font-medium text-accent-300 hover:underline">
          Create an account
        </Link>
      </p>
    </div>
  );
}