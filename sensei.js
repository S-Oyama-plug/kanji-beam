// 先生用の画面：記録の一覧、伸び、順位、CSV
/* ---- 先生用の画面 ---- */
let REC=new Map(),tdb=null,mode='',sel='',busy=false,TK='';
const tstat=t=>$('tstat').textContent=t;
const fmt=(t,time=true)=>{const d=new Date(t*1000),p=n=>String(n).padStart(2,'0');return`${d.getFullYear()}/${p(d.getMonth()+1)}/${p(d.getDate())}`+(time?` ${p(d.getHours())}:${p(d.getMinutes())}`:'')};
/* ---- 今日の参加コード（先生がボタンで出す。その日だけ使える） ---- */
let DC={},DAY='';
const OLD='受け取り口のプログラムが古いままです。手順書の「参加コード方式に切りかえる」のとおり、Code.gs を入れかえてデプロイを新しいバージョンに更新してください。';
$('dk').innerHTML=Array.from({length:9},(_,i)=>`<option${store.get('dk','1')==i+1?' selected':''}>${i+1}</option>`).join('');
const dayJa=d=>{const[y,m,dd]=d.split('-').map(Number);return`${m}月${dd}日（${'日月火水木金土'[new Date(y,m-1,dd).getDay()]}）`};
function drawCodes(){const ks=Object.keys(DC).sort((a,b)=>a-b),k=$('dk').value;$('dcodes').innerHTML=ks.map(c=>`<div>${c}組<b>${DC[c]}</b></div>`).join('');
 $('dbig').disabled=$('dnew').disabled=!DC[k];$('dmsg').textContent=DAY?(ks.length?`${dayJa(DAY)}のコードです。`:`${dayJa(DAY)}のコードはまだ出していません。`):''}
async function loadCodes(){$('daybox').hidden=false;try{const r=await api({a:'codes',t:TK});if(r.ok){DC=r.codes||{};DAY=r.day;drawCodes()}else $('dmsg').textContent=r.err==='bad'?OLD:''}catch{}}
async function issue(renew){const c=$('dk').value;$('dmsg').textContent='コードを出しています…';
 try{const r=await api({a:'issue',t:TK,c:+c,renew:!!renew});if(!r.ok){$('dmsg').textContent=r.err==='bad'?OLD:r.err==='key'?'先生用コードが違います。':'コードを出せませんでした。しばらくしてからもう一度押してください。';return}
  DC[r.c]=r.code;DAY=r.day;drawCodes();$('dmsg').textContent=`${dayJa(r.day)}の${r.c}組のコードは ${r.code} です。`+(renew?'前のコードは使えなくなりました。':'')}
 catch{$('dmsg').textContent='受け取り口につながりませんでした。通信を確かめてください。'}}
$('dk').onchange=()=>{store.set('dk',$('dk').value);drawCodes()};
$('dgo').onclick=()=>issue(false);
$('dnew').onclick=()=>{if(confirm(`${$('dk').value}組の今日のコードを作り直しますか？いまのコードは使えなくなります。`))issue(true)};
$('dbig').onclick=()=>{const c=$('dk').value;$('dft').textContent=`${dayJa(DAY)}　${c}組の参加コード`;$('dfc').textContent=DC[c];$('dfull').hidden=false;$('dclose').focus()};
$('dclose').onclick=$('dfull').onclick=e=>{if(e.target===$('dfull')||e.target===$('dclose'))$('dfull').hidden=true};
function openTeacher(){stopListen();G=null;show('teacher');if(!mode)initStore();render()}
async function loadGas(){TK=$('tkey').value.trim();if(!TK)return tstat('先生用コードを入れて「開く」を押してください。');busy=true;tstat('記録を読みこんでいます…');
 try{const r=await api({a:'list',t:TK});if(!r.ok){tstat(r.err==='key'?'先生用コードが違います。スプレッドシートの「設定」シートのB1を確かめてください。':r.err==='locked'?'まちがいが続いたため、しばらく開けません。10分ほど待ってください。':'記録を読みこめませんでした。');if(r.err==='key')store.set('tkey','');busy=false;return}
  store.set('tkey',TK);loadCodes();REC=new Map();for(const x of r.r){const v=valid(x);if(v)REC.set(v.i,v)}mode='gas';const d=new Date();tstat(`${d.getHours()}時${String(d.getMinutes()).padStart(2,'0')}分に読みこみました。記録は先生のGoogleスプレッドシートに保存されています。新しい記録を見るときは「最新にする」を押してください。`)}
 catch{tstat('受け取り口につながりませんでした。通信と、config.js のURLを確かめてください。')}busy=false;render()}
