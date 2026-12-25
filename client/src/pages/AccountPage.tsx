import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Calendar,
  CheckCircle2,
  Globe,
  KeyRound,
  Loader2,
  LogOut,
  Mail,
  ShieldCheck,
  User,
} from 'lucide-react';
import { PasswordInput } from '../components/PasswordInput';
import { useAuth } from '../context/AuthContext';
import { ApiError, api } from '../lib/api';
import { formatDisplayDate, formatTimeZone } from '../lib/dates';
import { changePasswordFormSchema } from '../lib/validation';

export function AccountPage() {
  const { user, timezone, today, logout } = useAuth();
  const navigate = useNavigate();

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [isUpdating, setIsUpdating] = useState(false);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const clearFieldError = (field: string) => {
    if (fieldErrors[field]) {
      setFieldErrors((prev) => ({ ...prev, [field]: '' }));
    }
    if (formError) setFormError(null);
    if (successMessage) setSuccessMessage(null);
  };

  const handleChangePassword = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setSuccessMessage(null);

    const parsed = changePasswordFormSchema.safeParse({
      currentPassword,
      newPassword,
      confirmPassword,
    });

    if (!parsed.success) {
      const nextErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? 'form');
        if (!nextErrors[key]) nextErrors[key] = issue.message;
      }
      setFieldErrors(nextErrors);
      return;
    }

    setFieldErrors({});
    setIsUpdating(true);
    try {
      const res = await api.auth.changePassword(parsed.data);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setSuccessMessage(res.message || 'Password updated successfully.');
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.fieldErrors && Object.keys(err.fieldErrors).length > 0) {
          setFieldErrors(err.fieldErrors);
        } else {
          setFormError(err.message);
        }
      } else {
        setFormError('Unable to update password right now. Please try again.');
      }
    } finally {
      setIsUpdating(false);
    }
  };

  const joined = user
    ? new Date(user.createdAt).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      })
    : '';

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Account
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Review your profile details, update your password, and manage your session.
        </p>
      </div>

      <section className="rounded-xl border border-slate-200/80 bg-white p-6 shadow-card">
        <div className="flex flex-col gap-4 border-b border-slate-100 pb-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3.5">
            <span className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-teal-100 text-teal-800">
              <User className="h-6 w-6" aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-lg font-semibold text-slate-900">
                {user?.name}
              </h2>
              <p className="text-sm text-slate-500">{user?.email}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-4 py-2 text-sm font-semibold text-rose-700 transition-colors hover:bg-rose-100"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
            Log out
          </button>
        </div>

        <dl className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="flex items-start gap-3 rounded-xl bg-slate-50 p-4">
            <Mail className="mt-0.5 h-4 w-4 text-slate-400" aria-hidden="true" />
            <div>
              <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">
                Email Address
              </dt>
              <dd className="mt-0.5 text-sm font-medium text-slate-900">
                {user?.email}
              </dd>
            </div>
          </div>

          <div className="flex items-start gap-3 rounded-xl bg-slate-50 p-4">
            <Calendar className="mt-0.5 h-4 w-4 text-slate-400" aria-hidden="true" />
            <div>
              <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">
                Member Since
              </dt>
              <dd className="mt-0.5 text-sm font-medium text-slate-900">
                {joined}
              </dd>
            </div>
          </div>

          <div className="flex items-start gap-3 rounded-xl bg-slate-50 p-4">
            <Globe className="mt-0.5 h-4 w-4 text-slate-400" aria-hidden="true" />
            <div>
              <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">
                Time Zone
              </dt>
              <dd className="mt-0.5 text-sm font-medium text-slate-900">
                {formatTimeZone(timezone)}
              </dd>
              <dd className="mt-0.5 text-xs text-slate-500">
                Today: {formatDisplayDate(today)}
              </dd>
            </div>
          </div>

          <div className="flex items-start gap-3 rounded-xl bg-slate-50 p-4">
            <ShieldCheck className="mt-0.5 h-4 w-4 text-teal-600" aria-hidden="true" />
            <div>
              <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">
                Session Security
              </dt>
              <dd className="mt-0.5 text-sm font-medium text-teal-800">
                Secure Session
              </dd>
            </div>
          </div>
        </dl>
      </section>

      <section className="rounded-xl border border-slate-200/80 bg-white p-6 shadow-card">
        <div className="mb-5 flex items-center gap-3">
          <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
            <KeyRound className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Change Password
            </h2>
            <p className="text-xs text-slate-500">
              Choose a strong password with at least 8 characters.
            </p>
          </div>
        </div>

        <form onSubmit={handleChangePassword} noValidate className="max-w-lg space-y-4">
          {successMessage && (
            <div
              role="status"
              className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-sm font-medium text-emerald-800"
            >
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
              {successMessage}
            </div>
          )}

          {formError && (
            <div
              role="alert"
              className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700"
            >
              {formError}
            </div>
          )}

          <div>
            <label
              htmlFor="current-password"
              className="block text-sm font-medium text-slate-700"
            >
              Current password
            </label>
            <PasswordInput
              id="current-password"
              autoComplete="current-password"
              value={currentPassword}
              onChange={(e) => {
                setCurrentPassword(e.target.value);
                clearFieldError('currentPassword');
              }}
              hasError={Boolean(fieldErrors.currentPassword)}
              aria-invalid={Boolean(fieldErrors.currentPassword)}
              placeholder="Enter your current password"
            />
            {fieldErrors.currentPassword && (
              <p role="alert" className="mt-1 text-xs font-medium text-rose-600">
                {fieldErrors.currentPassword}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="new-password"
              className="block text-sm font-medium text-slate-700"
            >
              New password
            </label>
            <PasswordInput
              id="new-password"
              autoComplete="new-password"
              value={newPassword}
              onChange={(e) => {
                setNewPassword(e.target.value);
                clearFieldError('newPassword');
              }}
              hasError={Boolean(fieldErrors.newPassword)}
              aria-invalid={Boolean(fieldErrors.newPassword)}
              placeholder="At least 8 characters"
            />
            {fieldErrors.newPassword && (
              <p role="alert" className="mt-1 text-xs font-medium text-rose-600">
                {fieldErrors.newPassword}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="confirm-password"
              className="block text-sm font-medium text-slate-700"
            >
              Confirm new password
            </label>
            <PasswordInput
              id="confirm-password"
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => {
                setConfirmPassword(e.target.value);
                clearFieldError('confirmPassword');
              }}
              hasError={Boolean(fieldErrors.confirmPassword)}
              aria-invalid={Boolean(fieldErrors.confirmPassword)}
              placeholder="Re-enter your new password"
            />
            {fieldErrors.confirmPassword && (
              <p role="alert" className="mt-1 text-xs font-medium text-rose-600">
                {fieldErrors.confirmPassword}
              </p>
            )}
          </div>

          <div className="pt-1">
            <button
              type="submit"
              disabled={isUpdating}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-teal-800 disabled:opacity-60"
            >
              {isUpdating && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
              Update password
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
