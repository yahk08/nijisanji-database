import type { ReactNode } from 'react';
import { ExternalLink, Play, Image as ImageIcon, Users } from 'lucide-react';
import { validHttp } from './format';
import { useState } from 'react';

function Placeholder({
  kind = 'portrait'
}: {
  kind?: 'portrait' | 'video' | 'visual';
}) {
  return <div className={`placeholder placeholder-${kind}`}>
    <span>
      {kind === 'video' ? <Play size={28} /> : kind === 'visual' ? <ImageIcon size={36} /> : <Users size={38} />}
    </span>
    <small>{kind === 'video' ? 'サムネイル未登録' : kind === 'visual' ? '画像未登録' : '立ち絵未登録'}</small>
  </div>;
}

export function Img({
  src,
  kind = 'portrait',
  alt = ''
}: {
  src?: string | null;
  kind?: 'portrait' | 'video' | 'visual';
  alt?: string;
}) {
  const [failed, setFailed] = useState<string>();
  if (!validHttp(src) || failed === src) return <Placeholder kind={kind} />;
  return <img className={'media media-' + kind} src={src!} alt={alt} loading="lazy" onError={() => setFailed(src!)} />;
}

export function ButtonLink({
  href,
  children
}: {
  href?: string | null;
  children: ReactNode;
}) {
  return validHttp(href) ? <a className="outline-button" href={href!} target="_blank" rel="noopener noreferrer">
    {children}
    <ExternalLink size={15} />
  </a> : null;
}
