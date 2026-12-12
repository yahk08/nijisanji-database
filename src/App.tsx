import { useEffect, useState } from 'react';
import { ArrowLeft, Heart, Sun, Moon, Home, Users, Settings, Info, Layers3 } from 'lucide-react';
import { useSiteData } from './useSiteData';
import { usePreferences } from './usePreferences';
import { HomePage } from './HomePage';
import { Directory, useDirectory } from './Directory';
import { Profile, type Detail } from './Profile';
import { SettingsPage } from './SettingsPage';
import { readRoute, routeFor, type Page } from './routing';
import { Library } from './catalog/Library';
import { useCatalog } from './catalog/useCatalog';

const navItems = [{
  page: 'home' as Page,
  label: 'ホーム',
  icon: Home
}, {
  page: 'livers' as Page,
  label: 'ライバー',
  icon: Users
}, {
  page: 'settings' as Page,
  label: '設定',
  icon: Settings
}];

export default function App() {
  const [route, setRoute] = useState(readRoute);
  const [search, setSearch] = useState('');
  const [listScroll, setListScroll] = useState(0);
  const [detail, setDetail] = useState<Detail>(null);
  const [previous, setPrevious] = useState<Page>('livers');
  const {
    dataset,
    online,
    youtubeError,
    loadError,
    officialNews,
    roster,
    livers: people
  } = useSiteData();
  const preferences = usePreferences(dataset, route.id);
  const {
    favoriteIds,
    toggleFavorite,
    dark,
    theme,
    setTheme
  } = preferences;
  const directory = useDirectory(search, people, roster);
  const showLibrary = route.page === 'outfits' || route.page === 'music' || route.page === 'covers';
  const keepLibrary = route.page === 'profile' && (previous === 'outfits' || previous === 'music' || previous === 'covers');
  const libraryPage = keepLibrary ? previous : route.page;
  const needsCatalog = showLibrary || route.page === 'profile';
  const catalog = useCatalog(needsCatalog, people);
  const {
    livers
  } = catalog;
  const liver = livers.find(l => l.id === route.id);
  const demo = dataset?.demo ?? false;
  const go = (page: Page, id?: string) => {
    location.hash = routeFor(page, id);
  };
  useEffect(() => {
    const listen = () => {
      const next = readRoute();
      if (next.page === 'profile' && route.page !== 'profile') {
        setPrevious(route.page);
        setListScroll(window.scrollY);
      }
      setDetail(null);
      setRoute(next);
      requestAnimationFrame(() => window.scrollTo({
        top: route.page === 'profile' && next.page === previous ? listScroll : 0,
        behavior: 'instant'
      }));
    };
    window.addEventListener('hashchange', listen);
    return () => window.removeEventListener('hashchange', listen);
  }, [route.page, previous, listScroll]);
  const backDetail = () => detail?.item ? setDetail(null) : go(previous);
  return <div className="app-shell">
    <header className="topbar">
      <div className="topbar-inner">
        {route.page === 'profile' ? <button className="icon-button" aria-label="戻る" onClick={backDetail}>
          <ArrowLeft size={22} />
        </button> : <div className="brand-mark">
          <span className="brand-symbol">N</span>
          <div><strong>にじさんじ DB</strong><small>NIJISANJI DATABASE</small></div>
        </div>}
        {route.page === 'profile' && <>
          <strong className="header-name">{liver?.name || 'ライバー'}</strong>
          {liver && <button className="icon-button" aria-label="お気に入り切替" onClick={() => toggleFavorite(liver.id)}>
            <Heart fill={favoriteIds.includes(liver.id) ? 'currentColor' : 'none'} size={20} />
          </button>}
        </>}
        <button className="icon-button" onClick={() => setTheme(dark ? 'light' : 'dark')} aria-label={dark ? 'ライトモードにする' : 'ダークモードにする'}>
          {dark ? <Sun size={21} /> : <Moon size={21} />}
        </button>
      </div>
    </header>
    <main className="content">
      {demo && <div className="demo-ribbon"><Info size={15} /> デモ情報が含まれています</div>}
      {!online && <div className="notice warning">オフライン：保存済みの情報を表示しています。</div>}
      {loadError && <div className="notice warning">{loadError}</div>}
      {!dataset && !loadError && <div className="empty">
        <Layers3 size={34} />
        <h2>データを読み込んでいます</h2>
        <p>初回アクセス時は少し時間がかかることがあります。</p>
      </div>}
      {needsCatalog && catalog.error && <div className="notice warning">衣装・楽曲の追加データを取得できません。<button className="text-link" onClick={catalog.retry}>再読み込み</button>
      </div>}
      {needsCatalog && catalog.loading && <p role="status">衣装と楽曲を読み込んでいます…</p>}
      {dataset && route.page === 'home' && <HomePage {...{
        livers,
        officialNews,
        search,
        setSearch,
        go
      }} />}
      {dataset && route.page === 'livers' && <Directory state={directory} {...{
        livers,
        go,
        search,
        setSearch,
        favoriteIds
      }} />}
      {dataset && route.page === 'settings' && <SettingsPage {...{
        dataset,
        theme,
        setTheme
      }} />}
      {dataset && (showLibrary || keepLibrary) && <div hidden={keepLibrary}><Library key={libraryPage} catalog={catalog} musicPage={libraryPage === 'music'} covers={libraryPage === 'covers'} /></div>}
      {dataset && route.page === 'profile' && (liver ? <Profile key={liver.id} {...{
        liver,
        catalog,
        preferences,
        online,
        demo,
        youtubeError,
        detail,
        setDetail
      }} /> : <div className="empty">
        <p>該当するライバーは見つかりません。</p>
        <button className="outline-button" onClick={() => go('livers')}>ライバー一覧へ</button>
      </div>)}
    </main>
    <nav className="bottom-nav" style={{
      display: route.page === 'profile' ? 'none' : undefined
    }} aria-label="メインナビゲーション">
      <div>
        {navItems.map(item => <button key={item.page} className={showLibrary && item.page === 'home' || route.page === item.page || route.page === 'profile' && item.page === 'livers' ? 'active' : ''} onClick={() => go(item.page)}>
          <item.icon size={22} />
          <span>{item.label}</span>
        </button>)}
      </div>
    </nav>
  </div>;
}
