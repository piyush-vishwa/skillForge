import { useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Check, Eye, EyeOff, Lock, Mail, User, UserPlus } from 'lucide-react';
import useAuth from '../hooks/useAuth.js';
import { getErrorMessage, getFieldErrors } from '../utils/formatters.js';
import Button from '../components/ui/Button.jsx';
import Input from '../components/ui/input.jsx';

const EMAIL_PATTERN = /^\S+@\S+\.\S+$/;

// Same rules as backend/validators/authValidators.js.
const PASSWORD_RULES = [
  { label: '8 to 72 characters', test: (value) => value.length >= 8 && value.length <= 72 },
  { label: 'At least one letter', test: (value) => /[A-Za-z]/.test(value) },
  { label: 'At least one number', test: (value) => /\d/.test(value) },
];

export default function RegisterPage() {
  const { register } = useAuth();

  const [form, setForm] = useState({ name: '', email: '', password: '', confirm: '' });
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

    const name = form.name.trim();
    const email = form.email.trim();
    const found = {};

    if (!name) found.name = 'Name is required';
    else if (name.length < 2 || name.length > 60) found.name = 'Name must be between 2 and 60 characters';

    if (!email) found.email = 'Email is required';
    else if (!EMAIL_PATTERN.test(email)) found.email = 'Enter a valid email address';

    if (!form.password) found.password = 'Password is required';
    else if (PASSWORD_RULES.some((rule) => !rule.test(form.password))) {
      found.password = 'Password does not meet all the requirements below';
    }

    if (!form.confirm) found.confirm = 'Please confirm your password';
    else if (form.confirm !== form.password) found.confirm = 'Passwords do not match';

    setErrors(found);
    setFormError(null);
    if (Object.keys(found).length > 0) return;

    setSubmitting(true);
    try {
      await register({ name, email, password: form.password });
      toast.success('Account created. Welcome to SkillForge!');
    } catch (error) {
      const fieldErrors = getFieldErrors(error);
      // 409: the email is already registered.
      if (error?.response?.status === 409) fieldErrors.email = getErrorMessage(error);
      setErrors(fieldErrors);
      if (Object.keys(fieldErrors).length === 0) setFormError(getErrorMessage(error));
      setSubmitting(false);
    }
  };

  return (
    <div className="animate-fade-in">
      <h1 className="text-3xl font-bold tracking-tight text-white">Create your account</h1>
      <p className="mt-2 text-sm text-slate-400">Start tracking your learning in under a minute.</p>

      <form onSubmit={handleSubmit} noValidate className="mt-8 space-y-5">
        {formError && (
          <p role="alert" className="rounded-xl border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-sm text-red-300">
            {formError}
          </p>
        )}

        <Input
          label="Name"
          name="name"
          autoComplete="name"
          icon={User}
          value={form.name}
          onChange={set('name')}
          error={errors.name}
          maxLength={60}
          placeholder="Your name"
          disabled={submitting}
        />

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

        <div>
          <Input
            label="Password"
            type={showPassword ? 'text' : 'password'}
            name="password"
            autoComplete="new-password"
            icon={Lock}
            value={form.password}
            onChange={set('password')}
            error={errors.password}
            maxLength={72}
            placeholder="Create a password"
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
          <ul className="mt-2.5 space-y-1" aria-label="Password requirements">
            {PASSWORD_RULES.map((rule) => {
              const met = rule.test(form.password);
              return (
                <li
                  key={rule.label}
                  className={`flex items-center gap-2 text-xs ${met ? 'text-emerald-300' : 'text-slate-500'}`}
                >
                  <Check size={13} className={met ? '' : 'opacity-30'} aria-hidden="true" />
                  {rule.label}
                  <span className="sr-only">{met ? ' (met)' : ' (not met yet)'}</span>
                </li>
              );
            })}
          </ul>
        </div>

        <Input
          label="Confirm password"
          type={showPassword ? 'text' : 'password'}
          name="confirm"
          autoComplete="new-password"
          icon={Lock}
          value={form.confirm}
          onChange={set('confirm')}
          error={errors.confirm}
          maxLength={72}
          placeholder="Repeat your password"
          disabled={submitting}
        />

        <Button type="submit" size="lg" icon={UserPlus} loading={submitting} fullWidth>
          Create account
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-slate-400">
        Already have an account?{' '}
        <Link to="/login" className="font-medium text-accent-300 hover:underline">
          Log in
        </Link>
      </p>
    </div>
  );
}