$('tkeygo').onclick=$('treload').onclick=()=>{if(!busy)loadGas()};$('tkey').onkeydown=e=>{if(e.key==='Enter')$('tkeygo').click()};
async function initStore(){if(EP){mode='wait';$('tkeybox').hidden=false;$('tkey').value=store.get('tkey','');if($('tkey').value)loadGas();else tstat('先生用コードを入れて「開く」を押してください。');return}
 mode='wait';tstat('記録を読みこんでいます…');let d=null;
 try{d=window.claude&&claude.use?await Promise.race([claude.use('db'),new Promise(r=>setTimeout(()=>r(null),15000))]):null}catch{d=null}
 if(!d){mode='local';for(const r of store.get('trec',[])){const v=valid(r);if(v)REC.set(v.i,v)}tstat('この画面では、記録をこの端末のブラウザに保存しています。ほかの端末からは見られません。');render();return}
 tdb=d;mode='db';const tm=setTimeout(()=>tstat('記録にまだつながりません。しばらくしてから開き直してください。'),10000);
 d.collection('kiroku').onSnapshot(s=>{if(!s.metadata.fromCache){clearTimeout(tm);tstat('記録は先生のClaudeアカウントのこのページに保存され、先生だけが見られます（児童の画面からは見えません）。')}
  REC=new Map();for(const x of s.docs){const v=valid(x.data());if(v)REC.set(x.id,v)}render()},
  e=>{clearTimeout(tm);tstat('記録を読みこめませんでした（'+e.code+'）。ページを開き直してください。')})}
const saveLocal=()=>store.set('trec',[...REC.values()]);
async function putMany(rs){let n=0;if(mode==='gas'){const r=await api({a:'add',t:TK,r:rs});if(!r.ok)throw{code:r.err,n:0};for(const x of rs)REC.set(x.i,x);return rs.length}
 for(const x of rs){try{if(mode==='db')await tdb.doc('kiroku/'+x.i).set(x);else REC.set(x.i,x)}catch(e){throw{code:e&&e.code,n}}n++;$('tinmsg').textContent=`取りこみ中… ${n}/${rs.length}`}return n}
async function dropMany(ids){let n=0;if(mode==='gas'){const r=await api({a:'del',t:TK,ids});if(!r.ok)throw{n:0};for(const i of ids)REC.delete(i);return ids.length}
 for(const i of ids){try{if(mode==='db')await tdb.doc('kiroku/'+i).delete();else REC.delete(i)}catch{throw{n}}n++}return n}
$('tin').onclick=async()=>{if(busy)return;if(mode==='wait'||!mode)return $('tinmsg').textContent=EP?'先に先生用コードを入れて「開く」を押してください。':'記録の読みこみが終わってから取りこんでください。';
 const recs=[];let bad=0;for(const m of $('paste').value.matchAll(/KB1\.([A-Za-z0-9_-]+)\.([0-9a-z]{1,8})/g)){const a=dec(m[1],m[2]);if(a)recs.push(...a);else bad++}
 const seen=new Set(),fresh=recs.filter(r=>!REC.has(r.i)&&!seen.has(r.i)&&seen.add(r.i));
 if(!recs.length&&!bad)return $('tinmsg').textContent='記録コードが見つかりませんでした。「KB1.」で始まる文字を貼りつけてください。';
 busy=true;let n=0,err='';
 if(fresh.length){$('tinmsg').textContent='取りこみ中…';try{n=await putMany(fresh)}catch(e){n=e.n||0;err=e.code==='quota_exceeded'?'保存できる量の上限に達しました。古い記録を消してください。':'一部を保存できませんでした。もう一度「取りこむ」を押してください。'}}
 if(mode==='local')saveLocal();busy=false;
 $('tinmsg').textContent=`${n}回分の記録を取りこみました。`+(recs.length-fresh.length?`（すでに取りこんだ記録や重なっていた記録${recs.length-fresh.length}回分は数えていません）`:'')+(bad?`　読み取れないコードが${bad}つありました。途中で切れていないか確かめてください。`:'')+(err?'　'+err:'');
 if(n&&!err)$('paste').value='';render()};
