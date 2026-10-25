import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BarChart3,
  CalendarDays,
  Flame,
  StickyNote,
  Target,
  Timer,
  Trophy,
} from 'lucide-react';
import logo from '../assets/logo.svg';
import useAuth from '../hooks/useAuth.js';
import Button from '../components/ui/Button.jsx';

const FEATURES = [
  {
    icon: Target,
    title: 'Goals that measure themselves',
    text: 'Set daily, weekly or one-time goals. Hour goals are calculated from the study time you actually log.',
  },
  {
    icon: Timer,
    title: 'A real study timer',
    text: 'Start, pause and finish sessions per topic. The server keeps the time, so a reload never loses it.',
  },
  {
    icon: Flame,
    title: 'Honest streaks',
    text: 'A day counts after 10 minutes of study. Opening the app never changes your streak.',
  },
  {
    icon: Trophy,
    title: 'XP, levels and badges',
    text: 'Earn XP for real activity and unlock achievements. Every reward is confirmed by the backend.',
  },
  {
    icon: StickyNote,
    title: 'Notes by topic',
    text: 'Capture what you learn, tag it, pin it and search it later.',
  },
  {
    icon: BarChart3,
    title: 'Analytics and calendar',
    text: 'See study time by topic, week and month, and inspect any day on the calendar.',
  },
];

const STEPS = [
  { title: 'Add your topics', text: 'List the subjects you are learning, like React.js or Node.js.' },
  { title: 'Study and log time', text: 'Use the timer or add time you studied away from it.' },
  { title: 'Watch progress grow', text: 'Streaks, XP, charts and badges update from your real history.' },
];

export default function LandingPage() {
  const { isAuthenticated, initializing } = useAuth();

  const primary = isAuthenticated ? (
    <Button to="/dashboard" size="lg" icon={ArrowRight}>
      Go to dashboard
    </Button>
  ) : (
    <Button to="/register" size="lg" icon={ArrowRight}>
      Get started
    </Button>
  );

  return (
    <div className="min-h-screen bg-navy-950 bg-app-glow">
      <header className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Link to="/" className="flex items-center gap-2.5" aria-label="SkillForge home">
          <img src={logo} alt="" className="h-9 w-9" />
          <span className="text-lg font-bold tracking-tight text-white">SkillForge</span>
        </Link>
        <nav aria-label="Account" className="flex items-center gap-2">
          {!initializing && isAuthenticated ? (
            <Button to="/dashboard" size="sm">
              Dashboard
            </Button>
          ) : (
            <>
              <Button to="/login" size="sm" variant="ghost">
                Log in
              </Button>
              <Button to="/register" size="sm">
                Get started
              </Button>
            </>
          )}
        </nav>
      </header>

      <main>
        <section className="mx-auto max-w-4xl px-4 pb-16 pt-16 text-center sm:px-6 sm:pt-24">
          <span className="inline-flex items-center gap-2 rounded-full border border-accent-500/30 bg-accent-500/10 px-3.5 py-1 text-xs font-medium text-accent-300">
            <Flame size={13} aria-hidden="true" />
            Personal learning tracker
          </span>
          <h1 className="mt-6 text-4xl font-extrabold leading-tight tracking-tight text-white sm:text-6xl">
            Forge your skills,
            <span className="gradient-text"> one session at a time.</span>
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-base leading-relaxed text-slate-400 sm:text-lg">
            SkillForge turns learning into a habit. Set goals, track real study time, build streaks and earn
            achievements, all backed by your own data.
          </p>
          <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
            {primary}
            {!isAuthenticated && (
              <Button to="/login" size="lg" variant="secondary">
                Log in
              </Button>
            )}
          </div>
        </section>

        <section aria-labelledby="features-heading" className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
          <h2 id="features-heading" className="text-center text-2xl font-bold tracking-tight text-white sm:text-3xl">
            Everything you need to stay consistent
          </h2>
          <ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((feature) => {
              const Icon = feature.icon;
              return (
                <li key={feature.title} className="card card-hover p-6">
                  <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-accent-500/15 text-accent-300 ring-1 ring-inset ring-accent-500/25">
                    <Icon size={21} aria-hidden="true" />
                  </span>
                  <h3 className="mt-4 text-base font-semibold text-white">{feature.title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-400">{feature.text}</p>
                </li>
              );
            })}
          </ul>
        </section>

        <section aria-labelledby="steps-heading" className="mx-auto max-w-5xl px-4 py-16 sm:px-6">
          <h2 id="steps-heading" className="text-center text-2xl font-bold tracking-tight text-white sm:text-3xl">
            How it works
          </h2>
          <ol className="mt-10 grid gap-6 md:grid-cols-3">
            {STEPS.map((step, index) => (
              <li key={step.title} className="relative rounded-2xl border border-line bg-navy-800/50 p-6">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-accent-600 to-accent-400 text-sm font-bold text-white">
                  {index + 1}
                </span>
                <h3 className="mt-4 text-base font-semibold text-white">{step.title}</h3>
                <p className="mt-1.5 text-sm text-slate-400">{step.text}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="mx-auto max-w-4xl px-4 pb-24 pt-8 sm:px-6">
          <div className="card relative overflow-hidden p-8 text-center sm:p-12">
            <div
              className="pointer-events-none absolute -top-24 left-1/2 h-56 w-96 -translate-x-1/2 rounded-full bg-accent-600/25 blur-3xl"
              aria-hidden="true"
            />
            <CalendarDays size={30} className="relative mx-auto text-accent-300" aria-hidden="true" />
            <h2 className="relative mt-4 text-2xl font-bold tracking-tight text-white sm:text-3xl">
              Start your first streak today
            </h2>
            <p className="relative mx-auto mt-3 max-w-lg text-sm text-slate-400">
              Ten focused minutes is enough to count. Create a free account and log your first session.
            </p>
            <div className="relative mt-7 flex justify-center">{primary}</div>
          </div>
        </section>
      </main>

      <footer className="border-t border-line py-6 text-center text-xs text-slate-500">
        SkillForge - Personal Learning Tracker
      </footer>
    </div>
  );
}