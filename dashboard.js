
let data=[];
const pages=['이슈 대시보드','비교 분석','유사 기사 군집','중복 의심 기사','관심 주제 구독'];const cats=['전체','정치','경제','사회','기술','국제'];let page=pages[0],cat='전체',subs=[];try{subs=JSON.parse(localStorage.getItem('fcSubs')||'[]')}catch(e){};const $=id=>document.getElementById(id);const cls=t=>t==='긍정'?'good':t==='부정'?'bad':'';
function go(p){page=p;render()}function filter(c){cat=c;render()}function toggle(c){subs=subs.includes(c)?subs.filter(x=>x!==c):[...subs,c];try{localStorage.setItem('fcSubs',JSON.stringify(subs))}catch(e){}render()}
function article(a){return `<div class="issue"><div class="row"><small>${esc(a[0])}</small><span class="tag ${cls(a[2])}">${a[2]} 어조</span></div><h3>${esc(a[1])}</h3><a href="${esc(a[5])}" target="_blank" rel="noopener noreferrer">출처 보기 ↗</a><br><small>강조 관점: ${a[3]} · ${esc(a[6]||"")}</small> ${a[4]>=90?'<span class="tag warn">유사도 '+a[4]+'% · 검토 필요</span>':''}</div>`}
function portals(q){return `<div class="row" style="justify-content:flex-start;margin:10px 0"><a target="_blank" rel="noopener" href="https://search.naver.com/search.naver?where=news&query=${encodeURIComponent(q)}">네이버 뉴스 검색 ↗</a><a target="_blank" rel="noopener" href="https://search.daum.net/search?w=news&q=${encodeURIComponent(q)}">다음 뉴스 검색 ↗</a></div>`}function compare(i){let d=data[i];$('mt').textContent=d.title;$('mb').innerHTML=portals(d.key)+d.articles.map(article).join('')+'<p class="muted">어조 분류는 제목에 대한 임시 해석이며 언론사의 정치적 성향이나 보도의 정확성을 확정하지 않습니다.</p>';$('modal').showModal()}
function render(){let q=$('search').value.trim().toLowerCase();let items=data.filter(d=>(cat==='전체'||cat===d.cat)&&JSON.stringify(d).toLowerCase().includes(q));$('heading').textContent=page;$('nav').innerHTML=pages.map(p=>`<button class="${p===page?'active':''}" data-action="go('${p}')">${p}</button>`).join('');$('tabs').innerHTML=cats.map(c=>`<button class="${cat===c?'active':''}" data-action="filter('${c}')">${c}</button>`).join('');$('stats').innerHTML=[['추적 중인 이슈',items.length+'건'],['분석 대상 기사',items.reduce((n,d)=>n+d.rise,0)+'건'],['중복 검토 신호',items.flatMap(d=>d.articles).filter(a=>a[4]>=90).length+'건']].map(s=>`<div class="card stat"><small>${s[0]}</small><strong>${s[1]}</strong><span class="tag">수집 표본</span></div>`).join('');$('count').textContent=data.filter(d=>subs.includes(d.cat)).length;
let html='';if(page===pages[4]){html='<div class="card"><h2>관심 주제 설정</h2><p class="muted">선택한 주제의 수집 이슈를 알림에서 확인할 수 있습니다.</p>'+cats.slice(1).map(c=>`<button style="margin:5px" class="${subs.includes(c)?'active':''}" data-action="toggle('${c}')">${subs.includes(c)?'✓ ': '+ '}${c}</button>`).join('')+'</div>'}
else if(page===pages[0]){html='<div class="two"><div class="card"><h2>주요 이슈 TOP</h2>'+items.map(d=>`<div class="issue"><div class="row"><span class="tag">${d.cat}</span><small>기사 ${d.rise}건</small></div><h3>${d.title}</h3>${portals(d.key)}<div class="row"><span class="muted">#${d.key}</span><button data-action="compare(${data.indexOf(d)})">관점 비교 →</button></div></div>`).join('')+'</div><div class="card"><h2>수집 키워드</h2><small>누적 검색 표본 기사 수 (증가율 미측정)</small>'+[...items].sort((a,b)=>b.rise-a.rise).map(d=>`<div class="row"><b>${d.key}</b><span style="color:#187449">${d.rise}건</span></div><div class="bar"><i style="width:${d.rise/Math.max(...data.map(x=>x.rise))*100}%"></i></div>`).join('')+'</div></div>'}
else if(page===pages[1]){html=items.map(d=>`<div class="card"><h2>${d.title}</h2>${portals(d.key)}<div class="grid">${['긍정','중립','부정'].map(t=>`<div><span class="tag ${cls(t)}">${t} 프레임</span>${d.articles.filter(a=>a[2]===t).map(article).join('')}</div>`).join('')}</div></div>`).join('')}
else if(page===pages[2]){html=items.map(d=>`<div class="card"><h2>${d.title}</h2>${[...new Set(d.articles.map(a=>a[3]))].map(g=>`<div class="issue"><b>◫ ${g} 관점</b> <span class="tag">${d.articles.filter(a=>a[3]===g).length}건</span>${d.articles.filter(a=>a[3]===g).map(a=>`<p>${esc(a[1])}</p>`).join('')}</div>`).join('')}</div>`).join('')}
else{html='<div class="card"><h2>중복 검토 목록</h2><p class="muted">제목 단어 유사도 기반 검토 신호입니다. 본문 중복 및 AI 작성 여부를 확정하지 않습니다.</p>'+items.flatMap(d=>d.articles.filter(a=>a[4]>=90).map(a=>article(a)+`<p>비교 대상: ${esc(a[7]||"동일 검색 주제 내 기사")}</p>`)).join('')+'</div>'}
$('content').innerHTML=html||'<div class="card">검색 결과가 없습니다.</div>'}
$('search').addEventListener('input',render);$('bell').onclick=()=>{$('mt').textContent='관심 주제 알림';$('mb').innerHTML=data.filter(d=>subs.includes(d.cat)).map(d=>`<p><b>${d.key}</b> · 수집 기사 ${d.rise}건</p>`).join('')||'<p>관심 주제를 구독하면 여기에 알림이 표시됩니다.</p>';$('modal').showModal()};render();


