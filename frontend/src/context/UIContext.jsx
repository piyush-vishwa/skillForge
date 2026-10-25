import { createContext, useCallback, useEffect, useMemo, useState } from 'react';
import { useLocation } from 'react-router-dom';

export const UIContext = createContext(null);

const COLLAPSE_KEY = 'sf_sidebar_collapsed';
const DESKTOP_QUERY = '(min-width: 1024px)';

// Only a layout preference is stored locally. No application data is.
const readCollapsed = () => {
  try {
    return localStorage.getItem(COLLAPSE_KEY) === '1';
  } catch {
    return false;
  }
};

const writeCollapsed = (value) => {
  try {
    localStorage.setItem(COLLAPSE_KEY, value ? '1' : '0');
  } catch {
    // Storage can be blocked (private mode). The preference just will not persist.
  }
};

export function UIProvider({ children }) {
  const location = useLocation();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(readCollapsed);
  const [mobileOpen, setMobileOpen] = useState(false);

  const openMobile = useCallback(() => setMobileOpen(true), []);
  const closeMobile = useCallback(() => setMobileOpen(false), []);

  // One toggle for the top bar button: collapses the sidebar on desktop and
  // opens the drawer on tablets and phones.
  const toggleSidebar = useCallback(() => {
    if (window.matchMedia(DESKTOP_QUERY).matches) {
      setSidebarCollapsed((current) => {
        writeCollapsed(!current);
        return !current;
      });
    } else {
      setMobileOpen((current) => !current);
    }
  }, []);

  // Close the drawer after navigating.
  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  // While the drawer is open: lock page scrolling, close on Escape, and close
  // if the window grows to desktop width.
  useEffect(() => {
    if (!mobileOpen) return undefined;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (event) => {
      if (event.key === 'Escape') setMobileOpen(false);
    };
    const media = window.matchMedia(DESKTOP_QUERY);
    const onMediaChange = (event) => {
      if (event.matches) setMobileOpen(false);
    };

    window.addEventListener('keydown', onKeyDown);
    media.addEventListener('change', onMediaChange);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', onKeyDown);
      media.removeEventListener('change', onMediaChange);
    };
  }, [mobileOpen]);

  const value = useMemo(
    () => ({ sidebarCollapsed, mobileOpen, openMobile, closeMobile, toggleSidebar }),
    [sidebarCollapsed, mobileOpen, openMobile, closeMobile, toggleSidebar]
  );

  return <UIContext.Provider value={value}>{children}</UIContext.Provider>;
}