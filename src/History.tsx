import { useState } from 'react';
import { ArrowLeft, ChevronRight, Music2, CalendarDays, Image as ImageIcon } from 'lucide-react';
import { Artwork } from './MusicList';
import { formatDate, dateSort } from './format';
import type { Liver, Music, Event } from './types';
import type { Detail } from './Profile';
const eventLabels: Record<string, string> = {
  visual: 'ビジュアル',
  music: '音楽',
  event: 'イベント',
  milestone: '記念・達成',
  other: 'その他'
};

export function History({
  liver,
  liverMusic,
  eventDetail,
  open
}: {
  liver: Liver;
  liverMusic: Music[];
  eventDetail: Event | null;
  open: (detail: Detail) => void;
}) {
  const [historyYear, setHistoryYear] = useState('all');
  const [historyCategory, setHistoryCategory] = useState('all');
  const [historyNewest, setHistoryNewest] = useState(true);
  const eventRecords: {id:string;date:string|null;title:string;category:string;target:string;song?:Music}[] = liver ? [...(liver.debutDate.value ? [{
    id: 'debut',
    date: liver.debutDate.value,
    title: 'デビュー',
    category: 'milestone',
    target: 'profile'
  }] : []), ...liver.visuals.filter(v => !v.kind?.startsWith('衣装候補')).map(v => ({
    id: `visual:${v.id}`,
    date: v.date,
    title: v.title,
    category: 'visual',
    target: v.id
  })), ...liverMusic.map(m => ({
    id: `music:${m.id}`,
    date: m.date,
    title: m.title,
    category: 'music',
    song: m,
    target: m.id
  })), ...liver.events.map(e => ({
    id: `event:${e.id}`,
    date: e.date,
    title: e.title,
    category: e.category,
    target: e.id
  }))] : [];
  const timeline = eventRecords.filter(e => (historyYear === 'all' || e.date?.startsWith(historyYear)) && (historyCategory === 'all' || e.category === historyCategory)).sort((a, b) => dateSort(a.date, b.date, !historyNewest));
  const activityYears = Array.from(new Set(eventRecords.map(e => e.date?.slice(0, 4)).filter((v): v is string => !!v))).sort().reverse();
  return <div className="tab-content">
    <h2>活動履歴</h2>
    {eventDetail ? <>
      <button className="small-back" onClick={() => open(null)}>
        <ArrowLeft size={17} /> 履歴へ戻る</button>
      <h3>{eventDetail.title}</h3>
      <p>{formatDate(eventDetail.date)}</p>
      <p>{eventDetail.description || '詳細は未登録です。'}</p>
    </> : <>
      <div className="filter-row">
        <label>年<select value={historyYear} onChange={e => setHistoryYear(e.target.value)}>
          <option value="all">すべて</option>
          {activityYears.map(y => <option key={y} value={y}>{y}年</option>)}
        </select>
        </label>
        <label>カテゴリ<select value={historyCategory} onChange={e => setHistoryCategory(e.target.value)}>
          <option value="all">すべて</option>
          {Object.entries(eventLabels).map(([id, title]) => <option key={id} value={id}>{title}</option>)}
        </select>
        </label>
      </div>
      <label className="sort-row">表示順<select value={historyNewest ? 'new' : 'old'} onChange={e => setHistoryNewest(e.target.value === 'new')}>
        <option value="new">日付順（降順）</option>
        <option value="old">日付順（昇順）</option>
      </select>
      </label>
      <div className="timeline">
        {timeline.map(e => <button className="timeline-entry" key={e.id} onClick={() => {
          if (e.category === 'visual') open({
            tab: 'visual',
            item: liver.visuals.find(v => v.id === e.target) ?? null
          }); else if (e.category === 'music') open({
            tab: 'music',
            item: e.song ?? null
          }); else if (e.id.startsWith('event:')) open({
            tab: 'history',
            item: liver.events.find(ev => ev.id === e.target) ?? null
          }); else window.scrollTo({
            top: 0
          });
        }}>
          {e.song?.thumbnailUrl ? <div className="timeline-thumbnail">
            <Artwork song={e.song}/>
          </div> : <div className="timeline-icon">
            {e.category === 'music' ? <Music2 size={19} /> : e.category === 'visual' ? <ImageIcon size={19} /> : <CalendarDays size={19} />}
          </div>}
          <div>
            <small>{formatDate(e.date)}</small>
            <strong>{e.title}</strong>
            <span className="chip">{eventLabels[e.category] || '活動'}</span>
          </div>
          <ChevronRight size={16} />
        </button>)}
      </div>
      {!timeline.length && <div className="empty-small">該当する活動履歴はありません。</div>}
    </>}
  </div>;
}