const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const topics=[['정치','정치'],['경제','경제'],['사회','사회'],['기술','인공지능'],['국제','국제']];
let archive={};try{archive=JSON.parse(localStorage.getItem('fc2026Archive')||'{}')}catch{}
const sources=['네이버','다음'];
const status={};
const nowK=()=>new Date().toLocaleString('ko-KR',{timeZone:'Asia/Seoul'});
function dateOf(t){
 const m=t.match(/(20\d{2})[.\-/년]\s*(\d{1,2})[.\-/월]\s*(\d{1,2})/);
 if(m)return `${m[1]}-${m[2].padStart(2,'0')}-${m[3].padStart(2,'0')}`;
 const rel=t.match(/(\d+)\s*(분|시간|일|초)\s*전/);
 if(rel||/방금 전/.test(t)){let d=new Date(Date.now()-(rel?Number(rel[1])*({'초':1000,'분':60000,'시간':3600000,'일':86400000}[rel[2]]):0));return d.toLocaleDateString('sv-SE',{timeZone:'Asia/Seoul'});}
 return '';
}
function words(t){return new Set(t.toLowerCase().match(/[가-힣a-z0-9]{2,}/g)||[])}
function sim(a,b){let x=words(a),y=words(b);return Math.round(100*[...x].filter(w=>y.has(w)).length/Math.max(1,new Set([...x,...y]).size))}
function rebuild(){
 data=topics.map(([cat,key])=>{
 const rows=Object.values(archive).filter(a=>a.cat===cat && (a.date.startsWith('2026-') || $('unknown').checked)).sort((a,b)=>b.date.localeCompare(a.date)).slice(0,80);
 return {cat,key,title:key+' 뉴스',rise:rows.length,articles:rows.map((a,i)=>{
 const tone=/우려|악화|위기|급락|피해|논란/.test(a.title)?'부정':/개선|회복|성장|성과|기대/.test(a.title)?'긍정':'중립';
 const matches=rows.filter(b=>b.link!==a.link).map(b=>[sim(a.title,b.title),b.title]).sort((x,y)=>y[0]-x[0]);
 return [a.media,a.title,tone,tone==='중립'?'사실 전달':tone==='긍정'?'기대·성과':'우려·문제',matches[0]?.[0]||0,a.link,(a.date||'발행일 미확인')+' · '+a.p,matches[0]?.[1]||''];
 })};
 }).filter(d=>d.rise);render();
}

document.addEventListener('click',e=>{const el=e.target.closest('[data-action]');if(!el)return;const a=el.dataset.action;let m=a.match(/^(go|filter|toggle)\('([^']+)'\)$/);if(m){({go,filter,toggle}[m[1]])(m[2]);return;}m=a.match(/^compare\((\d+)\)$/);if(m)compare(+m[1]);else if(a.includes('modal'))$('modal').close();});
async function sync(){const x=await chrome.storage.local.get(['archive','status','last']);archive=x.archive||{};rebuild();$('status').textContent=x.last?'마지막 수집: '+new Date(x.last).toLocaleString('ko-KR')+' · 저장 '+Object.keys(archive).length+'건':'뉴스 탭을 열고 지금 갱신을 누르세요';$('sources').textContent=Object.entries(x.status||{}).map(([k,v])=>k+': '+v).join(' / ');}
$('unknown').onchange=rebuild;
$('refresh').onclick=async()=>{$('refresh').disabled=true;try{const r=await chrome.runtime.sendMessage({type:'collect'});if(!r?.ok)throw Error(r?.error||'수집 실패');await sync();}catch(e){$('status').textContent=e.message;}finally{$('refresh').disabled=false;}};
chrome.storage.onChanged.addListener(()=>sync());sync();
