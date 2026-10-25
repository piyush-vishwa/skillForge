import { Link, Outlet } from 'react-router-dom';
import { BarChart3, Flame, Target, Trophy } from 'lucide-react';
import logo from '../assets/logo.svg';

const FEATURES = [
  {
    icon: Target,
    title: 'Set real goals',
    text: 'Daily, weekly and one-time targets measured from your actual study time.',
  },
  {
    icon: Flame,
    title: 'Build streaks',
    text: 'Study a little every day and watch your streak grow.',
  },
  {
    icon: Trophy,
    title: 'Earn XP and badges',
    text: 'Level up and unlock achievements based on real activity.',
  },
  {
    icon: BarChart3,
    title: 'See your growth',
    text: 'Charts and analytics built from your own study history.',
  },
];

// Wraps Login and Register: a brand panel on large screens, the form on the right.
export default function AuthLayout() {
  return (
    <div className="grid min-h-screen bg-navy-950 lg:grid-cols-2">
      <aside className="relative hidden overflow-hidden border-r border-line bg-navy-900 lg:flex lg:flex-col lg:justify-between lg:p-12">
        <div
          className="pointer-events-none absolute inset-0 bg-app-glow opacity-90"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -bottom-32 -left-24 h-96 w-96 rounded-full bg-accent-600/20 blur-3xl"
          aria-hidden="true"
        />

        <Link to="/" className="relative flex items-center gap-2.5" aria-label="SkillForge home">
          <img src={logo} alt="" className="h-10 w-10" />
          <span className="text-xl font-bold tracking-tight text-white">SkillForge</span>
        </Link>

        <div className="relative">
          <h2 className="max-w-md text-4xl font-bold leading-tight tracking-tight text-white">
            Forge your skills, <span className="gradient-text">one session at a time.</span>
          </h2>
          <ul className="mt-10 space-y-6">
            {FEATURES.map((feature) => {
              const Icon = feature.icon;
              return (
                <li key={feature.title} className="flex items-start gap-4">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent-500/15 text-accent-300 ring-1 ring-inset ring-accent-500/25">
                    <Icon size={19} aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-white">{feature.title}</p>
                    <p className="mt-0.5 max-w-sm text-sm text-slate-400">{feature.text}</p>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>

        <p className="relative text-xs text-slate-500">
          Your personal learning tracker. Your data stays in your own account.
        </p>
      </aside>

      <main className="relative flex flex-col bg-app-glow px-4 py-8 sm:px-8">
        <Link
          to="/"
          className="mb-8 flex items-center gap-2.5 self-start lg:hidden"
          aria-label="SkillForge home"
        >
          <img src={logo} alt="" className="h-9 w-9" />
          <span className="text-lg font-bold tracking-tight text-white">SkillForge</span>
        </Link>

        <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center">
          <Outlet />
        </div>
      </main>
    </div>
  );
}