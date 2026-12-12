import { useState } from 'react';
import { ArrowLeft, ChevronRight, ExternalLink, Search, Shirt, Mic2 } from 'lucide-react';
import { dateSort, formatDate, validHttp } from '../format';
import type { Candidate, CatalogState } from './useCatalog';
import './library.css';
import { MusicBrowser } from '../MusicList';
import { Img } from '../shared';

export function CollectionLinks() {
  return <div className="collection-links">
    <a href="#/outfits" aria-label="衣装一覧"><Shirt/><strong>衣装一覧</strong><ChevronRight/></a>
    <a href="#/music" aria-label="楽曲一覧"><Mic2/><span><strong>楽曲一覧</strong><small>歌ってみた・オリジナル</small></span><ChevronRight/></a>
  </div>;
}

function Reference({url, title}: {url: string; title: string}) {
  return validHttp(url) ? <a href={url} target="_blank" rel="noreferrer">
    {title} <ExternalLink size={13}/>
  </a> : null;
}

const matchLabels = {name_match:'投稿者名一致', other:'別名義', unverified:'投稿者未照合'};

function fullBodyImages(item: Candidate) {
  return item.images.filter(({title, url}) =>
    title.includes('全身画像') &&
    /^https:\/\/images\.microcms-assets\.io\/[^?#]+\.(?:png|jpe?g|webp)(?:\?|$)/i.test(url)
  );
}

function OutfitImage({url, title}: {url: string; title: string}) {
  return <figure className="outfit-preview">
    <a href={url} target="_blank" rel="noreferrer">
      <Img kind="visual" src={url} alt={title}/>
    </a>
    <figcaption>{title}</figcaption>
  </figure>;
}

function Sources({item}: {item: Candidate}) {
  return <>
    {fullBodyImages(item).map(({url}, i) => <OutfitImage key={i} url={url} title="全身画像候補（構図・衣装との対応は未確認）"/>)}
    <div className="record-links">
    {item.urls.map((v,i) => <Reference key={i} url={v.url} title={v.title + '（' + matchLabels[v.match] + '）'}/>)}
    {item.images.map((v,i) => <Reference key={i} url={v.url} title={v.title}/>)}
    {item.other && <Reference url={item.other} title="関連資料"/>}
    <Reference url={item.source} title="出典を確認"/>
    </div>
  </>;
}

type Row = {
  id: string;
  title: string;
  date: string | null;
  people: string[];
  category: string;
  model?: string;
  url?: string | null;
  source?: string | null;
  image?: string | null;
  candidate?: Candidate;
};

const normalize = (text: string) => text.normalize('NFKC').toLowerCase().trim();

export function Library({catalog, covers = false, musicPage = false, person}: {
  catalog: CatalogState; covers?: boolean; musicPage?: boolean; person?: string;
}) {
  if (musicPage || covers) return <MusicBrowser livers={catalog.livers} songs={catalog.music}
    initial={covers ? 'cover' : 'all'} loading={catalog.loading} failed={catalog.error}/>;
  return <Outfits catalog={catalog} person={person}/>;
}

function Outfits({catalog, person}: {
  catalog: CatalogState; person?: string;
}) {
  const [query, setQuery] = useState('');
  const [model, setModel] = useState('');
  const [kind, setKind] = useState('');
  const [oldest, setOldest] = useState(false);
  const [limit, setLimit] = useState(30);
  const [registered, setRegistered] = useState(false);
  const [hasImage, setHasImage] = useState(false);
  const [hasVideo, setHasVideo] = useState(false);
  const {livers, candidates, asOf} = catalog;
  const names = new Map(livers.map(p => [p.id, p.name]));
  const rows: Row[] = registered ? livers.flatMap(p => p.visuals.map(v => ({
    id: p.id + ':' + v.id, title: v.title, date: v.date, people: [p.id], model: v.category,
    category: v.kind?.startsWith('衣装候補') ? '分類未確認' : v.kind || '衣装', url: v.revealUrl, source: v.sourceUrl, image: v.imageUrl
  }))) : candidates.filter(c => !person || c.liverId === person).map(c => ({
    ...c, people: [c.liverId], category: c.kind, candidate: c
  }));
  const terms = normalize(query).split(/\s+/).filter(Boolean);
  const results = rows.filter(row => {
    if ((model && model !== row.model) || (kind && kind !== row.category)) return false;
    if (hasImage && !(row.candidate ? fullBodyImages(row.candidate).length : row.image)) return false;
    if (hasVideo && !(row.candidate ? row.candidate.urls.length : row.url)) return false;
    const target = normalize([row.title, ...row.people.map(id => names.get(id))].join(' '));
    return terms.every(t => target.includes(t));
  }).sort((a,b) => dateSort(a.date,b.date,oldest));

  return <section className="library">
    {!person && <a className="small-back" href="#/home"><ArrowLeft size={17}/>ホームへ</a>}
    {person ? <h2>衣装候補</h2> : <h1>衣装一覧</h1>}
    {!person && <div className="filter-pills">
      {['調査候補','登録済み'].map((name,i) => <button key={name}
        className={registered === !!i ? 'active' : ''} aria-pressed={registered === !!i}
        onClick={() => {setRegistered(!!i); setKind(''); setLimit(30);}}>{name}</button>)}
    </div>}
    {!registered && <p className="muted">
      {asOf && formatDate(asOf) + ' 調査。'}非公式Wikiをもとにした候補です。共同配信や再披露を含み、日付や画像との対応は未確認です。
    </p>}
    {registered && <p className="muted">既存の画像には、分類や公開日が未確認の候補も含まれます。</p>}
    <label className="search-field"><Search size={18}/>
      <input type="search" aria-label="一覧を検索" placeholder={person ? '衣装名で検索' : '衣装名・ライバー名で検索'}
        value={query} onChange={e => {setQuery(e.target.value); setLimit(30);}}/>
    </label>
    <div className="filter-row">
      <label>モデル<select value={model} onChange={e=>{setModel(e.target.value);setLimit(30);}}>
        <option value="">すべて</option><option>2D</option><option>3D</option>
      </select></label>
      <label><input type="checkbox" checked={hasImage} onChange={e=>{setHasImage(e.target.checked);setLimit(30);}}/> {registered ? '画像あり' : '全身画像候補あり'}</label>
      <label><input type="checkbox" checked={hasVideo} onChange={e=>{setHasVideo(e.target.checked);setLimit(30);}}/> {registered ? 'お披露目動画あり' : '関連動画あり'}</label>
      <label>種類<select value={kind} onChange={e=>{setKind(e.target.value);setLimit(30);}}>
        <option value="">すべて</option>
        {[...new Set(rows.map(r=>r.category))].map(k=><option key={k}>{k}</option>)}
      </select></label>
    </div>
    <div className="record-count">
      <strong>{results.length.toLocaleString('ja-JP')}件</strong>
      <button className="text-link" onClick={()=>setOldest(!oldest)}>{oldest?'古い順 ↑':'新しい順 ↓'}</button>
    </div>
    {results.slice(0,limit).map(r => <details key={r.id} className="record">
      <summary>
        <span><small>{formatDate(r.date)}{r.model && ' ・ ' + r.model + ' ・ ' + r.category}</small>
          <strong>{r.title}</strong>
          {!person && <span>{r.people.map(id=>names.get(id) || '未登録').join('・')}</span>}
        </span><ChevronRight size={18}/>
      </summary>
      {r.candidate ? <Sources item={r.candidate}/> : <>
        {r.image && validHttp(r.image) && <OutfitImage url={r.image} title={r.title}/>}
        <div className="record-links">
        {r.url && <Reference url={r.url} title="お披露目動画"/>}
        {r.source && <Reference url={r.source} title="出典"/>}
        {r.image && <Reference url={r.image} title="画像を開く"/>}
        </div>
      </>}
      {!person && <div className="record-links">{r.people.map(id=>names.has(id) &&
        <a key={id} href={'#/liver/' + id}>{names.get(id)}のページへ</a>)}</div>}
    </details>)}
    {results.length > limit && <button className="expand-button" onClick={()=>setLimit(n=>n+30)}>さらに表示</button>}
    {!results.length && !catalog.loading && !catalog.error && <p className="empty-small">
      {rows.length ? '条件に合う記録がありません。' : '該当する記録はありません。'}
    </p>}
  </section>;
}
