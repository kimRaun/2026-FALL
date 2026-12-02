
const hosts=['news.naver.com','n.news.naver.com','search.naver.com','news.daum.net','v.daum.net','search.daum.net'];
let running=false;
function extract(){
 const n=location.hostname.endsWith('naver.com'), p=n?'네이버':'다음';
 const selectors=n?'a.news_tit, a.sa_text_title, a.cluster_text_headline, a.rankingnews_link, a[data-heatmap-target=".tit"], a[href*="n.news.naver.com/article/"]':'a.tit_main, a.link_txt, a.f_link_b, a[href*="v.daum.net/v/"]';
 const today=new Date().toLocaleDateString('sv-SE',{timeZone:'Asia/Seoul'});
 function date(t){let m=t.match(/(20\d{2})[.\-/년]\s*(\d{1,2})[.\-/월]\s*(\d{1,2})/);if(m)return `${m[1]}-${m[2].padStart(2,'0')}-${m[3].padStart(2,'0')}`;m=t.match(/(\d+)\s*(초|분|시간|일)\s*전/);if(m||t.includes('방금 전'))return new Date(Date.now()-(m?+m[1]*({초:1000,분:60000,시간:3600000,일:86400000}[m[2]]):0)).toLocaleDateString('sv-SE',{timeZone:'Asia/Seoul'});return '';}
 let rows=[], seen=new Set();
 for(const a of document.querySelectorAll(selectors)){
 const title=(a.innerText||a.getAttribute('title')||'').trim().replace(/\s+/g,' '), link=a.href;
 if(title.length<12||!/^https?:\/\//.test(link)||seen.has(link))continue;
 const card=a.closest('.news_area,.news_wrap,.sds-comps-vertical-layout,.c-doc,.sa_item,.cluster_text,.rankingnews_list li,.item_news,li')||a.parentElement?.parentElement;
 const dt=date(card?.innerText||'');
 if(dt && (!dt.startsWith('2026-')||dt>today))continue;
 const media=card?.querySelector('.press,.sa_text_press,.cluster_text_press,.tit_provider,.txt_info,.item-provider,.info.press')?.innerText?.trim()||'언론사 미확인';
 const q=new URL(location.href).searchParams.get(n?'query':'q')||'';
 const cat=/경제|금리|물가/.test(q+' '+title)?'경제':/기술|인공지능|AI|반도체/.test(q+' '+title)?'기술':/국제|외교|미국/.test(q+' '+title)?'국제':/정치|국회|대통령/.test(q+' '+title)?'정치':'사회';
 seen.add(link);rows.push({title,link,date:dt,media,p,cat,observed:today});
 }return rows;
}
async function collect(){
 if(running)return;running=true;
 try{
 const {archive={}}=await chrome.storage.local.get('archive');
 const tabs=await chrome.tabs.query({});let status={네이버:'열린 뉴스 탭 없음',다음:'열린 뉴스 탭 없음'}, counts={네이버:0,다음:0};
 for(const t of tabs){let u;try{u=new URL(t.url)}catch{continue}if(!hosts.includes(u.hostname)||u.protocol!=='https:')continue;
 if(u.hostname.startsWith('search.') && !(u.searchParams.get('where')==='news'||u.searchParams.get('w')==='news'))continue;
 const p=u.hostname.endsWith('naver.com')?'네이버':'다음';
 try{const [{result=[]}]=await chrome.scripting.executeScript({target:{tabId:t.id},func:extract});for(const a of result){archive[a.p+'|'+a.link]=a;}counts[p]+=result.length;status[p]=counts[p]+'건 확인 (날짜 미확인 포함)';}catch(e){if(!counts[p])status[p]='읽기 실패: '+e.message;}
 }
 await chrome.storage.local.set({archive:Object.fromEntries(Object.entries(archive).slice(-3000)),status,last:new Date().toISOString()});
 }finally{running=false;}
}
chrome.runtime.onInstalled.addListener(()=>{chrome.alarms.create('collect',{periodInMinutes:5});});
chrome.alarms.onAlarm.addListener(a=>{if(a.name==='collect')collect();});
chrome.action.onClicked.addListener(()=>{chrome.tabs.create({url:chrome.runtime.getURL('index.html')});collect();});
chrome.runtime.onMessage.addListener((m,s,reply)=>{if(m.type==='collect'){collect().then(()=>reply({ok:true}),e=>reply({ok:false,error:e.message}));return true;}});
