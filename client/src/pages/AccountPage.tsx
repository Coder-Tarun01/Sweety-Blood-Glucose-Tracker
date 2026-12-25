import { useNavigate } from 'react-router-dom';
import { Calendar, Globe, LogOut, Mail, ShieldCheck, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export function AccountPage() {
  const { user, timezone, today, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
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
          Review your profile details and session controls.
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
                Normalized Email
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
                Configured App Timezone
              </dt>
              <dd className="mt-0.5 text-sm font-medium text-slate-900">
                {timezone}{' '}
                <span className="text-xs font-normal text-slate-500">
                  (today: {today})
                </span>
              </dd>
            </div>
          </div>

          <div className="flex items-start gap-3 rounded-xl bg-slate-50 p-4">
            <ShieldCheck className="mt-0.5 h-4 w-4 text-teal-600" aria-hidden="true" />
            <div>
              <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">
                Session Security
              </dt>
              <dd className="mt-0.5 text-sm font-medium text-slate-900">
                HttpOnly JWT cookie + CSRF token
              </dd>
            </div>
          </div>
        </dl>
      </section>
    </div>
  );
}
