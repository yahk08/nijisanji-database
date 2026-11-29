/** NIJI Database: color theme and clickable X hashtags. Preview by default. */
import fs from 'node:fs';
import path from 'node:path';
const apply = process.argv.includes('--apply');
const pApp = path.resolve('src/App.tsx');
const pCss = path.resolve('src/styles.css');
if (!fs.existsSync(pApp) || !fs.existsSync(pCss)) {
  console.error('nijisanji-database の一番上のフォルダーで実行してください。');
  process.exit(1);
}
let app = fs.readFileSync(pApp, 'utf8');
let css = fs.readFileSync(pCss, 'utf8');
const originalApp = app, originalCss = css;
function replaceOnce(source, from, to, label) {
  if (source.includes(to)) return source;
  const count = source.split(from).length - 1;
  if (count !== 1) throw new Error(`${label}: 修正位置が特定できません（${count}箇所）。元ファイルは変更していません。`);
  return source.replace(from,to);
}
try {
  // Wrap only the liver profile content. Retain existing app logic/structure.
  app = replaceOnce(app,"import { useEffect, useMemo, useState } from 'react';", "import { useEffect, useMemo, useState } from 'react';\nimport type { CSSProperties } from 'react';", 'CSSProperties import');
  app = replaceOnce(app,
    "{dataset&&route.page==='profile'&&(liver?<>",
    "{dataset&&route.page==='profile'&&(liver?<div className=\"liver-theme\" style={{'--liver-main':/^#[0-9A-Fa-f]{6}$/.test(liver.imageColor||'')?liver.imageColor:'#416dea','--liver-sub':/^#[0-9A-Fa-f]{6}$/.test(liver.imageColorSub||'')?liver.imageColorSub:(/^#[0-9A-Fa-f]{6}$/.test(liver.imageColor||'')?liver.imageColor:'#86a6ff')} as CSSProperties}>",
    'profile theme wrapper');
  app = replaceOnce(app,
    "</section>\n      </>:<div className=\"empty\"><p>該当するライバーは見つかりません。",
    "</section>\n      </div>:<div className=\"empty\"><p>該当するライバーは見つかりません。",
    'profile theme wrapper close');
  app = replaceOnce(app,
    '{liver.hashtags.map(t=><span className="chip" key={`${t.type}:${t.tag}`}>{t.type}：{t.tag}</span>)}',
    '{liver.hashtags.map(t=><a className="chip liver-tag-link" key={`${t.type}:${t.tag}`} href={`https://x.com/search?q=${encodeURIComponent(t.tag)}`} target="_blank" rel="noopener noreferrer" aria-label={`${t.type} ${t.tag} をXで検索`}>{t.type}：{t.tag}<ExternalLink size={13}/></a>)}',
    'clickable hashtags');
  const marker='/* NIJI_LIVER_DYNAMIC_COLORS_V1 */';
  if (!css.includes(marker)) css += `\n${marker}\n/* Colors are accents only: keep contrast and readability in both themes. */\n.liver-theme{--liver-main:#416dea;--liver-sub:#86a6ff;--liver-tint:color-mix(in srgb,var(--liver-main) 12%,var(--surface));--liver-tint2:color-mix(in srgb,var(--liver-sub) 14%,var(--surface));}\n.liver-theme .profile-hero{position:relative;overflow:hidden;background:linear-gradient(125deg,var(--liver-tint),var(--liver-tint2) 70%,var(--surface));border:1px solid color-mix(in srgb,var(--liver-main) 35%,var(--line));border-radius:20px;padding:16px;}\n.liver-theme .profile-hero:before{content:'';position:absolute;top:0;left:0;right:0;height:5px;background:linear-gradient(90deg,var(--liver-main),var(--liver-sub));}\n.liver-theme .profile-identity h1{color:var(--ink);text-decoration:underline;text-decoration-color:color-mix(in srgb,var(--liver-main) 55%,transparent);text-decoration-thickness:3px;text-underline-offset:7px;}\n.liver-theme .fact{border-color:color-mix(in srgb,var(--liver-main) 20%,var(--line));background:linear-gradient(145deg,var(--surface),var(--liver-tint));}\n.liver-theme .fact>span svg,.liver-theme .section-heading>svg{color:var(--liver-main);}\n.liver-theme .section-heading h2,.liver-theme .section>h2{border-left:4px solid var(--liver-main);padding-left:10px;}\n.liver-theme .tabs button.active{background:var(--liver-tint);border-color:var(--liver-main);color:var(--ink);}\n.liver-theme .visual-card:hover,.liver-theme .liver-tag-link:hover{border-color:var(--liver-main);background:var(--liver-tint);}\n.liver-theme .liver-tag-link{display:inline-flex;align-items:center;gap:5px;text-decoration:none;cursor:pointer;}\n.liver-theme .liver-tag-link:focus-visible{outline:3px solid var(--liver-main);outline-offset:2px;}\n@media(max-width:600px){.liver-theme .profile-hero{padding:12px;border-radius:16px;}}\n`;
  const edits = [{path:pApp,before:originalApp,after:app},{path:pCss,before:originalCss,after:css}].filter(x=>x.before!==x.after);
  console.log(`変更予定: ${edits.length}ファイル`,edits.map(x=>path.relative('.',x.path)).join(', '));
  if(!apply){console.log('プレビューのみ。適用する場合: node scripts/enable-liver-colors.mjs --apply');process.exit(0)}
  if(!edits.length){console.log('すでに適用済みです。');process.exit(0)}
  const dir=path.resolve('.liver-color-backups',new Date().toISOString().replace(/[:.]/g,'-'));
  for(const x of edits){const dest=path.join(dir,path.relative('.',x.path));fs.mkdirSync(path.dirname(dest),{recursive:true});fs.writeFileSync(dest,x.before)}
  for(const x of edits)fs.writeFileSync(x.path,x.after);
  console.log('更新しました。修正前ファイルのバックアップ:',dir);
} catch(e){console.error('適用を中断:',e.message);process.exitCode=1;}