function rows(){const k=$('tk').value,p=+$('tp').value;let from=0;if(p){const d=new Date();d.setHours(0,0,0,0);d.setDate(d.getDate()-p+1);from=d.getTime()/1000}
 return[...REC.values()].filter(r=>(!k||r.c===+k)&&r.t>=from).sort((a,b)=>a.c-b.c||a.b-b.b||a.t-b.t)}
const rate=a=>{const n=a.reduce((s,r)=>s+r.n,0);return n?Math.round(100*a.reduce((s,r)=>s+r.o,0)/n)+'%':'-'};
const topBad=(a,n)=>{const m=new Map();for(const r of a)for(const w of r.x)m.set(w,(m.get(w)||0)+1);return[...m].sort((x,y)=>y[1]-x[1]).slice(0,n)};
const td=(t,c)=>{const e=document.createElement('td');e.textContent=t;if(c)e.className=c;return e};
function render(){if($('teacher').hidden)return;
 const ks=[...new Set([...REC.values()].map(r=>r.c))].sort((a,b)=>a-b),kv=$('tk').value;
 $('tk').innerHTML='<option value="">すべて</option>'+ks.map(k=>`<option value="${k}"${String(k)===kv?' selected':''}>${k}組</option>`).join('');
 const a=rows(),by=new Map();for(const r of a){const key=r.c+'-'+r.b;if(!by.has(key))by.set(key,[]);by.get(key).push(r)}
 $('tstats').innerHTML='';for(const[l,v]of[['児童',by.size+'人'],['遊んだ回数',a.length+'回'],['正答率',rate(a)],['平均点',a.length?Math.round(a.reduce((s,r)=>s+r.p,0)/a.length)+'点':'-']]){const d=document.createElement('div'),b=document.createElement('b');b.textContent=v;d.append(l,b);$('tstats').append(d)}
 const tb=$('tsum').tBodies[0];tb.textContent='';
 for(const[key,list]of by){const tr=document.createElement('tr'),last=list[list.length-1];tr.dataset.k=key;if(key===sel)tr.className='pick';tr.tabIndex=0;
  tr.append(td(list[0].c+'組'),td(list[0].b+'番'),td(list.length+'回'),td(Math.max(...list.map(r=>r.p))+'点'),td(rate(list)),td(fmt(last.t,false)),td(topBad(list,3).map(([w,c])=>c>1?`${w}(${c})`:w).join('、')||'なし','w'));tb.append(tr)}
 $('tnone').textContent=mode==='wait'?'':REC.size?(a.length?'行を選ぶと、その児童の記録が下に出ます。':'この条件の記録はありません。'):'まだ記録がありません。上の欄に記録コードを貼りつけてください。';
 $('tsum').hidden=!a.length;
 const det=$('tdet');det.textContent='';const mine=by.get(sel);
 if(mine){const h=document.createElement('h3');h.textContent=`${mine[0].c}組${mine[0].b}番の記録（${mine.length}回）`;
  const tbl=document.createElement('table');tbl.innerHTML='<thead><tr><th>日時</th><th>問題</th><th>速さ</th><th>得点</th><th>正答</th><th>最高連続</th><th>間違えた漢字</th><th></th></tr></thead>';const b=tbl.createTBody();
  for(const r of[...mine].reverse()){const tr=document.createElement('tr');tr.append(td(fmt(r.t)),td(label('lv',r.l)+(r.r?'（やり直し）':'')),td(label('sp',String(r.s))),td(r.p+'点'),td(`${r.o}/${r.n}`),td(r.m),td(r.x.join('、')||'なし','w'));
   const c=document.createElement('td'),x=document.createElement('button');x.textContent='消す';x.className='danger';x.dataset.del=r.i;c.append(x);tr.append(c);b.append(tr)}
  const wrap=document.createElement('div');wrap.className='scroll';wrap.append(tbl);det.append(h,growth(mine,det.clientWidth||600),wrap)}
 const bad=topBad(a,20),mx=bad.length?bad[0][1]:1;$('tbad').textContent='';
 for(const[w,c]of bad){const d=document.createElement('div'),s=document.createElement('span'),bar=document.createElement('div'),i=document.createElement('i'),n=document.createElement('em');
  s.textContent=w;i.style.width=(100*c/mx)+'%';bar.style.display='block';bar.append(i);n.textContent=c+'回';n.style.fontStyle='normal';d.append(s,bar,n);$('tbad').append(d)}
 if(!bad.length)$('tbad').textContent='まだありません。';
 $('tclear').disabled=$('tcsv').disabled=$('tcopy').disabled=!a.length;rank()}
