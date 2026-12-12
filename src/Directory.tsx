import { useState, useMemo } from 'react';
import { Search, Menu, List, ChevronRight, Users, ExternalLink } from 'lucide-react';
import { Img } from './shared';
import { dateSort, formatDate, str } from './format';
import type { Go } from './routing';
import type { SiteData } from './useSiteData';
import type { Liver } from './types';

export function useDirectory(search: string, livers: Liver[], roster: SiteData['roster']) {
  const [randomOrder, setRandomOrder] = useState<string[]>([]);
  const [candidateLimit, setCandidateLimit] = useState(20);
  const [branch, setBranch] = useState('all');
  const [year, setYear] = useState('all');
  const [sort, setSort] = useState<'debut-asc' | 'debut-desc' | 'name-asc' | 'name-desc' | 'random'>('debut-asc');
  const [layout, setLayout] = useState<'cards' | 'list'>('cards');
  const branches = Array.from(new Set(livers.map(l => l.profileBranch || l.branch))).sort();
  const years = Array.from(new Set(livers.map(l => l.debutDate.value?.slice(0, 4)).filter((v): v is string => !!v))).sort();
  const filtered = useMemo(() => livers.filter(l => {
    const query = search.trim().toLocaleLowerCase('ja-JP');
    return (!query || [l.name, l.reading, l.englishName, l.group].some(v => v?.toLocaleLowerCase('ja-JP').includes(query))) && (branch === 'all' || (l.profileBranch || l.branch) === branch) && (year === 'all' || l.debutDate.value?.startsWith(year));
  }).sort((a, b) => sort === 'random' ? randomOrder.indexOf(a.id) - randomOrder.indexOf(b.id) : sort.startsWith('name') ? (sort === 'name-asc' ? 1 : -1) * (a.reading || a.name).localeCompare(b.reading || b.name, 'ja') : dateSort(a.debutDate.value, b.debutDate.value, sort === 'debut-asc')), [livers, search, branch, year, sort, randomOrder]);
  const pendingRoster = roster.filter(item => item.status !== 'verified' && item.name.includes(search.trim()));
  const reshuffle = () => {
    const next = livers.map(l => l.id);
    for (let i = next.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [next[i], next[j]] = [next[j], next[i]];
    }
    setRandomOrder(next);
  };
  return {
    candidateLimit,
    setCandidateLimit,
    branch,
    setBranch,
    year,
    setYear,
    sort,
    setSort,
    layout,
    setLayout,
    branches,
    years,
    filtered,
    pendingRoster,
    reshuffle,
    randomOrder
  };
}

