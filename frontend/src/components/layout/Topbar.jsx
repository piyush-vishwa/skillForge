import { Menu } from 'lucide-react';
import useUI from '../../hooks/useUI.js';
import GlobalSearch from './GlobalSearch.jsx';
import NotificationMenu from './NotificationMenu.jsx';
import UserMenu from './UserMenu.jsx';

export default function Topbar() {
  const { toggleSidebar } = useUI();

  return (
    <header className="sticky top-0 z-30 border-b border-line bg-navy-950/80 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-3 px-4 sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={toggleSidebar}
          aria-label="Toggle navigation"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-slate-300 transition hover:bg-navy-700 hover:text-white"
        >
          <Menu size={20} aria-hidden="true" />
        </button>

        <GlobalSearch />

        <div className="ml-auto flex items-center gap-1 sm:gap-2">
          <NotificationMenu />
          <UserMenu />
        </div>
      </div>
    </header>
  );
}