import { useState } from 'react';
import { Img, ButtonLink } from '../shared';
import type { Liver } from '../types';
import { fullBodyImages, type Candidate } from './useCatalog';

export function CandidateGallery({liver, candidates}: {liver: Liver; candidates: Candidate[]}) {
  const [model, setModel] = useState<'all' | '2D' | '3D'>('all');
  const imageKey = (url: string) => url.split(/[?#]/, 1)[0];
  const registered = new Set(liver.visuals.flatMap(visual =>
    [visual.imageUrl, ...visual.variants.map(variant => variant.imageUrl)]
      .filter((url): url is string => !!url).map(imageKey)
  ));
  const rows = candidates.filter(item => item.liverId === liver.id).flatMap(item => {
    const images = fullBodyImages(item).filter(image => !registered.has(imageKey(image.url)));
    return images.length ? [{item, images}] : [];
  });
  if (!rows.length) return null;

  return <div className="tab-content">
    <h3>全身画像の衣装候補</h3>
    <p className="muted">構図や衣装との対応は未確認です。画像をタップすると元画像を開けます。</p>
    <div className="filter-pills" aria-label="衣装候補のモデル">
      {(['all', '2D', '3D'] as const).map(value => <button key={value}
        aria-pressed={model === value} className={model === value ? 'active' : ''}
        onClick={() => setModel(value)}>{value === 'all' ? 'すべて' : value}</button>)}
    </div>
    <div className="visual-grid">
      {rows.filter(({item}) => model === 'all' || item.model === model).map(({item, images}) =>
        <article className="visual-card" key={item.id}>
          {images.map(({url}, index) => <div key={url + index}>
            <a href={url} target="_blank" rel="noreferrer">
              <Img kind="visual" src={url} alt={item.title + 'の全身画像候補'}/>
            </a>
          </div>)}
          <strong>{item.title}</strong>
          <small>{item.model}・衣装候補</small>
          <ButtonLink href={item.source}>出典を確認</ButtonLink>
        </article>
      )}
    </div>
    {!rows.some(({item}) => model === 'all' || item.model === model) &&
      <p className="empty-small">このモデルの画像候補はありません。</p>}
  </div>;
}