const condName=c=>{const[l,sp]=c.split('|');return label('lv',l)+'・'+label('sp',sp)};
let rper='today';
function rank(){const k=$('tk').value,base=[...REC.values()].filter(r=>(!k||r.c===+k)&&!r.r),d0=new Date();d0.setHours(0,0,0,0);
 const pool=rper==='today'?base.filter(r=>r.t>=d0.getTime()/1000):base,cnt=new Map();for(const r of pool){const c=r.l+'|'+r.s;cnt.set(c,(cnt.get(c)||0)+1)}
 const conds=[...cnt].sort((a,b)=>b[1]-a[1]).map(x=>x[0]),cur=conds.includes($('rcond').value)?$('rcond').value:conds[0]||'';
 $('rcond').innerHTML=conds.map(c=>`<option value="${c}"${c===cur?' selected':''}>${condName(c)}（${cnt.get(c)}回）</option>`).join('');$('rcond').disabled=!conds.length;
 const by=new Map();for(const r of pool){if(r.l+'|'+r.s!==cur)continue;const key=r.c+'-'+r.b;if(!by.has(key))by.set(key,[]);by.get(key).push(r)}
 const list=[...by.values()].map(a=>({c:a[0].c,b:a[0].b,p:Math.max(...a.map(r=>r.p)),n:a.length,rt:rate(a)})).sort((x,y)=>y.p-x.p||x.c-y.c||x.b-y.b);
 const tb=$('rank').tBodies[0];tb.textContent='';let rk=0;
 list.forEach((x,i)=>{if(!i||x.p!==list[i-1].p)rk=i+1;const tr=document.createElement('tr');if(rk<=3)tr.className='top';tr.append(td(rk+'位'),td(x.c+'組'),td(x.b+'番'),td(x.p+'点'),td(x.n+'回'),td(x.rt));tb.append(tr)});
 $('rank').hidden=!list.length;
 $('rnote').textContent=list.length?`${k?k+'組':'全学級'}・${rper==='today'?'今日':'これまで'}・${condName(cur)}で遊んだ児童の、最高点の順位です。問題と速さがちがうと点数をくらべられないので、条件ごとに分けています。やり直しの回は数えません。`:rper==='today'?'今日の記録はまだありません。':'まだ記録がありません。'}
