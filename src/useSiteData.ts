import { useEffect, useState, useMemo } from 'react';
import type { Liver, LiverIndex } from './types';
const ASSET_BASE = import.meta.env.BASE_URL;

export function useSiteData() {
  const [dataset, setDataset] = useState<LiverIndex | null>(null);
  const [officialNews, setOfficialNews] = useState<{
    checkedAt: string | null;
    news: {
      id: string;
      title: string;
      url: string;
      publishedAt: string | null;
      category: 'news' | 'event';
      displayDate?: string;
    }[];
  } | null>(null);
  useEffect(() => {
    fetch(`${ASSET_BASE}data/official-news.json`, {
      cache: 'no-cache'
    }).then(r => r.ok ? r.json() : Promise.reject()).then(d => {
      if (d.schemaVersion === 1 && Array.isArray(d.news)) setOfficialNews(d);
    }).catch(() => { });
  }, []);
  const [loadError, setLoadError] = useState('');
  const [youtubeData, setYoutubeData] = useState<Record<string, Liver['youtube']>>({});
  const [youtubeError, setYoutubeError] = useState('');
  const [online, setOnline] = useState(navigator.onLine);
  useEffect(() => {
    const update = () => setOnline(navigator.onLine);
    window.addEventListener('online', update);
    window.addEventListener('offline', update);
    const refresh = () => fetch(`${ASSET_BASE}data/youtube.json`, {
      cache: 'no-cache'
    }).then(r => {
      if (!r.ok) throw Error();
      return r.json();
    }).then(data => {
      if (data.schemaVersion !== 1 || !data.livers) throw Error();
      setYoutubeData(data.livers);
      setYoutubeError(data.lastError ? 'YouTubeの自動更新に失敗しています。最終確認時点の情報を表示します。' : '');
    }).catch(() => setYoutubeError('YouTubeの最新データを取得できません。'));
    refresh();
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') refresh();
    }, 300000);
    return () => {
      clearInterval(timer);
      window.removeEventListener('online', update);
      window.removeEventListener('offline', update);
    };
  }, []);
  const [roster, setRoster] = useState<{
    name: string;
    status: string;
  }[]>([]);
  useEffect(() => {
    fetch(`${ASSET_BASE}data/roster-candidates.json`, {
      cache: 'no-cache'
    }).then(r => r.ok ? r.json() : Promise.reject()).then(data => setRoster(Array.isArray(data.candidates) ? data.candidates : [])).catch(() => { });
  }, []);
  useEffect(() => {
    let live = true;
    const key = 'niji-db-list-v2';
    try {
      const cache = localStorage.getItem(key);
      if (cache) {
        const parsed = JSON.parse(cache) as LiverIndex;
        if (live) setDataset(parsed);
      }
    } catch {/* ignore cache errors */ }
    fetch(`${ASSET_BASE}data/generated/index.json`, {
      cache: 'no-cache'
    }).then(async r => {
      if (!r.ok) throw Error(`HTTP ${r.status}`);
      return r.json() as Promise<LiverIndex>;
    }).then(data => {
      if (!Array.isArray(data.livers)) throw Error('データの形式が不正です');
      if (live) {
        setDataset(data);
        setLoadError('');
      }
      try {
        localStorage.setItem(key, JSON.stringify(data));
      } catch {/* quota */ }
    }).catch(() => {
      if (live) setLoadError('最新データを取得できませんでした。保存済みの情報があれば表示しています。');
    });
    return () => {
      live = false;
    };
  }, []);
  const livers = useMemo(() => dataset?.livers.filter(l => l.status === 'active').map(l => ({
    ...l,
    youtube: youtubeData[l.id] || l.youtube
  })) || [], [dataset, youtubeData]);
  return {
    dataset,
    livers,
    officialNews,
    roster,
    online,
    youtubeError,
    loadError
  };
}

export type SiteData = ReturnType<typeof useSiteData>;
