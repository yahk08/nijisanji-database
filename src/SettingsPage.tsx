import { Moon, Sun } from 'lucide-react';
import type { Preferences } from './usePreferences';
import type { LiverIndex } from './types';
import { formatTime } from './format';

export function SettingsPage({
  dataset,
  theme,
  setTheme
}: Pick<Preferences, 'theme' | 'setTheme'> & {
  dataset: LiverIndex;
}) {
  return <>
    <div className="page-heading">
      <span className="eyebrow">PREFERENCES</span>
      <h1>設定</h1>
      <p>表示方法やデータの状態を確認できます。</p>
    </div>
    <div className="setting-card">
      <h2>外観</h2>
      <div className="setting-row">
        <div><strong>表示テーマ</strong><small>設定はこの端末に保存されます</small></div>
        <div className="theme-toggle">
          <button className={theme === 'light' ? 'active' : ''} onClick={() => setTheme('light')}>
            <Sun size={16} /> ライト</button>
          <button className={theme === 'dark' ? 'active' : ''} onClick={() => setTheme('dark')}>
            <Moon size={16} /> ダーク</button>
          <button className={theme === 'system' ? 'active' : ''} onClick={() => setTheme('system')}>自動</button>
        </div>
      </div>
    </div>
    <div className="setting-card">
      <h2>データ更新</h2>
      <div className="setting-row"><span>プロフィール情報</span><small>必要なときにJSONを編集</small></div>
      <div className="setting-row"><span>YouTube新着</span><small>12時間ごと（APIキー設定後）</small></div>
      <div className="setting-row"><span>ライブ状態</span><small>30分ごと（取得済み配信）</small></div>
      <div className="setting-row">
        <span>一覧データ最終更新</span>
        <small>{formatTime(dataset.generatedAt)}</small>
      </div>
      <div className="notice">プロフィールは出典の確認時点の情報です。YouTube自動更新には管理者のAPIキー設定が必要です。配信枠の検索は順番に実施するため全配信を網羅しません。</div>
      <button className="outline-button" onClick={() => window.location.reload()}>公開済みデータを再確認する</button>
    </div>
    <div className="setting-card">
      <h2>iPhoneで使う</h2>
      <p>Safariの共有メニューから「ホーム画面に追加」を選択してください。一度開いた後は、保存済みのプロフィールをオフラインでも確認できます。動画・Xへのアクセスには通信が必要です。</p>
    </div>
    <div className="setting-card">
      <h2>このサイトについて</h2>
      <p>にじさんじデータベース（NIJI DB）</p>
      <p className="muted">非公式・個人制作のファン向けデータベースです。ANYCOLOR株式会社および「にじさんじ」公式とは関係ありません。</p>
    </div>
  </>;
}
