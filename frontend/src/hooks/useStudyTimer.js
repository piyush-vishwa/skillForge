import { useCallback, useEffect, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import * as sessionService from '../services/sessionService.js';
import { getErrorMessage } from '../utils/formatters.js';
import { notifyRewards } from '../utils/xp.js';

// Mirrors the backend limits (backend/utils/xp.js SESSION_LIMITS). The server
// still enforces them; these only shape the UI.
const MIN_SAVE_SECONDS = 60;
const MAX_DISPLAY_SECONDS = 12 * 60 * 60;

// Study timer backed by the server.
//
// - The open session lives in MongoDB, so it survives page reloads and can be
//   picked up from another device.
// - Elapsed time = `elapsedSeconds` reported by the server at the moment of the
//   response + time passed locally since then. The browser's clock is never
//   compared with the server's, and the final duration is always calculated on
//   the server when the session is ended.
// - Every action toasts its own errors and resolves with null on failure.
export default function useStudyTimer({ onCompleted } = {}) {
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [busy, setBusy] = useState(false);
  const [baseline, setBaseline] = useState({ seconds: 0, at: Date.now() });
  const [now, setNow] = useState(Date.now());

  const busyRef = useRef(false);
  const onCompletedRef = useRef(onCompleted);
  onCompletedRef.current = onCompleted;

  const applySession = useCallback((next) => {
    const current = Date.now();
    setSession(next || null);
    setBaseline({ seconds: next?.elapsedSeconds ?? 0, at: current });
    setNow(current);
  }, []);

  const load = useCallback(
    async ({ silent = false } = {}) => {
      if (!silent) {
        setLoading(true);
        setLoadError(null);
      }
      try {
        const data = await sessionService.getActiveSession();
        applySession(data.session);
      } catch (error) {
        if (!silent) setLoadError(getErrorMessage(error));
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [applySession]
  );

  useEffect(() => {
    load();
  }, [load]);

  // Tick once per second, only while the timer is running.
  const isRunning = session?.status === 'active';
  useEffect(() => {
    if (!isRunning) return undefined;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [isRunning]);

  // When the tab becomes visible again, re-sync with the server in case the
  // session was paused or finished from another device.
  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState === 'visible' && !busyRef.current) {
        load({ silent: true });
      }
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, [load]);

  const elapsedSeconds = session
    ? Math.min(
        MAX_DISPLAY_SECONDS,
        session.status === 'active'
          ? baseline.seconds + Math.max(0, Math.floor((now - baseline.at) / 1000))
          : baseline.seconds
      )
    : 0;

  // Runs one action at a time, so double clicks cannot send duplicate requests.
  const perform = useCallback(
    async (action) => {
      if (busyRef.current) return null;
      busyRef.current = true;
      setBusy(true);
      try {
        return await action();
      } catch (error) {
        toast.error(getErrorMessage(error));
        // 409: the session was changed elsewhere. Show its real state.
        if (error?.response?.status === 409) load({ silent: true });
        return null;
      } finally {
        busyRef.current = false;
        setBusy(false);
      }
    },
    [load]
  );

  const start = useCallback(
    async (topicId, notes) => {
      const text = typeof notes === 'string' ? notes.trim() : '';
      const data = await perform(() =>
        sessionService.startSession({ topic: topicId, notes: text || undefined })
      );
      if (!data) return null;
      applySession(data.session);
      toast.success('Study session started');
      return data.session;
    },
    [perform, applySession]
  );

  const pause = useCallback(async () => {
    if (!session) return null;
    const data = await perform(() => sessionService.pauseSession(session.id));
    if (!data) return null;
    applySession(data.session);
    return data.session;
  }, [session, perform, applySession]);

  const resume = useCallback(async () => {
    if (!session) return null;
    const data = await perform(() => sessionService.resumeSession(session.id));
    if (!data) return null;
    applySession(data.session);
    return data.session;
  }, [session, perform, applySession]);

  // Saves the session. The server calculates the duration and the rewards.
  const end = useCallback(
    async (notes) => {
      if (!session) return null;
      const text = typeof notes === 'string' ? notes.trim() : '';
      const data = await perform(() => sessionService.endSession(session.id, text || undefined));
      if (!data) return null;

      applySession(null);
      toast.success('Session saved');
      notifyRewards(data.rewards);
      onCompletedRef.current?.(data);
      return data;
    },
    [session, perform, applySession]
  );

  // Throws the open session away without saving any study time.
  const discard = useCallback(async () => {
    if (!session) return null;
    const data = await perform(() => sessionService.deleteSession(session.id));
    if (!data) return null;
    applySession(null);
    toast('Session discarded');
    return data;
  }, [session, perform, applySession]);

  return {
    session,
    loading,
    loadError,
    busy,
    elapsedSeconds,
    hasSession: Boolean(session),
    isRunning,
    isPaused: session?.status === 'paused',
    canSave: elapsedSeconds >= MIN_SAVE_SECONDS,
    start,
    pause,
    resume,
    end,
    discard,
    reload: load,
  };
}