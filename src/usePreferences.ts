import { useState, useEffect } from 'react';
import { routeFor } from './routing';
import type { LiverIndex } from './types';

export function usePreferences(dataset: LiverIndex | null, currentId: string | null) {
  const [favoriteIds, setFavoriteIds] = useState<string[]>(() => {
    try {
      return JSON.parse(localStorage.getItem('niji-db-favorites') || '[]');
    } catch {
      return [];
    }
  });
  const [theme, setTheme] = useState<'light' | 'dark' | 'system'>(() => {
    try {
      const saved = localStorage.getItem('niji-db-theme');
      return saved === 'light' || saved === 'dark' || saved === 'system' ? saved : 'system';
    } catch {
      return 'system';
    }
  });
  const [systemDark, setSystemDark] = useState(() => typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: dark)').matches);
  const dark = theme === 'system' ? systemDark : theme === 'dark';
  const [visualCategories, setVisualCategories] = useState<Record<string, 'initial' | 'new' | 'other'>>(() => {
    try {
      return JSON.parse(localStorage.getItem('niji-visual-categories') || '{}');
    } catch {
      return {};
    }
  });
  useEffect(() => {
    try {
      localStorage.setItem('niji-db-favorites', JSON.stringify(favoriteIds));
    } catch { }
  }, [favoriteIds]);
  useEffect(() => {
    try {
      localStorage.setItem('niji-visual-categories', JSON.stringify(visualCategories));
    } catch { }
  }, [visualCategories]);
  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const update = () => setSystemDark(media.matches);
    update();
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, []);
  useEffect(() => {
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
    try {
      localStorage.setItem('niji-db-theme', theme);
    } catch {/* private mode */ }
  }, [theme, dark]);
  // One-time upgrade of on-device identifiers when TMP IDs replace old niji IDs.
  useEffect(() => {
    const aliases = dataset?.idAliases;
    if (!aliases || !Object.keys(aliases).length) return;
    setFavoriteIds(prev => {
      const next = [...new Set(prev.map(id => aliases[id] || id))];
      return JSON.stringify(next) === JSON.stringify(prev) ? prev : next;
    });
    setVisualCategories(prev => {
      let changed = false;
      const next: typeof prev = {};
      for (const [key, value] of Object.entries(prev)) {
        const sep = key.indexOf(':');
        const id = sep < 0 ? key : key.slice(0, sep);
        const rest = sep < 0 ? '' : key.slice(sep);
        const newKey = (aliases[id] || id) + rest;
        if (newKey !== key) changed = true;
        next[newKey] = value;
      }
      return changed ? next : prev;
    });
    if (currentId && aliases[currentId]) location.replace(routeFor('profile', aliases[currentId]));
  }, [dataset, currentId]);
  const toggleFavorite = (id: string) => setFavoriteIds(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  return {
    favoriteIds,
    toggleFavorite,
    visualCategories,
    setVisualCategories,
    dark,
    theme,
    setTheme
  };
}

export type Preferences = ReturnType<typeof usePreferences>;
