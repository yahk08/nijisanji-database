import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {buildCatalog, parseOutfits} from './catalog.mjs';

const person = id => ({
  id, name: '名前' + id, music: [], visuals: [], officialProfileUrl: 'https://www.nijisanji.jp/talents/l/' + id
});
const people = [person('one'), person('two')];
const outfit = {
  label: '冬服', model: '2D', kind: '別衣装', reportedDate: '2024-01-01',
  videos: [], imageSources: [], source: 'https://example.org/'
};
const member = (id) => ({
  profileUrl: 'https://www.nijisanji.jp/en/talents/l/' + id, records: [outfit], name: id
});
const source = {talents:[member('one'),member('unknown')]};
const song = {title:'歌', participantIds:['one','two'], youtubeUrl:'https://youtu.be/abcdefghijk'};
const visual = {id:'v01', liverId:'one', title:'冬', category:'2D', sourceUrl:'https://example.org/winter'};
const build = (songs=[], visuals=[])=>buildCatalog(people,source,songs,visuals);

test('Spotify単独、Apple Music単独、複数サービスの同一曲に対応',()=>{
  const common = {title:'テスト',participantIds:['one'],category:'original',releaseDate:'2024-12-02'};
  const spotifyUrl='https://open.spotify.com/track/15lwamDyQuSKtZuC0sj31Q';
  const appleMusicUrl='https://music.apple.com/jp/song/1756473589';
  const {catalog}=build([{...common,spotifyUrl},{...common,appleMusicUrl}]);
  assert.equal(catalog.music.length,2);
  assert.equal(catalog.music[0].date,common.releaseDate);
  assert.ok(!catalog.music[0].thumbnailUrl);
  const both=build([{...song,spotifyUrl,appleMusicUrl}]).catalog.music;
  assert.equal(both.length,1);
  assert.equal(both[0].spotifyUrl,spotifyUrl);
  assert.equal(both[0].appleMusicUrl,appleMusicUrl);
  assert.throws(()=>build([{...common,spotifyUrl},{...song,spotifyUrl:spotifyUrl+'?si=abc'}]));
  assert.throws(()=>build([{...common,appleMusicUrl},{...song,appleMusicUrl:'https://music.apple.com/us/album/test/12?i=1756473589'}]));
});

test('外部の偽URL、アーティストページ、リンクなしの登録は拒否する',()=>{
  for (const links of [{},{spotifyUrl:'https://open.spotify.com.invalid/track/15lwamDyQuSKtZuC0sj31Q'},
    {appleMusicUrl:'https://music.apple.com/jp/artist/12345'},{youtubeUrl:'https://youtu.be/123'}])
    assert.throws(()=>build([{title:'曲',participantIds:['one'],...links}]));
});

test('非公式Wikiの出典を残し、動画IDからサムネイルを生成する',()=>{
  const sourceUrl='https://wikiwiki.jp/nijisanji/test#One';
  const [item]=build([{...song,sourceUrl}]).catalog.music;
  assert.equal(item.sourceUrl,sourceUrl);
  assert.equal(item.fromWiki,true);
  assert.equal(item.thumbnailUrl,'https://i.ytimg.com/vi/abcdefghijk/hqdefault.jpg');
  assert.equal(build([{...song,sourceUrl:'https://wikiwiki.jp.invalid/'}]).catalog.music[0].fromWiki,false);
});

test('参加者名は完全一致した1人だけをIDに変換する',()=>{
  const entry={title:song.title,youtubeUrl:song.youtubeUrl,participants:['名前one','名前two']};
  assert.deepEqual(build([entry]),build([song]));
  assert.throws(()=>build([{...entry,participants:['名前']}]));
  const ambiguous=[...people,{...person('three'),name:'名前one'}];
  assert.throws(()=>buildCatalog(ambiguous,source,[entry],[]));
});

test('候補は公式プロフィールで紐付け、照合できない人や既存の衣装を上書きしない',()=>{
  const {catalog,unmatched}=build();
  assert.equal(catalog.candidates.length,1);
  assert.equal(catalog.candidates[0].liverId,'one');
  assert.equal(unmatched[0].name,'unknown');
  assert.equal(people[0].visuals.length,0);
  assert.equal(catalog.visuals.length,0);
});
test('HTMLはJSON部分だけを読み、同じ候補を二重に数えない',()=>{
  const data = parseOutfits('<script>throw Error()</script><script id="data" type="application/json">'+JSON.stringify(source)+'</script>');
  data.talents[0].records.push(outfit);
  assert.deepEqual(buildCatalog(people,data,[],[]),build());
  assert.throws(()=>parseOutfits('{"talents":[]}'));
});
test('コラボ登録は1本の動画を全参加者で共有する。同名別動画も保持する',()=>{
  const {catalog}=build([song,{...song,youtubeUrl:'https://youtube.com/watch?v=abcdefghijl'}]);
  assert.equal(catalog.music.length,2);
  assert.deepEqual(catalog.music[0].participantIds,['one','two']);
  assert.equal(catalog.music[0].category,'cover');
  assert.notEqual(catalog.music[0].id,catalog.music[1].id);
});
test('URL表記違いの二重登録、不明なIDや不正な日付・URLを拒否する',()=>{
  assert.throws(()=>build([song,{...song,youtubeUrl:'https://www.youtube.com/shorts/abcdefghijk'}]));
  for(const invalid of [{participantIds:[]},{participantIds:['one','one']},{participantIds:['missing']},
    {date:'2023-02-29'},{youtubeUrl:'https://example.org/watch?v=abcdefghijk'}]){
    assert.throws(()=>build([{...song,...invalid}]));
  }
});
test('登録衣装は出典・差分を持ち、同じ人のID重複を防ぐ',()=>{
  const item = {...visual, variants:[{id:'a',name:'髪型'}]};
  assert.equal(build([],[item]).catalog.visuals[0].variants[0].name,'髪型');
  assert.throws(()=>build([],[item,item]));
  assert.throws(()=>build([],[{...visual,sourceUrl:'javascript:alert(1)'}]));
  assert.throws(()=>build([],[{...visual,liverId:'missing'}]));
});
test('実データの照合で全記録の行き先を確認できる',()=>{
  const data = parseOutfits(readFileSync('catalog/outfits.json','utf8'));
  const {livers}=JSON.parse(readFileSync('public/data/generated/index.json','utf8'));
  const {catalog,unmatched}=buildCatalog(livers,data,[],[]);
  const input = data.talents.reduce((count,t)=>count+t.records.length,0);
  assert.equal(catalog.candidates.length+unmatched.reduce((n,t)=>n+t.count,0),input);
  assert.ok(catalog.candidates.every(c=>livers.some(l=>l.id===c.liverId)));
});
