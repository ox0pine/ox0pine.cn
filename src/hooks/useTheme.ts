import { useCallback, useEffect, useState } from 'react';
import { getThemeMeta, isValidTheme, THEMES, type ThemeId } from '@/types/theme';

const STORAGE_KEY = 'ox0pine-terminal-theme';

interface TransitionOrigin {
  x: number;
  y: number;
}

type ViewTransitionDoc = Document & {
  startViewTransition?: (cb: () => void) => {
    ready: Promise<void>;
    finished: Promise<void>;
  };
};

function readInitialTheme(fallback: ThemeId): ThemeId {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved && isValidTheme(saved)) return saved;
  } catch {
    // ignore storage errors
  }
  const attr = document.documentElement.getAttribute('data-theme');
  if (attr && isValidTheme(attr)) return attr;
  return fallback;
}

function applyThemeToDom(theme: ThemeId) {
  document.documentElement.setAttribute('data-theme', theme);
  const meta = getThemeMeta(theme);
  const metaTag = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  if (metaTag) {
    metaTag.setAttribute('content', meta.themeColor);
  }
  try {
    window.localStorage.setItem(STORAGE_KEY, theme);
  } catch {
    // ignore storage errors
  }
}

export function useTheme(defaultTheme: ThemeId = 'paper') {
  const [theme, setThemeState] = useState<ThemeId>(() => readInitialTheme(defaultTheme));

  useEffect(() => {
    applyThemeToDom(theme);
  }, [theme]);

  const setTheme = useCallback((next: ThemeId, origin?: TransitionOrigin) => {
    const doc = document as ViewTransitionDoc;
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (!doc.startViewTransition || prefersReduced) {
      applyThemeToDom(next);
      setThemeState(next);
      return;
    }

    const x = origin?.x ?? window.innerWidth / 2;
    const y = origin?.y ?? 28;
    const maxRadius = Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y)
    );

    const transition = doc.startViewTransition(() => {
      applyThemeToDom(next);
      setThemeState(next);
    });

    transition.ready
      .then(() => {
        document.documentElement.animate(
          {
            clipPath: [
              `circle(0px at ${x}px ${y}px)`,
              `circle(${maxRadius}px at ${x}px ${y}px)`,
            ],
          },
          {
            duration: 460,
            easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
            pseudoElement: '::view-transition-new(root)',
          }
        );
      })
      .catch(() => {
        // fallback if interrupted
      });
  }, []);

  const cycleTheme = useCallback(
    (origin?: TransitionOrigin) => {
      const idx = THEMES.findIndex((t) => t.id === theme);
      const next = THEMES[(idx + 1) % THEMES.length].id;
      setTheme(next, origin);
      return next;
    },
    [theme, setTheme]
  );

  return {
    theme,
    meta: getThemeMeta(theme),
    setTheme,
    cycleTheme,
  };
}
