import { useState } from 'react';
import { Youtube, ExternalLink, ChevronUp, ChevronDown } from 'lucide-react';
import type { Liver, Video } from './types';
import { ButtonLink, Img } from './shared';
import { dateSort, formatTime, validHttp } from './format';
const videoLabels: Record<Video['status'], string> = {
  live: '配信中',
  upcoming: '配信予定',
  archive: 'アーカイブ',
  video: '動画',
  short: 'Shorts'
};

export function YoutubeFeed({
  liver,
  online,
  youtubeError,
  demo
}: {
  liver: Liver;
  online: boolean;
  youtubeError: string;
  demo: boolean;
}) {
  const [videoExpand, setVideoExpand] = useState(false);
  const youtubeStale = !online || !liver?.youtube.stateCheckedAt || Date.now() - Date.parse(liver.youtube.stateCheckedAt) > 60 * 60 * 1000;
  const videos = liver?.youtube.videos.filter(v => !v.checkedAt || Date.now() - Date.parse(v.checkedAt) < 29 * 86400000).slice().sort((a, b) => {
    const rank = (v: Video) => v.status === 'live' ? 0 : v.status === 'upcoming' ? 1 : 2;
    return rank(a) - rank(b) || (a.status === 'upcoming' && b.status === 'upcoming' ? dateSort(a.scheduledStartAt || null, b.scheduledStartAt || null, true) : dateSort(a.publishedAt, b.publishedAt, false));
  }).slice(0, 5) || [];
  return <section className="section youtube-section">
    <div className="section-heading">
      <h2><Youtube size={23} /> YouTube最新情報</h2>
      <span className="small-hint">最大5件</span>
    </div>
    <p className="update-hint">動画の最終取得：{formatTime(liver.youtube.fetchedAt)}　/　配信状態の確認：{formatTime(liver.youtube.stateCheckedAt)}
    </p>
    {youtubeError && <p className="notice warning">{youtubeError}</p>}
    {youtubeStale && liver.youtube.stateCheckedAt && <p className="notice warning">保存された配信状態です。現在の状態はYouTubeで確認してください。</p>}
    <p className="small-hint">新着は12時間、取得済み配信の状態は30分ごとの更新対象です。新しい配信枠は順番に検索するため、未取得の予定があります。</p>
    {!liver.youtube.fetchedAt && <p className="notice">YouTube APIには未接続です。{demo ? '以下は架空の操作デモです。' : '最新の配信状況は未確認です。'}</p>}
    {videos.length ? <>
      <div className="video-list">
        {videos.slice(0, videoExpand ? 5 : 2).map(v => <div className="video-row" key={v.id}>
          <div className="video-thumb"><Img src={v.thumbnailUrl} kind="video" alt="" /></div>
          <div className="video-body">
            <strong>{v.title}</strong>
            <div className="meta-line">
              <span className={`status ${v.status}`}>
                {youtubeStale ? '最終確認時：' : ''}
                {videoLabels[v.status]}
              </span>
            </div>
            <small>
              {v.status === 'upcoming' ? formatTime(v.scheduledStartAt) : formatTime(v.publishedAt)}
            </small>
            {validHttp(v.url) && <a href={v.url!} target="_blank" rel="noopener noreferrer" className="video-go">YouTubeで見る <ExternalLink size={13} />
            </a>}
          </div>
        </div>)}
      </div>
      {videos.length > 2 && <button className="expand-button" onClick={() => setVideoExpand(v => !v)}>
        {videoExpand ? '閉じる' : `残り${videos.length - 2}件を表示`}
        {videoExpand ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
      </button>}
    </> : <div className="empty-small">動画情報は未登録です。</div>}
    <ButtonLink href={liver.youtubeChannelUrl}>公式YouTubeチャンネルを見る</ButtonLink>
  </section>;
}