export function Directory({
  state,
  livers,
  go,
  search,
  setSearch,
  favoriteIds
}: {
  state: ReturnType<typeof useDirectory>;
  livers: Liver[];
  go: Go;
  search: string;
  setSearch: (s: string) => void;
  favoriteIds: string[];
}) {
  const {
    candidateLimit,
    setCandidateLimit,
    branch,
    setBranch,
    year,
    setYear,
    sort,
    setSort,
    layout,
    setLayout,
    branches,
    years,
    filtered,
    pendingRoster,
    reshuffle,
    randomOrder
  } = state;
  return <>
    <div className="page-heading">
      <span className="eyebrow">LIVER DIRECTORY</span>
      <h1>タレント一覧</h1>
      <p>名前やデビュー年からライバーを探せます。</p>
    </div>
    <label className="search-field">
      <Search size={19} />
      <input placeholder="ライバー名・グループ名を検索" value={search} onChange={e => setSearch(e.target.value)} />
    </label>
    <div className="filter-row">
      <label>所属<select value={branch} onChange={e => setBranch(e.target.value)}>
        <option value="all">すべて</option>
        {branches.map(b => <option key={b} value={b}>{b}</option>)}
      </select>
      </label>
      <label>デビュー年<select value={year} onChange={e => setYear(e.target.value)}>
        <option value="all">すべて</option>
        {years.map(y => <option key={y} value={y}>{y}年</option>)}
      </select>
      </label>
    </div>
    {favoriteIds.length > 0 && <section className="section">
      <div className="section-heading"><h2>お気に入り</h2></div>
      <div className="birthday-row">
        {livers.filter(l => favoriteIds.includes(l.id)).map(l => <button key={l.id} className="birthday-card" onClick={() => go('profile', l.id)}>
          <div className="avatar"><Img src={l.faceIconUrl} alt={l.name} /></div>
          <strong>{l.name}</strong>
        </button>)}
      </div>
    </section>}
    <div className="list-controls">
      <span>{filtered.length}人を表示</span>
      <div className="toggle">
        <button className={layout === 'cards' ? 'selected' : ''} onClick={() => setLayout('cards')} aria-label="カード表示">
          <Menu size={18} />
        </button>
        <button className={layout === 'list' ? 'selected' : ''} onClick={() => setLayout('list')} aria-label="リスト表示">
          <List size={18} />
        </button>
      </div>
    </div>
    <label className="sort-row">並び順 <select value={sort} onChange={e => {
      if (e.target.value === 'random' && !randomOrder.length) reshuffle();
      setSort(e.target.value as typeof sort);
    }}>
      <option value="debut-asc">デビュー順（昇順）</option>
      <option value="debut-desc">デビュー順（降順）</option>
      <option value="name-asc">名前順（昇順）</option>
      <option value="name-desc">名前順（降順）</option>
      <option value="random">ランダム</option>
    </select>
    </label>
    {sort === 'random' && <button className="outline-button" onClick={reshuffle}>再シャッフル</button>}
    {filtered.length ? layout === 'cards' ? <div className="liver-cards">
      {filtered.map(l => <LiverCard key={l.id} liver={l} onClick={() => go('profile', l.id)} />)}
    </div> : <div className="list-stack">
      {filtered.map(l => <button key={l.id} className="liver-list-row" onClick={() => go('profile', l.id)}>
        <div className="avatar">
          {l.faceIconUrl ? <Img src={l.faceIconUrl} alt={l.name} /> : <Users size={22} />}
        </div>
        <div>
          <strong>{l.name}</strong>
          <small>{str(l.group)} · {formatDate(l.debutDate.value)} · {str(l.fanMark.value)}</small>
        </div>
        <ChevronRight size={18} />
      </button>)}
    </div> : <div className="empty">
      <Search size={28} />
      <p>該当するライバーがいません</p>
      <button className="outline-button" onClick={() => {
        setSearch('');
        setBranch('all');
        setYear('all');
      }}>条件をリセット</button>
    </div>}
    {pendingRoster.length > 0 && <section className="section">
      <div className="section-heading"><h2>公式ストア掲載・個別プロフィール確認中</h2></div>
      <p className="muted">公式ストアの掲載名から作った照合候補です。ここに表示される名前は、現役所属や個別プロフィールURL・デビュー日まで確認済みという意味ではありません。</p>
      <div className="candidate-grid">
        {pendingRoster.slice(0, candidateLimit).map(c => <div key={c.name} className="candidate-row"><span>{c.name}</span><small>未照合</small></div>)}
      </div>
      {pendingRoster.length > candidateLimit && <button className="expand-button" onClick={() => setCandidateLimit(v => v + 20)}>もっと見る（残り{pendingRoster.length - candidateLimit}人）</button>}
      <a className="outline-button" href="https://shop.nijisanji.jp/search/artist?cgid=nijisanji" target="_blank" rel="noreferrer">公式ストア掲載元を確認 <ExternalLink size={15} />
      </a>
    </section>}
  </>;
}

function LiverCard({
  liver,
  onClick
}: {
  liver: Liver;
  onClick: () => void;
}) {
  return <button className="liver-card face-card" onClick={onClick} aria-label={`${liver.name}のプロフィール`} title={liver.name}>
    <div className="liver-card-media"><Img src={liver.faceIconUrl} alt={liver.name} /></div>
  </button>;
}
