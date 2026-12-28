// Một nguồn cho logo sổ job (28/12/2026, chủ sổ chọn kiểu A: máy bay trên mũi tàu, con đường giữa thân tàu, sóng biển).
// Sinh ra: docs/logo.svg, favicon, icon app, màn hình chờ iPhone (docs/splash/*-l.png). Chạy: node tools/logo-sinh.mjs
// Không đụng docs/fdi-logo.jpg: logo công ty in trên Debit Note.
import {chromium} from "playwright-core";import fs from "node:fs";import path from "node:path";import {fileURLToPath} from "node:url";
const D=path.join(path.dirname(fileURLToPath(import.meta.url)),"..","docs");
const hinh=(than,song,vach)=>`<path fill="${than}" d="M256 52c17 0 27 24 27 54v44l150 84c8 5 12 12 12 21v19l-162-46v32h-54v-32L67 274v-19c0-9 4-16 12-21l150-84v-44c0-30 10-54 27-54zM104 292h134l-40 126h-51c-12 0-21-7-25-18l-31-88c-3-9 3-20 13-20zM408 292H274l40 126h51c12 0 21-7 25-18l31-88c3-9-3-20-13-20z"/><path fill="${vach}" d="M251 304h10l2 24h-14zM248 346h16l2 28h-20zM245 392h22l2 26h-26z"/><path fill="none" stroke="${song}" stroke-width="24" stroke-linecap="round" d="M113 452c28.600 0 28.600-18 57.200-18s28.600 18 57.200 18 28.600-18 57.200-18 28.600 18 57.200 18 28.600-18 57.200-18"/>`.replace(/(\.\d)00/g,"$1");
const sang=hinh("#17409f","#12a5c4","#f29a0c");
const svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="60 46 392 424">${sang}</svg>`;
const app=r=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><defs><linearGradient id="g" x2="0" y2="1"><stop stop-color="#1f55c4"/><stop offset="1" stop-color="#112f7e"/></linearGradient></defs><rect width="512" height="512" rx="${r}" fill="url(#g)"/><g transform="translate(256 256) scale(${r?.98:.88}) translate(-256 -258)">${hinh("#fff","#5fd3ea","#ffc24a")}</g></svg>`;
fs.writeFileSync(path.join(D,"logo.svg"),svg+"\n");
const b=await chromium.launch({channel:"msedge",headless:true}),p=await b.newPage();
async function chup(ten,w,h,than,nen){await p.setViewportSize({width:w,height:h});await p.setContent(`<style>*{margin:0}body{width:${w}px;height:${h}px;background:${nen||"transparent"};display:grid;place-items:center}svg{display:block}</style>${than}`);await p.screenshot({path:path.join(D,ten),omitBackground:!nen})}
const co=(s,w)=>s.replace("<svg ",`<svg width="${w}" `);
await chup("icon-512.png",512,512,co(app(0),512),"#17409f");await chup("icon-192.png",192,192,co(app(0),192),"#17409f");await chup("apple-touch-icon.png",180,180,co(app(0),180),"#17409f");await chup("favicon.png",64,64,co(app(112),64));
for(const f of fs.readdirSync(path.join(D,"splash"))){const m=f.match(/^(\d+)x(\d+)-l\.png$/);if(m)await chup("splash/"+f,+m[1],+m[2],co(svg,Math.round(Math.min(+m[1]*.27,340))),"#f2f2f7")}
await b.close();
