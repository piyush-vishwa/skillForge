import logo from '../../assets/logo.svg';
import Spinner from '../ui/Spinner.jsx';

// Shown while the session is restored on page load.
export default function FullScreenLoader({ message = 'Loading SkillForge...' }) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-5 bg-navy-950 bg-app-glow px-4">
      <img src={logo} alt="" className="h-14 w-14 animate-pulse" />
      <div className="flex items-center gap-2 text-sm text-slate-400">
        <Spinner size={16} label={message} />
        <span aria-hidden="true">{message}</span>
      </div>
    </div>
  );
}