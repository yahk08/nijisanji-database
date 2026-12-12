import type { FieldValue } from './types';

export const formatDate = (v: string | null | undefined) => v ? v.match(/^\d{4}-\d{2}-\d{2}$/) ? v.replace(/^(\d{4})-(\d{2})-(\d{2})$/, '$1/$2/$3') : v : '未登録';

export const formatBirthday = (v: string | null) => v && /^\d\d-\d\d$/.test(v) ? `${Number(v.slice(0, 2))}月${Number(v.slice(3))}日` : v || '未登録';

export const formatBirthdayField = (f: FieldValue) => f.value ? formatBirthday(f.value) : f.visibility === 'secret' ? '秘密' : f.visibility === 'private' ? '非公開' : f.visibility === 'everyday' ? '毎日' : '未登録';

export const validHttp = (url: string | null | undefined) => !!url && /^https:\/\//.test(url);

export const str = (v: string | null | undefined) => v || '未登録';

export function formatTime(iso: string | null | undefined) {
  if (!iso) return '未取得';
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? '未取得' : new Intl.DateTimeFormat('ja-JP', {
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  }).format(date);
}

export function dateSort(a: string | null | undefined, b: string | null | undefined, ascending: boolean) {
  if (!a && !b) return 0;
  if (!a) return 1;
  if (!b) return -1;
  return ascending ? a.localeCompare(b) : b.localeCompare(a);
}
