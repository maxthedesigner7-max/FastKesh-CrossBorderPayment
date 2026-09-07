import React, { createContext, useContext, useEffect, useMemo, useState, useCallback } from 'react';

/**
 * FKThemeProvider — light / dark / system theme for the portals.
 *
 * - `mode`      : the user's choice — 'light' | 'dark' | 'system'
 * - `resolved`  : the actual applied theme — 'light' | 'dark'
 * - `setMode`   : set the choice (persisted in localStorage 'fk-theme')
 * - `toggle`    : flip resolved light <-> dark (and pin that choice)
 *
 * On every change it stamps <html data-theme="light|dark"> so both
 * tokens.css and Ant Design pick it up.
 */

const KEY = 'fk-theme';
const FKThemeContext = createContext(null);

function readStored() {
  try {
    const v = localStorage.getItem(KEY);
    return v === 'light' || v === 'dark' || v === 'system' ? v : 'system';
  } catch {
    return 'system';
  }
}

function systemPrefersDark() {
  try {
    return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
  } catch {
    return false;
  }
}

export function FKThemeProvider({ children }) {
  const [mode, setModeState] = useState(readStored);
  const [sysDark, setSysDark] = useState(systemPrefersDark);

  useEffect(() => {
    let mq;
    try {
      mq = window.matchMedia('(prefers-color-scheme: dark)');
      const onChange = (e) => setSysDark(e.matches);
      mq.addEventListener ? mq.addEventListener('change', onChange) : mq.addListener(onChange);
      return () => (mq.removeEventListener ? mq.removeEventListener('change', onChange) : mq.removeListener(onChange));
    } catch {
      /* no matchMedia */
    }
  }, []);

  const resolved = mode === 'system' ? (sysDark ? 'dark' : 'light') : mode;

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', resolved);
  }, [resolved]);

  const setMode = useCallback((next) => {
    setModeState(next);
    try { localStorage.setItem(KEY, next); } catch { /* ignore */ }
  }, []);

  const toggle = useCallback(() => {
    setMode(resolved === 'dark' ? 'light' : 'dark');
  }, [resolved, setMode]);

  const value = useMemo(() => ({ mode, resolved, setMode, toggle }), [mode, resolved, setMode, toggle]);

  return <FKThemeContext.Provider value={value}>{children}</FKThemeContext.Provider>;
}

export function useFKTheme() {
  const ctx = useContext(FKThemeContext);
  if (!ctx) {
    // Safe fallback if a component renders outside the provider.
    return { mode: 'light', resolved: 'light', setMode: () => {}, toggle: () => {} };
  }
  return ctx;
}
