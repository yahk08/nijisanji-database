import { useState } from 'react';
import { BookOpen, CalendarDays, Cake, Users, Heart } from 'lucide-react';
import { Img } from './shared';
import { formatDate, formatBirthdayField, str } from './format';
import type { Liver, Music, Visual, Event } from './types';
import type { CatalogState } from './catalog/useCatalog';
import type { Preferences } from './usePreferences';
import { Library } from './catalog/Library';
import { YoutubeFeed } from './YoutubeFeed';
import { History } from './History';
import { VisualGallery } from './VisualGallery';
import { CandidateGallery } from './catalog/CandidateGallery';
import { MusicList } from './MusicList';
import { ProfileLinks } from './ProfileLinks';
import { PortraitViewer } from './PortraitViewer';
const tabs = [{
  id: 'visual',
  label: 'ビジュアル'
}, {
  id: 'candidates',
  label: '衣装候補'
}, {
  id: 'music',
  label: '音楽'
}, {
  id: 'history',
  label: '活動履歴'
}] as const;

export type Detail = {
  tab: 'music';
  item: Music | null;
} | {
  tab: 'visual';
  item: Visual | null;
} | {
  tab: 'history';
  item: Event | null;
} | null;

export function Profile({
  liver,
  catalog,
  preferences,
  demo,
  online,
  youtubeError,
  detail,
  setDetail
}: {
  liver: Liver;
  catalog: CatalogState;
  preferences: Preferences;
  demo: boolean;
  online: boolean;
  youtubeError: string;
  detail: Detail;
  setDetail: (d: Detail) => void;
}) {
  const [portraitOpen, setPortraitOpen] = useState(false);
  const [tab, setTab] = useState<typeof tabs[number]['id']>('visual');
  const liverMusic = catalog.music.filter(m => m.participantIds.includes(liver.id));
  return <>
    <div className="profile-hero">
      <button className="portrait" onClick={() => setPortraitOpen(true)} disabled={!liver.portraitUrl} aria-label={`${liver.name}の全身画像を開く`}>
        <Img src={liver.portraitUrl} alt={liver.name} />
        <span className="portrait-hint">タップで全身・拡大</span>
      </button>
      <div className="profile-identity">
        <span className="eyebrow">LIVER PROFILE</span>
        <h1>{liver.name}</h1>
        <p>{str(liver.reading)}</p>
        {liver.englishName && <small>{liver.englishName}</small>}
        <div className="chip-row">
          <span className="chip">{liver.profileBranch || liver.branch}</span>
          {liver.group && <span className="chip">{liver.group}</span>}
        </div>
      </div>
    </div>
    <section className="section intro">
      <div className="section-heading"><h2>ライバー紹介</h2><BookOpen size={19} /></div>
      <p>{str(liver.introduction.value)}</p>
    </section>
    <div className="fact-grid">
      {[{
        label: '誕生日',
        value: formatBirthdayField(liver.birthday),
        icon: Cake,
        field: liver.birthday
      }, {
        label: 'デビュー日',
        value: formatDate(liver.debutDate.value),
        icon: CalendarDays,
        field: liver.debutDate
      }, {
        label: '身長',
        value: str(liver.height.value),
        icon: Users,
        field: liver.height
      }, {
        label: 'ファンマーク',
        value: str(liver.fanMark.value),
        icon: Heart,
        field: liver.fanMark
      }, {
        label: 'ファンネーム',
        value: str(liver.fanName?.value || liver.fields.flatMap(g => g.items).find(f => f.label === 'ファンネーム')?.data.value),
        icon: Users,
        field: liver.fanName
      }, {
        label: '同期ユニット',
        value: str(liver.syncUnit || liver.group),
        icon: Users,
        field: undefined
      }].map(f => <div className="fact" key={f.label}>
        <span><f.icon size={16} />{f.label}</span>
        <strong>{f.value}</strong>
      </div>)}
    </div>
    {(liver.imageColor || liver.imageColorSub) && <div className="color-row">
      {[["イメージカラー", liver.imageColor], ["イメージカラー（サブ）", liver.imageColorSub]].filter(([, v]) => v).map(([label, value]) => <span key={label}>
        <i style={{
          backgroundColor: value!
        }} />
        {label}：{value}
      </span>)}
    </div>}
    <ProfileLinks liver={liver} />
    {!!liver.hashtags?.length && <section className="section">
      <h2>ハッシュタグ</h2>
      <div className="chip-row">
        {liver.hashtags.map(t => <span className="chip" key={`${t.type}:${t.tag}`}>{t.type}：{t.tag}</span>)}
      </div>
    </section>}
    {portraitOpen && liver.portraitUrl && <PortraitViewer src={liver.portraitUrl} name={liver.name} onClose={() => setPortraitOpen(false)} />}
    <YoutubeFeed liver={liver} demo={demo} online={online} youtubeError={youtubeError} />
    <section className="section tabs-section">
      <div className="tabs" role="tablist" aria-label="ライバー詳細">
        {tabs.map(t => <button role="tab" aria-selected={tab === t.id} className={tab === t.id ? 'active' : ''} key={t.id} onClick={() => {
          setTab(t.id);
          setDetail(null);
        }}>
          {t.label}
        </button>)}
      </div>
      {tab === 'visual' && <VisualGallery liver={liver} preferences={preferences} visualDetail={detail?.tab === 'visual' ? detail.item : null} setVisualDetail={item => setDetail({
        tab: 'visual',
        item
      })} />}
      {tab === 'visual' && !detail?.item && <CandidateGallery liver={liver} candidates={catalog.candidates}/>}
      {tab === 'candidates' && <div className="tab-content"><Library catalog={catalog} person={liver.id} /></div>}
      {tab === 'music' && <MusicList person={liver.id} livers={catalog.livers} liverMusic={liverMusic} musicDetail={detail?.tab === 'music' ? detail.item : null} setMusicDetail={item => setDetail({
        tab: 'music',
        item
      })} />}
      {tab === 'history' && <History liver={liver} liverMusic={liverMusic} eventDetail={detail?.tab === 'history' ? detail.item : null} open={d => {
        if (d) setTab(d.tab);
        setDetail(d);
      }} />}
    </section>
  </>;
}
