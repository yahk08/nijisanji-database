import { ArrowRight, ChevronRight, ExternalLink, Search } from 'lucide-react';
import { Img } from './shared';
import { dateSort, formatDate } from './format';
import { CollectionLinks } from './catalog/Library';
import type { SiteData } from './useSiteData';
import type { Go } from './routing';
type Feed = Pick<SiteData, 'officialNews'>;

function NewsFeed({
  officialNews,
  events = false
}: Feed & {
  events?: boolean;
}) {
  const category = events ? 'event' : 'news';
  const items = officialNews?.news.filter(n => n.category === category).slice(0, 4) ?? [];
  return <section className="section">
    <div className="section-heading">
      <h2>{events ? 'イベント・ライブ' : '公式ニュース・お知らせ'}</h2>
      <a className="text-link" href={events ? 'https://www.nijisanji.jp/events' : 'https://www.nijisanji.jp/news'} target="_blank" rel="noreferrer">もっとみる</a>
    </div>
    {items.length ? <div className="news-feed">
      {items.map(n => <a className="news-feed-row" key={n.id} href={n.url} target="_blank" rel="noreferrer">
        <small>{n.displayDate || '掲載：' + formatDate(n.publishedAt?.slice(0, 10))}</small>
        <strong>{n.title}</strong>
        <ExternalLink size={15} />
      </a>)}
    </div> : <div className="empty-small">まだ情報が取得されていません。</div>}
  </section>;
}

export function HomePage({
  livers,
  officialNews,
  search,
  setSearch,
  go
}: Feed & {
  livers: SiteData['livers'];
  search: string;
  setSearch: (s: string) => void;
  go: Go;
}) {
  return <>
    <section className="section">
      <div className="section-heading"><h1>にじデータベース</h1></div>
      <p className="muted">{livers.length}人のプロフィールや活動情報を検索できます。</p>
      <form className="hero-search" onSubmit={e => {
        e.preventDefault();
        go('livers');
      }}>
        <Search size={20} />
        <input aria-label="ライバー検索" placeholder="ライバー名・グループ名で検索" value={search} onChange={e => setSearch(e.target.value)} />
        <button type="submit" aria-label="検索する"><ArrowRight size={19} /></button>
      </form>
    </section>
    <CollectionLinks />
    <NewsFeed officialNews={officialNews} />
    <NewsFeed officialNews={officialNews} events />
    <section className="section">
      <div className="section-heading">
        <h2>新人・新規デビュー</h2>
        <button className="text-link" onClick={() => go('livers')}>もっと見る <ChevronRight size={16} />
        </button>
      </div>
      {livers.length ? <div className="birthday-row">
        {livers.filter(l => !!l.debutDate.value).sort((a, b) => dateSort(a.debutDate.value, b.debutDate.value, false)).slice(0, 5).map(l => <button key={l.id} className="birthday-card" onClick={() => go('profile', l.id)}>
          <div className="avatar"><Img src={l.faceIconUrl} alt={l.name} /></div>
          <strong>{l.name}</strong>
          <span>{formatDate(l.debutDate.value)}</span>
        </button>)}
      </div> : <div className="empty-small">確認済みのデビュー日データはありません。</div>}
    </section>
  </>;
}
