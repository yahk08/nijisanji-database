import { useRef, useState } from 'react';
import { ArrowLeft, ChevronLeft, ChevronRight } from 'lucide-react';
import { ButtonLink, Img } from './shared';
import { formatDate, dateSort } from './format';
import type { Liver, Visual } from './types';
import type { Preferences } from './usePreferences';

export function VisualGallery({
  liver,
  preferences,
  visualDetail,
  setVisualDetail
}: {
  liver: Liver;
  preferences: Preferences;
  visualDetail: Visual | null;
  setVisualDetail: (v: Visual | null) => void;
}) {
  const {
    visualCategories,
    setVisualCategories
  } = preferences;
  const [visualFilter, setVisualFilter] = useState<'all' | '2D' | '3D'>('all');
  const [visualCategoryFilter, setVisualCategoryFilter] = useState<'all' | 'initial' | 'new' | 'other' | 'unknown'>('all');
  const categoryKey = (v: Visual) => `${liver?.id || 'unknown'}:${v.id}`;
  const categoryLabel = (v: Visual) => ({
    initial: v.category === '3D' ? '初期3D' : '初期衣装',
    new: v.category === '3D' ? '新3D' : '新衣装',
    other: 'その他'
  } as Record<string, string>)[visualCategories[categoryKey(v)]] || '未分類';
  const classifyVisual = (v: Visual, k: 'initial' | 'new' | 'other' | 'unknown') => setVisualCategories(prev => {
    const next = {
      ...prev
    };
    if (k === 'unknown') delete next[categoryKey(v)]; else next[categoryKey(v)] = k;
    return next;
  });
  const exportVisualCategories = () => {
    const entries = Object.entries(visualCategories).map(([key, category]) => ({
      liverId: key.slice(0, key.lastIndexOf(':')),
      visualId: key.slice(key.lastIndexOf(':') + 1),
      category
    }));
    const blob = new Blob([JSON.stringify({
      schemaVersion: 1,
      entries
    }, null, 2)], {
      type: 'application/json'
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'visual-classifications.json';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  const [variantIdx, setVariantIdx] = useState(0);
  const switchVariant = (step: number) => {
    if (!visualDetail?.variants.length) return;
    setVariantIdx(v => (v + step + visualDetail.variants.length) % visualDetail.variants.length);
  };
  const swipeStart = useRef<number | null>(null);
  const shown = liver.visuals.filter(v => (visualFilter === 'all' || v.category === visualFilter) && (visualCategoryFilter === 'all' || (visualCategories[categoryKey(v)] || 'unknown') === visualCategoryFilter)).sort((a, b) => dateSort(a.date, b.date, true));
  return <div className="tab-content">
    <h2>ビジュアル</h2>
    {visualDetail ? <>
      <button className="small-back" onClick={() => setVisualDetail(null)}>
        <ArrowLeft size={17} /> ギャラリーへ戻る</button>
      <div className="visual-large" onTouchStart={e => {
        swipeStart.current = e.changedTouches[0].clientX;
      }} onTouchEnd={e => {
        if (swipeStart.current !== null) {
          const dx = e.changedTouches[0].clientX - swipeStart.current;
          if (Math.abs(dx) > 45) switchVariant(dx < 0 ? 1 : -1);
          swipeStart.current = null;
        }
      }}>
        <Img kind="visual" src={visualDetail.variants[variantIdx]?.imageUrl || visualDetail.imageUrl} alt={visualDetail.title} />
        {visualDetail.variants.length > 1 && <>
          <button aria-label="前の差分" className="visual-prev" onClick={() => switchVariant(-1)}>
            <ChevronLeft />
          </button>
          <button aria-label="次の差分" className="visual-next" onClick={() => switchVariant(1)}>
            <ChevronRight />
          </button>
        </>}
      </div>
      <h3>{visualDetail.title}</h3>
      <p className="muted">
        {visualDetail.category} · {categoryLabel(visualDetail)} · {formatDate(visualDetail.date)}
      </p>
      <div className="visual-classify">
        <strong>衣装の種類を選択</strong>
        <p className="muted">正式な分類は自動判定していません。画像を確認して選んでください。</p>
        <div className="visual-classify-buttons">
          {([{
            id: 'initial',
            label: visualDetail.category === '3D' ? '初期3D' : '初期衣装'
          }, {
            id: 'new',
            label: visualDetail.category === '3D' ? '新3D' : '新衣装'
          }, {
            id: 'other',
            label: 'その他'
          }, {
            id: 'unknown',
            label: '未分類'
          }] as const).map(o => <button key={o.id} className={(visualCategories[categoryKey(visualDetail)] || 'unknown') === o.id ? 'active' : ''} onClick={() => classifyVisual(visualDetail, o.id)}>
            {o.label}
          </button>)}
        </div>
      </div>
      {visualDetail.variants.length > 0 && <>
        <h4>衣装差分</h4>
        <div className="variant-grid">
          {visualDetail.variants.map((v, i) => <button className={variantIdx === i ? 'active' : ''} key={v.id} onClick={() => setVariantIdx(i)}>
            <Img src={v.imageUrl} kind="visual" alt={v.name} />
            <small>{v.name}</small>
          </button>)}
        </div>
        <p className="muted">選択中の差分：{visualDetail.variants[variantIdx]?.name} · 公開日 {formatDate(visualDetail.variants[variantIdx]?.date)}
        </p>
      </>}
      <ButtonLink href={visualDetail.sourceUrl}>出典を確認</ButtonLink>
      <ButtonLink href={visualDetail.revealUrl}>お披露目動画を見る</ButtonLink>
    </> : <>
      <div className="filter-pills">
        {(['all', '2D', '3D'] as const).map(c => <button key={c} className={visualFilter === c ? 'active' : ''} onClick={() => setVisualFilter(c)}>
          {c === 'all' ? 'すべて' : c}
        </button>)}
      </div>
      <div className="visual-review-options">
        <label>分類で絞り込む <select value={visualCategoryFilter} onChange={e => setVisualCategoryFilter(e.target.value as typeof visualCategoryFilter)}>
          <option value="all">すべて</option>
          <option value="initial">初期衣装</option>
          <option value="new">新衣装</option>
          <option value="other">その他</option>
          <option value="unknown">未分類</option>
        </select>
        </label>
        <button onClick={exportVisualCategories}>分類結果をJSONで保存</button>
      </div>
      <div className="visual-grid">
        {shown.map(v => <button className="visual-card" key={v.id} onClick={() => {
          setVisualDetail(v);
          setVariantIdx(0);
        }}>
          <div><Img src={v.imageUrl} kind="visual" alt={v.title} /></div>
          <strong>{v.title}</strong>
          <small>{formatDate(v.date)} · {v.category} · {categoryLabel(v)}</small>
        </button>)}
      </div>
      {shown.length === 0 && <div className="empty-small">ビジュアル情報は未登録です。</div>}
    </>}
  </div>;
}
