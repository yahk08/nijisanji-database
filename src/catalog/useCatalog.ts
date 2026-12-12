import { useEffect, useMemo, useState } from 'react';
import type { Liver, Music, Visual } from '../types';

export type Candidate = {
  id: string;
  liverId: string;
  title: string;
  kind: string;
  model: '2D' | '3D';
  date: string | null;
  source: string;
  other: string | null;
  images: {title: string; url: string}[];
  urls: {title: string; url: string; match: 'name_match' | 'other' | 'unverified'}[];
};

export function fullBodyImages(item: Candidate) {
  return item.images.filter(({title, url}) =>
    title.includes('全身画像') &&
    /^https:\/\/images\.microcms-assets\.io\/[^?#]+\.(?:png|jpe?g|webp)(?:\?|$)/i.test(url)
  );
}

type Catalog = {
  version: 1;
  asOf: string | null;
  music: Music[];
  visuals: (Visual & {liverId: string})[];
  candidates: Candidate[];
};

export function useCatalog(enabled: boolean, people: Liver[]) {
  const [data, setData] = useState<Catalog | null>(null);
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!enabled || data) return;
    const controller = new AbortController();
    fetch(import.meta.env.BASE_URL + 'data/generated/catalog.json', {
      cache: 'no-cache', signal: controller.signal
    }).then(async response => {
      if (!response.ok) throw Error();
      const catalog: Catalog = await response.json();
      if (catalog.version !== 1 || ![catalog.music, catalog.visuals, catalog.candidates].every(Array.isArray)) throw Error();
      if (!controller.signal.aborted) {
        setData(catalog);
        setError(false);
      }
    }).catch(() => {
      if (!controller.signal.aborted) setError(true);
    });
    return () => controller.abort();
  }, [enabled, data, attempt]);

  const livers = useMemo(() => {
    if (!data?.visuals.length) return people;
    return people.map(l => ({
      ...l, visuals: l.visuals.concat(data.visuals.filter(v => v.liverId === l.id))
    }));
  }, [people, data]);

  const music = useMemo(() => {
    const songs = livers.flatMap(l => l.music).concat(data?.music ?? []);
    return [...new Map(songs.map(m => [m.id, m])).values()];
  }, [livers, data]);

  return {
    livers, music, candidates: data?.candidates ?? [], asOf: data?.asOf,
    loading: !data && !error, error,
    retry: () => { setError(false); setAttempt(n => n + 1); }
  };
}
export type CatalogState = ReturnType<typeof useCatalog>;