$('rper').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;rper=b.dataset.p;for(const x of $('rper').children)x.setAttribute('aria-pressed',x===b);rank()});
$('rcond').onchange=rank;
function growth(mine,W){const box=document.createElement('div');box.className='grow';const a=[...mine].sort((x,y)=>x.t-y.t);
 const pc=r=>r.n?Math.round(100*r.o/r.n):0,avg=l=>l.length?Math.round(l.reduce((s,r)=>s+pc(r),0)/l.length):0;
 const p=document.createElement('p');
 if(a.length>=2){const n=Math.min(5,Math.floor(a.length/2)),f=avg(a.slice(0,n)),l=avg(a.slice(-n)),d=l-f;p.textContent=`正答率：はじめの${n}回の平均 ${f}% → 最近の${n}回の平均 ${l}%（${d>0?'+'+d:d}ポイント）`}
 else p.textContent='記録が2回以上になると、伸びがわかります。';
 const cnt=new Map();for(const r of a){const c=r.l+'|'+r.s;cnt.set(c,(cnt.get(c)||0)+1)}const main=[...cnt].sort((x,y)=>y[1]-x[1])[0][0],m=a.filter(r=>r.l+'|'+r.s===main);
 const p2=document.createElement('p');p2.textContent=m.length>=2?`得点（${condName(main)}）：1回目 ${m[0].p}点 → いちばん新しい回 ${m[m.length-1].p}点、最高 ${Math.max(...m.map(r=>r.p))}点`:'';
 box.append(p,p2);if(a.length<2)return box;
 const H=200,L=40,R=12,T=10,B=26,w=Math.max(200,W)-L-R,h=H-T-B,X=i=>L+(a.length===1?w/2:i*w/(a.length-1)),Y=v=>T+h-h*v/100;
 let g='';for(const v of[0,50,100])g+=`<line x1="${L}" x2="${L+w}" y1="${Y(v)}" y2="${Y(v)}" stroke="#e8d8e4" stroke-width="1"/><text x="${L-6}" y="${Y(v)+4}" text-anchor="end">${v}%</text>`;
 g+=`<polyline fill="none" stroke="#f0502f" stroke-width="2" stroke-linejoin="round" points="${a.map((r,i)=>X(i)+','+Y(pc(r))).join(' ')}"/>`;
 a.forEach((r,i)=>{g+=`<g><circle class="pt" cx="${X(i)}" cy="${Y(pc(r))}" r="5"/><circle class="hit" cx="${X(i)}" cy="${Y(pc(r))}" r="14"><title>${fmt(r.t)}　${condName(r.l+'|'+r.s)}　正答率${pc(r)}%（${r.o}/${r.n}）　${r.p}点</title></circle></g>`});
 g+=`<text x="${L}" y="${H-6}">${fmt(a[0].t,false)}</text><text x="${L+w}" y="${H-6}" text-anchor="end">${fmt(a[a.length-1].t,false)}</text>`;
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox',`0 0 ${L+w+R} ${H}`);svg.setAttribute('role','img');svg.setAttribute('aria-label','1回ごとの正答率の移り変わり');svg.innerHTML=g;box.append(svg);return box}
$('tsum').addEventListener('click',e=>{const tr=e.target.closest('tbody tr');if(!tr)return;sel=sel===tr.dataset.k?'':tr.dataset.k;render();if(sel)$('tdet').scrollIntoView({block:'nearest'})});
$('tsum').addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.matches('tbody tr'))e.target.click()});
$('tk').onchange=$('tp').onchange=()=>{sel='';render()};
const arm=(b,f)=>{if(b.dataset.arm){delete b.dataset.arm;return f()}const t=b.textContent;b.dataset.arm=1;b.textContent='もう一度押すと消します';setTimeout(()=>{if(b.dataset.arm){delete b.dataset.arm;b.textContent=t}},4000)};
$('tdet').addEventListener('click',e=>{const b=e.target.closest('[data-del]');if(!b||busy)return;arm(b,async()=>{busy=true;try{await dropMany([b.dataset.del])}catch{$('tinmsg').textContent='消せませんでした。'}if(mode==='local')saveLocal();busy=false;render()})});
$('tclear').onclick=()=>{if(busy)return;const b=$('tclear'),a=rows();if(!b.dataset.arm){b.textContent=`表示中の${a.length}回分を消す（もう一度押す）`}
 arm(b,async()=>{busy=true;let n=0;try{n=await dropMany(a.map(r=>r.i))}catch(e){n=e.n||0}if(mode==='local')saveLocal();busy=false;b.textContent='表示中の記録を消す';sel='';$('tinmsg').textContent=`${n}回分の記録を消しました。`;render()});
 if(b.dataset.arm)b.textContent=`表示中の${a.length}回分を消す（もう一度押す）`;else b.textContent='表示中の記録を消す'};
function csv(){const q=v=>/[",\n]/.test(v=String(v))?'"'+v.replace(/"/g,'""')+'"':v;
 return'\ufeff'+[['組','番号','日時','問題','速さ','得点','正答数','問題数','最高連続','やり直し','間違えた漢字'],...rows().map(r=>[r.c,r.b,fmt(r.t),label('lv',r.l),label('sp',String(r.s)),r.p,r.o,r.n,r.m,r.r?'はい':'',r.x.join('、')])].map(l=>l.map(q).join(',')).join('\r\n')}
let dl=null;if(window.claude&&claude.use)claude.use('downloads').then(d=>{dl=d;$('tcsv').hidden=!d}).catch(()=>{$('tcsv').hidden=true});else $('tcsv').hidden=true;
$('tcsv').onclick=async()=>{if(!dl)return;const d=new Date(),p=n=>String(n).padStart(2,'0');try{await dl.save({filename:`漢字ビーム記録_${d.getFullYear()}${p(d.getMonth()+1)}${p(d.getDate())}.csv`,data:csv()})}catch{$('tinmsg').textContent='保存されませんでした。「CSVをコピー」も使えます。'}};
$('tcopy').onclick=async()=>{try{await navigator.clipboard.writeText(csv().slice(1));$('tcopy').textContent='コピーしました'}catch{$('tcopy').textContent='コピーできませんでした'}setTimeout(()=>$('tcopy').textContent='CSVをコピー',2500)};
$('tback').onclick=()=>{history.replaceState(null,'',location.pathname+location.search);home()};
const route=()=>{if(location.hash==='#sensei')openTeacher()};addEventListener('hashchange',route);
home();route();requestAnimationFrame(frame);
