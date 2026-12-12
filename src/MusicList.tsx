import { useMemo, useState } from 'react';
import { ArrowLeft, ArrowUpDown, ChevronDown, ExternalLink, Music2, Search } from 'lucide-react';
import type { Liver, Music } from './types';
import { dateSort, formatDate, validHttp } from './format';
import './catalog/music.css';

const categories = {
  all: 'すべて', cover: '歌ってみた', original: 'オリジナル曲', participation: '参加曲'
};
type Category = keyof typeof categories;
const services = { youtubeUrl: 'YouTube', spotifyUrl: 'Spotify', appleMusicUrl: 'Apple Music' };
type Service = keyof typeof services;
const serviceKeys = Object.keys(services) as Service[];
const normalize = (text: string) => text.normalize('NFKC').toLowerCase().replace(/[\s・_-]/g,'');
const pageSize = 24;

export function Artwork({song}: {song:Music}) {
  const [attempt,setAttempt] = useState(0);
  const src = song.thumbnailUrl;
  const fallback = src?.replace('https://i.ytimg.com/vi/', 'https://img.youtube.com/vi/')
    .replace('/hqdefault.jpg','/mqdefault.jpg');
  const image = attempt === 0 ? src : attempt === 1 && src !== fallback ? fallback : null;
  return <span className="song-art" aria-hidden="true">
    {image && validHttp(image)
      ? <img loading="lazy" decoding="async" width="320" height="180" src={image} alt=""
          onError={()=>setAttempt(n=>n+1)}/>
      : <Music2 size={24}/>}
  </span>;
}

function Details({song,names,person}: {song:Music;names:Map<string,string>;person?:string}) {
  return <div className="song-details">
    <div className="play-links">
      {serviceKeys.map(key=>validHttp(song[key]) &&
        <a key={key} href={song[key]!} target="_blank" rel="noreferrer">
          {services[key]}<ExternalLink size={13}/>
        </a>)}
    </div>
    <div className="credit-names">
      <strong>登録ライバー</strong>
      {song.participantIds.map(id=>id===person || !names.has(id)
        ? <span key={id}>{names.get(id) || '未登録'}</span>
        : <a key={id} href={'#/liver/'+id}>{names.get(id)}</a>)}
    </div>
    <p>{song.youtubeUrl ? 'YouTube公開日' : '配信日'}　{formatDate(song.date)}</p>
    {song.youtubeUrl && song.releaseDate && <p>音源の配信日　{formatDate(song.releaseDate)}</p>}
    {song.checkedAt && <p>調査日　{formatDate(song.checkedAt)}</p>}
    {song.fromWiki && <p>非公式Wikiの記録です。公開日や参加者は個別に照合していません。</p>}
    {song.sourceUrl && validHttp(song.sourceUrl) && <a className="song-source" target="_blank" rel="noreferrer" href={song.sourceUrl}>
      {song.fromWiki?'出典の非公式Wikiを見る':'公式の作品情報を見る'} <ExternalLink size={13}/>
    </a>}
  </div>;
}

type Props = {
  livers:Liver[]; songs:Music[]; person?:string; initial?:Category; loading?:boolean; failed?:boolean;
};

export function MusicBrowser({livers,songs,person,initial='all',loading,failed}:Props) {
  const [query,setQuery] = useState('');
  const [category,setCategory] = useState<Category>(initial);
  const [platform,setPlatform] = useState<Service|'all'>('all');
  const [oldest,setOldest] = useState(false);
  const [limit,setLimit] = useState(pageSize);
  const names = useMemo(()=>new Map(livers.map(l=>[l.id,l.name])),[livers]);
  const index = useMemo(()=>{
    const aliases = new Map(livers.map(l=>[l.id,[l.name,l.englishName,l.reading].join(' ')]));
    return songs.map(song=>({
      song, text:normalize([song.title,song.artist,...song.participantIds.map(id=>aliases.get(id))].join(' '))
    }));
  },[songs,livers]);
  const results = useMemo(()=>{
    const terms = query.trim().split(/\s+/).map(normalize);
    return index.filter(({song,text})=>
      (category==='all'||category===song.category) &&
      (platform==='all'||song[platform]) && terms.every(t=>text.includes(t))
    ).map(item=>item.song).sort((a,b)=>dateSort(a.date,b.date,oldest));
  },[index,category,platform,query,oldest]);

  return <section className="music-browser">
    {!person && <a className="small-back" href="#/home"><ArrowLeft size={16}/> ホームへ</a>}
    {person ? <h2>音楽作品</h2> : <h1>楽曲一覧</h1>}
    <p className="music-caption">曲をタップすると配信先と参加ライバーを確認できます。</p>
    <label className="search-field"><Search size={18}/>
      <input type="search" value={query} aria-label="楽曲検索" placeholder="曲名・ライバー名・ユニット名"
        onChange={e=>{setQuery(e.target.value);setLimit(pageSize);}}/>
    </label>
    <div className="music-tools">
      <select aria-label="楽曲の種類" value={category} onChange={e=>{setCategory(e.target.value as Category);setLimit(pageSize);}}>
        {Object.entries(categories).map(([key,label])=>
          <option key={key} value={key}>{key==='all'?'全ジャンル':label}</option>)}
      </select>
      <select aria-label="配信サービス" value={platform}
        onChange={e=>{setPlatform(e.target.value as Service|'all');setLimit(pageSize);}}>
        <option value="all">全サービス</option>
        {serviceKeys.map(key=><option value={key} key={key}>{services[key]}</option>)}
      </select>
    </div>
    <div className="record-count">
      <strong aria-live="polite">{results.length.toLocaleString('ja-JP')}件</strong>
      <button className="text-link" onClick={()=>setOldest(!oldest)}><ArrowUpDown size={14}/>{oldest?'古い順':'新しい順'}</button>
    </div>
    {results.slice(0,limit).map(song=><details key={song.id} className="song">
      <summary>
        <Artwork song={song}/>
        <span className="song-label">
          <small>{categories[song.category]}　{formatDate(song.date)}</small>
          <strong>{song.title}</strong>
          <span>{song.artist || song.participantIds.map(id=>names.get(id)).join('・')}</span>
        </span>
        <ChevronDown size={17}/>
      </summary>
      <Details song={song} names={names} person={person}/>
    </details>)}
    {results.length>limit && <button className="expand-button" onClick={()=>setLimit(n=>n+pageSize)}>さらに表示（残り{results.length-limit}件）</button>}
    {!results.length && !loading && !failed && <div className="empty-small">
      {songs.length ? '条件に合う曲はありません。' : category==='cover' ? '歌ってみたはまだ登録されていません。' : '楽曲はまだ登録されていません。'}
    </div>}
  </section>;
}

export function MusicList({livers,liverMusic,musicDetail,setMusicDetail,person}:{
  livers:Liver[]; liverMusic:Music[]; musicDetail:Music|null; setMusicDetail:(m:Music|null)=>void; person?:string;
}) {
  return <div className="tab-content">
    {musicDetail ? <>
      <button className="small-back" onClick={()=>setMusicDetail(null)}><ArrowLeft size={17}/>楽曲一覧へ</button>
      {musicDetail.thumbnailUrl && <div className="song-hero"><Artwork key={musicDetail.id} song={musicDetail}/></div>}
      <h3>{musicDetail.title}</h3>
      <Details song={musicDetail} names={new Map(livers.map(l=>[l.id,l.name]))} person={person}/>
    </> : <MusicBrowser livers={livers} songs={liverMusic} person={person}/>}
  </div>;
}
