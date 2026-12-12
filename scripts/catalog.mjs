import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { createHash } from 'node:crypto';

const read = path => JSON.parse(readFileSync(path, 'utf8'));
function check(ok, message) {
  if (!ok) throw new Error('一覧データのエラー: ' + message);
}
function label(value, field) {
  check(typeof value === 'string' && value.trim(), field);
  return value.trim();
}
function link(value, field) {
  const url = new URL(label(value, field));
  check(url.protocol === 'https:' && !url.username && !url.password, field);
  return url.href;
}
function date(value, field) {
  if (value == null || value === '') return null;
  check(typeof value === 'string' && /^\d{4}-\d\d-\d\d$/.test(value)
    && Number.isFinite(Date.parse(value)) && new Date(value).toISOString().startsWith(value), field);
  return value;
}
function profileKey(url) {
  const parsed = new URL(link(url, '公式プロフィールURL'));
  const slug = parsed.pathname.match(/^\/(?:en\/)?talents\/l\/([\w-]+)\/?$/);
  check(parsed.hostname === 'www.nijisanji.jp' && slug, url);
  return slug[1];
}
function youtubeId(value) {
  const url = new URL(link(value, 'YouTube URL'));
  const host = url.hostname.replace(/^(www\.|m\.|music\.)/, '');
  const id = host === 'youtu.be' ? url.pathname.slice(1)
    : host === 'youtube.com' && (url.pathname === '/watch'
      ? url.searchParams.get('v') : url.pathname.match(/^\/(?:shorts|live)\/([\w-]+)\/?$/)?.[1]);
  check(typeof id === 'string' && /^[\w-]{11}$/.test(id), value);
  return id;
}
function unique(seen, id) {
  check(!seen.has(id), '重複 ' + id);
  seen.add(id);
}

function distribution(value, service) {
  if (!value) return null;
  const url = new URL(link(value, service));
  if (service === 'spotify') {
    const match = url.pathname.match(/^\/(?:intl-[a-z]{2}\/|embed\/)?track\/([a-zA-Z0-9]{22})\/?$/);
    check(url.hostname === 'open.spotify.com' && match, 'Spotifyの曲URL ' + value);
    return {key:'sp_' + match[1], url:'https://open.spotify.com/track/' + match[1]};
  }
  const match = url.pathname.match(/^\/([a-z]{2})\/(song|album)\/(?:[^/]+\/)?(\d+)\/?$/);
  check(url.hostname === 'music.apple.com' && match, 'Apple Musicの曲またはシングルURL ' + value);
  const track = url.searchParams.get('i');
  if (track !== null) check(/^\d+$/.test(track), 'Apple Music 曲ID');
  const albumOnly = match[2] === 'album' && !track;
  const key = (albumOnly ? 'single_' : 'am_') + (track || match[3]);
  url.search = track ? '?i=' + track : '';
  url.hash = '';
  return {key, url:url.href};
}

// Parse only the data block. Never execute a supplied HTML document.
export function parseOutfits(text) {
  const json = text.match(/<script\s+id="data"\s+type="application\/json">([\s\S]*?)<\/script>/i)?.[1];
  const data = JSON.parse((json ?? text).replace(/^\uFEFF/, ''));
  check(Array.isArray(data.talents) && data.talents.length, 'talents');
  return data;
}

