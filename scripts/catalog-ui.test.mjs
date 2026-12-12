import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { build } from 'vite';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { buildCatalog } from './catalog.mjs';

const load = file => JSON.parse(readFileSync(file,'utf8'));
const {livers} = load('public/data/generated/index.json');
const outfits = load('catalog/outfits.json');
const render = (component, props) => renderToStaticMarkup(createElement(component, props));

// Compile the real TSX in memory, without starting a web server or calling YouTube.
const {output} = await build({
  configFile:false, logLevel:'error', esbuild:{jsx:'automatic'},
  build:{ssr:true,rollupOptions:{input:'virtual:catalog-test'},write:false,minify:false},
  plugins:[{
    name:'catalog-test',
    resolveId(id) { if(id==='virtual:catalog-test') return '\0catalog-test'; },
    load(id) {
      if(id==='\0catalog-test') return [
        'export { Library } from "/src/catalog/Library.tsx"',
        'export { History } from "/src/History.tsx"',
        'export { Profile } from "/src/Profile.tsx"',
        'export { MusicList } from "/src/MusicList.tsx"'
      ].join(';');
    }
  }]
});
const {code} = output.find(o=>o.type==='chunk' && o.isEntry);
const moduleCode = code.replace(/from "([^"]+)"/g,(_,name)=>'from "'+import.meta.resolve(name)+'"');
const {Library,History,Profile,MusicList} = await import('data:text/javascript;base64,'+Buffer.from(moduleCode).toString('base64'));

test('楽曲一覧の配信先・日付・サムネイル',()=>{
  const liver=livers[0];
  const song={...load('catalog/music.json').find(m=>m.spotifyUrl&&m.appleMusicUrl&&m.youtubeUrl&&m.releaseDate),
    participantIds:[liver.id],title:'表示テスト'};
  const {catalog}=buildCatalog(livers,{talents:[]},[song],[]);
  const page=render(Library,{catalog:{...catalog,livers},musicPage:true});
  for (const service of ['youtubeUrl','spotifyUrl','appleMusicUrl']) assert.ok(page.includes(song[service]));
  assert.ok(page.includes('YouTube公開日') && page.includes('音源の配信日'));
  assert.ok(page.includes(catalog.music[0].thumbnailUrl));
});

test('Wiki由来の曲を一覧・個人・活動履歴・詳細に画像付きで掲載する',()=>{
  const liver=livers[0];
  const song={title:'掲載テスト', participantIds:[liver.id], youtubeUrl:'https://youtu.be/abcdefghijk',
    sourceUrl:'https://wikiwiki.jp/nijisanji/test#Example'};
  const {catalog}=buildCatalog(livers,{talents:[]},[song],[]);
  const props={liver,livers,liverMusic:catalog.music,person:liver.id};
  for(const page of [render(Library,{catalog:{...catalog,livers},musicPage:true}),
    render(MusicList,props), render(MusicList,{...props,musicDetail:catalog.music[0]}),render(History,props)]){
    assert.ok(page.includes(song.title));
    assert.ok(page.includes(catalog.music[0].thumbnailUrl));
    assert.ok(page.includes('loading="lazy"'));
    assert.ok(!page.includes('調査候補'));
  }
  const detail=render(MusicList,{...props,musicDetail:catalog.music[0]});
  assert.ok(detail.includes(song.sourceUrl) && detail.includes('非公式Wiki'));
});

test('全楽曲を検索対象にし、初回は24件まで表示する',()=>{
  const songs=load('catalog/music.json');
  const {catalog}=buildCatalog(livers,{talents:[]},songs,[]);
  const page=render(Library,{catalog:{...catalog,livers},musicPage:true});
  assert.ok(page.includes(songs.length.toLocaleString('ja-JP')+'件'));
  assert.equal((page.match(/<details/g)||[]).length, Math.min(songs.length,24));
  assert.ok(catalog.music.every(m=>!!m.thumbnailUrl===!!m.youtubeUrl));
});

test('プロフィール・衣装候補の表示と歌ってみた未登録表示',()=>{
  const {catalog:extra}=buildCatalog(livers,outfits,[],[]);
  const catalog={...extra,livers};
  const liver=livers.find(l=>extra.candidates.some(c=>c.liverId===l.id));
  const page=render(Profile,{liver,catalog,preferences:{visualCategories:{}},online:true});
  for(const tab of ['ビジュアル','衣装候補','音楽','活動履歴']) assert.ok(page.includes(tab));
  const list=render(Library,{catalog,person:liver.id});
  assert.ok(list.includes('出典を確認'));
  assert.ok(!list.includes('のページへ'));
  assert.ok(render(Library,{catalog,covers:true}).includes('まだ登録されていません'));
});

test('個別ページには本人の全身画像候補を表示し、登録済み画像は重複しない',()=>{
  const [liver, other] = livers;
  const url = 'https://images.microcms-assets.io/assets/example/full-body.webp';
  const candidate = {id:'preview',liverId:liver.id,title:'本人の候補',model:'2D',
    source:'https://wikiwiki.jp/nijisanji/example',images:[{title:'全身画像',url}]};
  const catalog = {livers,music:[],candidates:[candidate,{...candidate,id:'other',liverId:other.id,title:'別人の候補'}]};
  const props = {liver,catalog,preferences:{visualCategories:{}},online:true};
  const html = render(Profile,props);
  assert.ok(html.includes('本人の候補') && html.includes(url) && html.includes(candidate.source));
  assert.ok(!html.includes('別人の候補'));
  const registered = {...liver,visuals:[{...candidate,id:'registered',title:'登録済み画像',
    category:'2D',date:null,variants:[],imageUrl:url+'?w=800'}]};
  assert.ok(!render(Profile,{...props,liver:registered}).includes('本人の候補'));
});

test('コラボ曲1件が一覧と両者の音楽・活動履歴に反映され、他の人には出ない',()=>{
  const song={title:'テスト用コラボ',participants:livers.slice(0,2).map(l=>l.name),youtubeUrl:'https://youtu.be/abcdefghijk'};
  const {catalog}=buildCatalog(livers,{talents:[]},[song],[]);
  const page=render(Library,{catalog:{livers,...catalog},covers:true});
  assert.equal(page.split(song.title).length-1,1);
  for(const [i,liver] of livers.slice(0,3).entries()){
    const liverMusic=catalog.music.filter(m=>m.participantIds.includes(liver.id));
    for (const component of [History,MusicList]) {
      const html=render(component,{liver,livers,liverMusic});
      assert.equal(html.includes(song.title),i<2);
    }
  }
});