export function buildCatalog(livers, outfits, songs, visuals) {
  const byProfile = new Map();
  const byId = new Map(livers.map(l => [l.id, l]));
  const oldMusic = livers.flatMap(l => l.music);
  const musicIds = new Set(oldMusic.map(m => m.id));
  const videos = new Set();
  for (const song of oldMusic) {
    if (song.youtubeUrl) videos.add(youtubeId(song.youtubeUrl));
  }
  const visualIds = new Set();
  for (const liver of livers) {
    const key = profileKey(liver.officialProfileUrl);
    check(!byProfile.has(key), 'プロフィール重複 ' + key);
    byProfile.set(key, liver.id);
    for (const visual of liver.visuals) visualIds.add(liver.id + ':' + visual.id);
  }
  const unmatched = [];
  const candidates = [];
  const seenProfiles = new Set();
  const seenCandidates = new Set();
  for (const person of outfits.talents) {
    const key = profileKey(person.profileUrl);
    unique(seenProfiles, key);
    const liverId = byProfile.get(key);
    if (!liverId) {
      unmatched.push({name: person.name, url: person.profileUrl, count: person.records.length});
      continue;
    }
    for (const record of person.records) {
      const {model, kind, reportedDate, source} = record;
      check(['2D', '3D'].includes(model), key);
      const title = label(record.label, key);
      const urls = record.videos.map(v => ({
        url: link(v.referenceTimeUrl || v.url, title),
        title: v.title || '動画を開く', match: v.uploadMatch
      }));
      const images = record.imageSources.map(i => ({url: link(i.url, title), title: label(i.type, title)}));
      const other = record.otherUrl ? link(record.otherUrl, title) : null;
      const identity = JSON.stringify([key, model, kind, title, reportedDate, source, urls, images, other]);
      const id = createHash('sha256').update(identity).digest('hex').slice(0, 20);
      if (seenCandidates.has(id)) continue;
      seenCandidates.add(id);
      candidates.push({id, liverId, title, model, kind: label(kind, title), date: date(reportedDate, title),
        source: link(source, title), urls, images, other});
    }
  }
  const music = songs.map(song => {
    const title = label(song.title, '曲名');
    const videoId = song.youtubeUrl ? youtubeId(song.youtubeUrl) : null;
    const spotify = distribution(song.spotifyUrl, 'spotify');
    const apple = distribution(song.appleMusicUrl, 'apple');
    check(videoId || spotify || apple, title + ' 配信リンクがありません');
    if (videoId) unique(videos, videoId);
    if (spotify) unique(videos, spotify.key);
    if (apple) unique(videos, apple.key);
    const id = videoId ? 'yt_' + videoId : spotify?.key ?? apple.key;
    unique(musicIds, id);
    check(!(song.participantIds && song.participants), title + ' 参加者の入力方法は1つにしてください');
    const participantIds = song.participantIds ?? song.participants?.map(name => {
      const matches = livers.filter(l => l.name === label(name, title));
      check(matches.length === 1, title + ' 参加者名を特定できません ' + name);
      return matches[0].id;
    });
    check(Array.isArray(participantIds) && participantIds.length &&
      new Set(participantIds).size === participantIds.length && participantIds.every(id => byId.has(id)),
      title + ' 参加者ID');
    const category = song.category ?? 'cover';
    check(['cover','original','participation'].includes(category), title);
    const releaseDate = date(song.releaseDate, title);
    const sourceUrl = song.sourceUrl && link(song.sourceUrl, title);
    return {id, title, category, participantIds, date: date(song.date, title) ?? releaseDate,
      ...(song.artist && {artist:label(song.artist, title)}),
      ...(sourceUrl && {sourceUrl, fromWiki:new URL(sourceUrl).hostname === 'wikiwiki.jp'}),
      ...(song.checkedAt && {checkedAt:date(song.checkedAt, title)}),
      ...(releaseDate && {releaseDate}),
      ...(spotify && {spotifyUrl:spotify.url}),
      ...(apple && {appleMusicUrl:apple.url}),
      ...(videoId && {youtubeUrl: 'https://www.youtube.com/watch?v=' + videoId,
        thumbnailUrl: 'https://i.ytimg.com/vi/' + videoId + '/hqdefault.jpg'})};
  });
  const registered = visuals.map(v => {
    const {liverId, category} = v;
    const id = label(v.id, '衣装ID');
    const title = label(v.title, id);
    check(byId.has(liverId) && ['2D', '3D'].includes(category) && /^[\w-]+$/.test(id), title);
    unique(visualIds, liverId + ':' + id);
    const variantIds = new Set();
    const variants = (v.variants ?? []).map(item => {
      const variantId = label(item.id, title);
      unique(variantIds, variantId);
      return {id: variantId, name: label(item.name, title), date: date(item.date, title),
        imageUrl: item.imageUrl ? link(item.imageUrl, title) : null};
    });
    return {liverId, id, title, category, kind: v.kind ?? '衣装', date: date(v.date, title), variants,
      sourceUrl: link(v.sourceUrl, title), imageUrl: v.imageUrl ? link(v.imageUrl, title) : null,
      revealUrl: v.revealUrl ? link(v.revealUrl, title) : null};
  });
  return {catalog: {version: 1, asOf: date(outfits.asOf, '調査日'), candidates, music, visuals: registered}, unmatched};
}

export function compileCatalog(livers, source) {
  const outfits = parseOutfits(readFileSync(source ?? 'catalog/outfits.json', 'utf8'));
  const music = read('catalog/music.json');
  const result = buildCatalog(livers, outfits, music, read('catalog/visuals.json'));
  if (source) writeFileSync('catalog/outfits.json', JSON.stringify(outfits, null, 2) + '\n');
  const {catalog, unmatched} = result;
  mkdirSync('public/data/generated', {recursive:true});
  writeFileSync('public/data/generated/catalog.json', JSON.stringify(catalog));
  if (unmatched.length) console.warn('未照合（公開対象外）', unmatched);
  console.log('衣装候補',catalog.candidates.length,'登録楽曲',catalog.music.length);
}
