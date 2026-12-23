// 漢字ビーム本体：ホーム、ステージ、チャレンジ、練習、入力、経験値とメダル、ガチャ、記録の送信
const $=i=>document.getElementById(i);
const store={get(k,d){try{const v=localStorage.getItem('kb-'+k);return v===null?d:JSON.parse(v)}catch{return d}},set(k,v){try{localStorage.setItem('kb-'+k,JSON.stringify(v))}catch{}}};
const shuffle=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=0|rnd(i+1);[a[i],a[j]]=[a[j],a[i]]}return a};
const hira=s=>s.replace(/[ァ-ヶ]/g,c=>String.fromCharCode(c.charCodeAt(0)-96));
const today=()=>{const d=new Date();return d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate()};
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

/* ---- 設定 ---- */
// 記録の s は 20/12/7 が速さ（ステージ）、0 がチャレンジ（先生の画面の受け取り口と形をそろえている）
const OPT={lv:[['g1','1年'],['g2','2年'],['g3','3年'],['g4','4年'],['g5','5年'],['g6','6年'],['mix','全学年'],['jh','中学'],['hd','難読'],['own','自作']],
 sp:[['0','チャレンジ5分'],['20','ゆっくり'],['12','ふつう'],['7','はやい']],kb:[['r','ローマ字'],['k','かな']],bd:[['1','出す'],['0','出さない']],snd:[['0','なし'],['1','あり']]};
const label=(k,v)=>(OPT[k].find(o=>o[0]===v)||['',''])[1];
const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
if(SR)OPT.kb.push(['v','声']);
const S=Object.assign({gr:'3',unit:0,sp:'12',kb:'r',bd:matchMedia('(pointer:coarse)').matches?'1':'0',snd:'1'},store.get('set',{}));
if(!S.v2){S.sp='12';S.v2=1} // 速さのはじめの値を「ふつう」にする（前の版で保存した値も一度だけそろえる）
if(typeof S.snd==='boolean')S.snd=S.snd?'1':'0';if(!['20','12','7'].includes(S.sp))S.sp='12';if(!store.get('set',{}).gr&&/^g[1-6]$/.test(S.lv))S.gr=S.lv[1];if(!/^([1-6]|jh|hd)$/.test(S.gr))S.gr='3';S.unit=+S.unit||0;if(!TANGEN['g'+S.gr]||S.unit>TANGEN['g'+S.gr].length)S.unit=0;if(!SR&&S.kb==='v')S.kb='r';delete S.pl;delete S.lv;
const PR0={xp:0,medal:0,used:0,clear:{},best:{},pl:0,item:{},eq:{},dup:0,day:'',tm:{},plays:0,kills:0,t:0};
const PR=Object.assign(JSON.parse(JSON.stringify(PR0)),store.get('prog',{}));
// 学級コードで入っているとき、保存のたびに「先生に送る前」の印を付ける（漢字パンチと同じ）
let LG=null,dirty=false;try{LG=JSON.parse(localStorage.getItem('kb-login')||'null')}catch{}
const raw=()=>{store.set('set',S);store.set('prog',PR)},save=()=>{PR.t=Date.now();dirty=!!LG;raw()};
const wallet=()=>PR.medal-PR.used,GACHA=10,PITY=3;
const lvOf=xp=>Math.floor(Math.sqrt(xp/50))+1,xpFor=l=>50*(l-1)**2;
const hasPlane=i=>lvOf(PR.xp)>=PLANES[i].lv;
const kinds=()=>KAZARI.slice(0,LAST).filter((z,i)=>PR.item[i]).length;
if(!hasPlane(PR.pl))PR.pl=0;

/* ---- 問題 ---- */
// 学年と「最近勉強した単元」までの問題を出す。少なすぎるときは前の学年の問題もまぜる
// 中学・難読は単元がなく、言葉だけを出す
const MIN=30,KAN=gr=>/^[1-6]$/.test(gr),grName=gr=>gr=='jh'?'中学':gr=='hd'?'難読':gr+'年',
 items=gr=>KAN(gr)?MONDAI['g'+gr].map(([u,s,w,y])=>({g:+gr,u,s,w,y:[y]})):WORDS2[gr].split(/\s+/).map(x=>{const[w,y]=x.split(':');return{g:gr,u:0,s:'【'+w+'】',w,y:y.split('/')}});
function pool(gr,unit){let p=items(gr).filter(q=>!unit||q.u<=unit);if(p.length<MIN&&KAN(gr)&&gr>1)p=p.concat(items(gr-1));return p}
function stages(gr,unit){const p=pool(gr,unit),L=[];for(let i=0;i<p.length;i+=10)L.push(p.slice(i,i+10));const z=L[L.length-1];if(L.length>1&&z.length<10)z.push(...p.slice(0,10-z.length));return L}
const unitName=(gr,u)=>u?`${u}. ${TANGEN['g'+gr][u-1]} まで`:KAN(gr)?`${gr}年の漢字全部`:`${grName(gr)}の言葉全部`;
const mixed=(gr,unit)=>KAN(gr)&&gr>1&&unit&&items(gr).filter(q=>q.u<=unit).length<MIN;
const imi=w=>IMI[w]||'';
const cardHTML=q=>esc(q.s).replace('【'+esc(q.w)+'】',`<b>${esc(q.w)}</b>`);

/* ---- 画面の切りかえ ---- */
function show(id){for(const v of document.querySelectorAll('main.v'))v.hidden=v.id!==id}
document.addEventListener('click',e=>{if(e.target.closest('[data-home]'))home()});

/* ---- 音 ---- */
let ac;function tone(f,d=.12,type='square',to=f,v=.07,at=0){if(S.snd!=='1')return;try{ac=ac||new(window.AudioContext||webkitAudioContext)();if(ac.state==='suspended')ac.resume();const t=ac.currentTime+at,o=ac.createOscillator(),gn=ac.createGain();o.type=type;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(to,t+d);gn.gain.setValueAtTime(v,t);gn.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(gn).connect(ac.destination);o.start(t);o.stop(t+d)}catch{}}
const SE={ok(){tone(1400,.18,'sawtooth',300);tone(160,.4,'triangle',40,.25,.12);tone(880,.1,'square',880,.05,.2);tone(1320,.18,'square',1320,.05,.3)},ng(){tone(220,.25,'square',150)},dmg(){tone(150,.5,'sawtooth',45,.18)},
 stage(){[523,659,784].forEach((f,i)=>tone(f,.14,'triangle',f,.12,i*.12))},ko(){tone(900,.6,'sawtooth',60,.12);[392,523,659,784,1047].forEach((f,i)=>tone(f,.16,'square',f,.06,.5+i*.09))},
 clear(){[523,659,784,1047,784,1047].forEach((f,i)=>tone(f,.2,'triangle',f,.14,i*.15))},lv(){[659,784,988,1319].forEach((f,i)=>tone(f,.18,'triangle',f,.12,i*.1))},key(){tone(700,.03,'square',700,.025)}};

/* ---- ホーム ---- */
let homeW=0,G=null;
function segs(){$('s-gr').innerHTML=['1','2','3','4','5','6','jh','hd'].map(n=>`<button data-v="${n}" aria-pressed="${S.gr==n}">${grName(n)}</button>`).join('');
 for(const k of['sp','kb','bd','snd']){const L=k==='sp'?OPT.sp.slice(1):OPT[k];$('s-'+k).innerHTML=L.map(([v,n])=>`<button data-v="${v}" aria-pressed="${S[k]===v}">${n}</button>`).join('')}
 $('unitbox').hidden=!KAN(S.gr);if(KAN(S.gr))$('unit').innerHTML=`<option value="0">えらばない（${S.gr}年の漢字全部）</option>`+TANGEN['g'+S.gr].map((t,i)=>`<option value="${i+1}"${S.unit===i+1?' selected':''}>${i+1}. ${esc(t)} まで</option>`).join('');
 const n=pool(S.gr,S.unit).length;$('pn').textContent=`${n}問`+(mixed(S.gr,S.unit)?`（習った漢字が少ないので、${S.gr-1}年の問題もまぜます）`:'')}
for(const k of['gr','sp','kb','bd','snd'])$('s-'+k).onclick=e=>{const b=e.target.closest('button');if(!b)return;if(k==='gr'&&S.gr!==b.dataset.v)S.unit=0;S[k]=b.dataset.v;save();home(true);$('s-'+k).querySelector(`[data-v="${S[k]}"]`).focus();if(k==='snd')tone(660,.1)};
$('unit').onchange=e=>{S.unit=+e.target.value;save();home(true)};
const bkey=()=>S.gr+'-'+S.unit;
function home(keep){G=null;paused=false;stopListen();show('home');if(!keep)homeW++;netMark();
 const l=lvOf(PR.xp),nx=PLANES.find(p=>p.lv>l),a=xpFor(l),b=xpFor(l+1);
 $('medal').innerHTML=`<i class="md"></i><strong>${wallet()}</strong>まい　<span style="color:#7ad0ff">Lv.<strong>${l}</strong></span><div class="bar x"><i style="width:${Math.min(100,(PR.xp-a)/(b-a)*100)}%"></i></div>${nx?`Lv.${nx.lv}で「${nx.n}」に乗れる`:'飛行機が全部そろった！'}<br>${wallet()>=GACHA?'ガチャを回せるよ！':`あと${GACHA-wallet()}まいでガチャ`}`;
 segs();const bk=PR.best[bkey()];$('bestTxt').textContent=`5分で何問読めるか、自己ベストに挑戦。${bk?`いまのベストは${bk}問。`:''}`;
 $('gaB').textContent=`${kinds()}/${LAST}`;$('plB').textContent=`${PLANES.filter((p,i)=>hasPlane(i)).length}/${PLANES.length}`}
$('cards').onclick=e=>{const b=e.target.closest('[data-m]');if(!b)return;tone(500,.05);const m=b.dataset.m;
 if(m==='stage')pickStage(S.gr,S.unit);else if(m==='chal')start('chal',{});else if(m==='prac')start('prac',{});else if(m==='gacha')gacha();else if(m==='plane')planes()};
for(const[c,d]of[['l',-1],['r',1]])document.querySelector('.ar.'+c).onclick=()=>{const cards=$('cards'),L=[...cards.children],m=cards.scrollLeft+cards.clientWidth/2,i=L.reduce((a,b,j)=>Math.abs(b.offsetLeft+b.offsetWidth/2-m)<Math.abs(L[a].offsetLeft+L[a].offsetWidth/2-m)?j:a,0),t=L[(i+d+L.length)%L.length];cards.scrollTo({left:t.offsetLeft+t.offsetWidth/2-cards.clientWidth/2,behavior:calm?'auto':'smooth'})};

/* ---- ステージをえらぶ ---- */
function pickStage(gr,unit){const L=stages(gr,unit);if(!L.length)return home();show('pick');$('pickT').textContent=`ステージ　${grName(gr)}`;$('list1').className='s';
 $('pickN').textContent=`${unitName(gr,unit)}　${L.length}ステージ。どこからでも遊べるよ。速さ：${label('sp',S.sp)}`+(mixed(gr,unit)?`　${gr-1}年の問題もまざるよ。`:'');
 $('list1').innerHTML=L.map((s,i)=>{const c=PR.clear[gr+'-'+unit+'-'+i]||0;return`<button data-i="${i}" class="${c?'c'+c:''}"><span class="no t">${i+1}</span>${ST[i%5].n}<br><b>${c?'クリア'+c:'まだ'}</b><small>妖怪のHP ${s.length}</small></button>`}).join('');
 $('list1').onclick=e=>{const b=e.target.closest('[data-i]');if(b)start('stage',{gr,unit,stage:+b.dataset.i})}}

/* ---- ひこうき ---- */
function planes(){show('pick');const l=lvOf(PR.xp);$('pickT').textContent=`ひこうき ${PLANES.filter((p,i)=>hasPlane(i)).length}/${PLANES.length}`;$('pickN').textContent=`いまLv.${l}（経験値${PR.xp}）。読めた言葉の数だけ経験値がたまるよ。`;$('list1').className='z';
 $('list1').innerHTML=PLANES.map((p,i)=>hasPlane(i)?`<button data-i="${i}" aria-pressed="${i===PR.pl}"><img alt="" src="${planeIcon(i,PR.eq)}">${p.n}</button>`:`<button class="lk" disabled><img alt="" src="${planeIcon(i)}">？？？<small>Lv.${p.lv}で乗れる</small></button>`).join('');
 $('list1').onclick=e=>{const b=e.target.closest('[data-i]');if(!b)return;PR.pl=+b.dataset.i;save();tone(880,.08);planes()}}

/* ---- ガチャ ---- */
const machine=()=>`<svg viewBox="0 0 200 260" aria-hidden="true"><rect x="40" y="150" width="120" height="100" rx="14" fill="#e0457f" stroke="#17131f" stroke-width="6"/><circle cx="100" cy="85" r="75" fill="#bfeaff" stroke="#17131f" stroke-width="6"/>${[[70,70,'#ffe14a'],[115,60,'#ff5a7a'],[90,110,'#2fd06b'],[130,100,'#3fb6ff'],[60,115,'#a45cff'],[100,40,'#ff7a1a']].map(([x,y,c])=>`<circle cx="${x}" cy="${y}" r="17" fill="${c}" stroke="#17131f" stroke-width="4"/>`).join('')}<circle cx="100" cy="195" r="24" fill="#fff" stroke="#17131f" stroke-width="5"/><rect x="88" y="190" width="24" height="10" rx="4" fill="#17131f"/><rect x="72" y="228" width="56" height="14" rx="6" fill="#17131f"/></svg>`;
let gGot=-1;
function gacha(){show('gacha');$('gres').hidden=true;const w=wallet();$('gm').innerHTML=machine();$('gv').innerHTML=`<img alt="いまの飛行機" src="${planeIcon(PR.pl,PR.eq)}">`;$('gw').innerHTML=`<i class="md"></i>使えるメダル ${w}まい`;$('gp').disabled=w<GACHA;
 $('gh').textContent=(w<GACHA?`あと${GACHA-w}まいで回せるよ。`:'')+'どの飾りも同じ確率で出る。';$('gn').textContent=`飾り ${kinds()}/${LAST}`;
 let h='';for(const s of Object.keys(SLOTS)){h+=`<h3>${SLOTS[s]}</h3>`;KAZARI.forEach((z,i)=>{if(z.s!==s)return;const n=PR.item[i]||0;h+=n?`<button data-i="${i}" class="${z.sp?'sp':''}" aria-pressed="${PR.eq[z.s]===i}"><img alt="" src="${itemIcon(i)}">${z.n}${n>1?`<em>×${n}</em>`:''}</button>`:`<button disabled class="${z.sp?'sp':''}"><img alt="" src="${itemIcon(i)}">${z.sp?'全部そろえると…':'？？？'}</button>`})}
 $('glist').innerHTML=h}
const wear=(i,on)=>{const s=KAZARI[i].s;if(on)PR.eq[s]=i;else delete PR.eq[s];save()};
$('glist').onclick=e=>{const b=e.target.closest('[data-i]');if(!b)return;const i=+b.dataset.i,t=$('gacha').scrollTop;wear(i,PR.eq[KAZARI[i].s]!==i);gacha();$('gacha').scrollTop=t};
function gshow(i,isNew){gGot=i;const z=KAZARI[i];$('gr1').innerHTML=`<img alt="" src="${itemIcon(i)}">`;$('gr2').textContent=z.n;$('gr3').textContent=(z.sp?'コンプリートおめでとう！ 特別な飾りだ！':isNew?`新しい飾り！（${kinds()}/${LAST}）`:`もう持っているよ（×${PR.item[i]}）`)+`　つける場所：${SLOTS[z.s]}`;$('gwear').hidden=PR.eq[z.s]===i;$('gres').hidden=false;z.sp||isNew?SE.lv():SE.ng()}
$('gp').onclick=()=>{if(wallet()<GACHA)return;PR.used+=GACHA;const all=[...Array(LAST).keys()],nw=all.filter(i=>!PR.item[i]);
 const i=shuffle(nw.length&&PR.dup>=PITY?nw:all)[0],isNew=!PR.item[i];PR.dup=isNew?0:PR.dup+1;PR.item[i]=(PR.item[i]||0)+1;save();$('gp').disabled=true;$('gm').className='';void $('gm').offsetWidth;$('gm').className='sp';tone(300,.4,'triangle',900,.15);setTimeout(()=>{gacha();gshow(i,isNew)},calm?0:550)};
const gnext=()=>{$('gres').hidden=true;if(kinds()===LAST&&!PR.item[LAST]){PR.item[LAST]=1;save();gacha();gshow(LAST,true)}else gacha()};
$('gwear').onclick=()=>{wear(gGot,true);gnext()};$('gclose').onclick=gnext;

/* ---- ローマ字 → かな ---- */
const R={"n'":'ん',xn:'ん','-':'ー',ya:'や',yu:'ゆ',yo:'よ',wa:'わ',wo:'を',wi:'うぃ',we:'うぇ',shi:'し',chi:'ち',tsu:'つ',fu:'ふ',ji:'じ',fa:'ふぁ',fi:'ふぃ',fe:'ふぇ',fo:'ふぉ',va:'ゔぁ',vi:'ゔぃ',vu:'ゔ',ve:'ゔぇ',vo:'ゔぉ',thi:'てぃ',dhi:'でぃ',xtsu:'っ',ltsu:'っ'};
{const V='aiueo';for(const l of['|あいうえお','k|かきくけこ','s|さしすせそ','t|たちつてと','n|なにぬねの','h|はひふへほ','m|まみむめも','r|らりるれろ','g|がぎぐげご','z|ざじずぜぞ','d|だぢづでど','b|ばびぶべぼ','p|ぱぴぷぺぽ','x|ぁぃぅぇぉ','l|ぁぃぅぇぉ']){const[c,k]=l.split('|');[...k].forEach((x,i)=>R[c+V[i]]=x)}
for(const l of'ky き,gy ぎ,sy し,sh し,zy じ,jy じ,j じ,ty ち,ch ち,cy ち,dy ぢ,ny に,hy ひ,by び,py ぴ,my み,ry り'.split(',')){const[c,k]=l.split(' ');[...'ゃぃゅぇょ'].forEach((s,i)=>{if(!R[c+V[i]])R[c+V[i]]=k+s})}
for(const c of'xl')Object.assign(R,{[c+'ya']:'ゃ',[c+'yu']:'ゅ',[c+'yo']:'ょ',[c+'tu']:'っ'})}
/* buf には打った文字をそのまま入れ、表示と判定のたびに変換する。lenient は konnichi 型の「ん」も認める */
function conv(b,lenient){const out=[];let i=0;const put=(k,n,p)=>{out.push({k,raw:b.substr(i,n),p});i+=n};
 while(i<b.length){const c=b[i],x=b[i+1]||'';if(!/[a-z'-]/.test(c)){put(c,1);continue}
  let hit=0;for(let n=4;n>0;n--){const s=b.substr(i,n);if(s.length===n&&R[s]){put(R[s],n);hit=1;break}}if(hit)continue;
  if(c==='n'&&x==='n'){put('ん',lenient&&/[aiueoy]/.test(b[i+2]||'')?1:2)}
  else if(c==='n'&&x&&!/[aiueoy]/.test(x))put('ん',1);
  else if(/[a-z]/.test(c)&&(x===c||(c==='t'&&b.substr(i+1,2)==='ch')))put('っ',1);
  else put(c,1,true)}
 return out}
const read=(b,l)=>conv(b,l).map(t=>t.k).join('').replace(/n$/,'ん');
const JIS=Object.fromEntries('Digit1ぬ Digit2ふ Digit3あぁ Digit4うぅ Digit5えぇ Digit6おぉ Digit7やゃ Digit8ゆゅ Digit9よょ Digit0わを Minusほ Equalへ IntlYenー KeyQた KeyWて KeyEいぃ KeyRす KeyTか KeyYん KeyUな KeyIに KeyOら KeyPせ BracketLeft゛ BracketRight゜ KeyAち KeySと KeyDし KeyFは KeyGき KeyHく KeyJま KeyKの KeyLり Semicolonれ Quoteけ Backslashむ KeyZつっ KeyXさ KeyCそ KeyVひ KeyBこ KeyNみ KeyMも Commaね Periodる Slashめ IntlRoろ'.split(' ').map(s=>{const m=s.match(/^([A-Za-z]+\d?)(.)(.?)$/);return[m[1],[m[2],m[3]||m[2]]]}));
const CYC=['かが','きぎ','くぐ','けげ','こご','さざ','しじ','すず','せぜ','そぞ','ただ','ちぢ','つっづ','てで','とど','はばぱ','ひびぴ','ふぶぷ','へべぺ','ほぼぽ','やゃ','ゆゅ','よょ','あぁ','いぃ','うぅ','えぇ','おぉ'];
const DAK='かがきぎくぐけげこごさざしじすずせぜそぞただちぢつづてでとどはばひびふぶへべほぼ',HAN='はぱひぴふぷへぺほぽ';
function mod(kind){const s=read(buf),c=s.at(-1);if(!c)return;let n=c;if(kind==='cyc'){const r=CYC.find(r=>r.includes(c));if(r)n=r[(r.indexOf(c)+1)%r.length]}else{const t=kind==='゛'?DAK:HAN,i=t.indexOf(c);if(i>=0&&i%2===0)n=t[i+1]}buf=s.slice(0,-1)+n;drawBuf()}

/* ---- 入力 ---- */
let buf='',paused=false,beam=null;
const playing=()=>G&&!paused&&G.ph==='play';
const add=s=>{if(!playing()||buf.length>40)return;if(s==='゛'||s==='゜')return mod(s);buf+=s;SE.key();drawBuf()};
const del=()=>{const t=conv(buf);t.pop();buf=t.map(x=>x.raw).join('');drawBuf()};
function drawBuf(){const b=$('buf');b.textContent='';if(!buf){const q=G&&G.cur,h=q&&G.hint?q.y[0].slice(0,G.hint)+'…':'';const s=document.createElement('small');s.textContent=h?'ヒント：'+h:S.kb==='v'?'声で答えてね':'読みを入力';b.append(s);return}
 for(const t of conv(buf)){if(t.p){const i=document.createElement('i');i.textContent=t.k;b.append(i)}else b.append(t.k)}}
addEventListener('keydown',e=>{if(!G||$('game').hidden)return;if(e.key==='Escape'){e.preventDefault();return pause(!paused)}
 if(paused||e.ctrlKey||e.metaKey||e.altKey)return;
 if(!$('ans').hidden){if(e.key==='Enter'||e.code==='Space'){e.preventDefault();if(!e.repeat)ansNext()}return}
 if(e.key==='Enter'||e.code==='Enter'||e.code==='NumpadEnter'){e.preventDefault();if(!e.repeat)fire();return}
 if(e.code==='Backspace'){e.preventDefault();return del()}
 if(e.code==='Space'){e.preventDefault();if(!e.repeat)fire();return} // スペースキーもエンターと同じ「うつ」
 if(S.kb==='k'){const m=JIS[e.code];if(m){e.preventDefault();add(m[e.shiftKey?1:0])}return}
 let k=e.key.length===1?e.key.toLowerCase():/^Key[A-Z]$/.test(e.code)?e.code[3].toLowerCase():e.code==='Minus'?'-':'';
 if(/^[a-z'-]$/.test(k)){e.preventDefault();add(k)}});
{const cols=['わをんー゛','らりるれろ','や ゆ よ','まみむめも','はひふへほ','なにぬねの','たちつてと','さしすせそ','かきくけこ','あいうえお'];let h='';
for(let r=0;r<5;r++)for(const c of cols){const k=c[r];h+=k===' '?'<span></span>':k==='゛'?'<button class="v2" data-c="cyc" aria-label="濁点・半濁点・小さい字">゛゜小</button>':`<button data-c="${k}">${k}</button>`}
$('board').innerHTML=h}
$('board').addEventListener('pointerdown',e=>{const b=e.target.closest('button');if(!b)return;e.preventDefault();if(b.dataset.c==='cyc'){if(playing())mod('cyc')}else add(b.dataset.c)});
const tap=(id,f)=>$(id).onclick=()=>{$(id).blur();f()};

/* ---- 声で答える（ブラウザの音声認識が使える端末だけ） ---- */
let rec=null,listening=false;
const clean=t=>hira(String(t).replace(/[\s。、．，,.!?！？「」]/g,''));
function micUI(){$('mic').hidden=S.kb!=='v';$('mic').textContent=listening?'きいています…':'話して答える';$('mic').classList.toggle('on',listening)}
function stopListen(){if(rec&&listening){try{rec.abort()}catch{}}listening=false;micUI()}
function listen(){if(!SR||!playing())return;if(listening){try{rec.stop()}catch{}return}
 const q=G.cur;rec=new SR();rec.lang='ja-JP';rec.interimResults=true;rec.maxAlternatives=5;rec.continuous=false;listening=true;micUI();
 rec.onresult=e=>{const r=e.results[e.results.length-1],alts=[...r].map(a=>clean(a.transcript)).filter(Boolean);$('buf').textContent=alts[0]||'';if(!r.isFinal)return;
  if(!G||G.ph!=='play'||G.cur!==q)return;
  // 聞き取った候補のどれかが、読み（ひらがな・カタカナ）か問題の漢字と同じなら正解
  const hit=alts.map(a=>q.y.find(y=>y===a)||(a===q.w?q.y[0]:'')).find(Boolean);
  if(hit){buf=hit;fire();return}
  const heard=alts[0]||'';
  if(/^[ぁ-ゖー]+$/.test(heard)){buf=heard;fire();return} // ひらがなで聞き取れて読みがちがうときは、まちがいにする
  say(heard?`「${heard}」ときこえたよ。もう一度`:'ききとれなかったよ。もう一度',2);drawBuf()};
 rec.onerror=e=>{const m={'not-allowed':'マイクが使えません。キーボードで答えてね','service-not-allowed':'マイクが使えません。キーボードで答えてね','no-speech':'声がきこえなかったよ','network':'ネットにつながっていないので、声で答えられません','audio-capture':'マイクが見つかりません'}[e.error];if(m&&G)say(m,2.5)};
 rec.onend=()=>{listening=false;micUI()};
 try{rec.start()}catch{listening=false;micUI()}}
tap('mic',listen);tap('del',del);tap('fire',()=>fire());tap('hint',()=>hint());tap('pass',()=>{if(playing())miss(true)});
$('quit').onclick=()=>pause(true);$('cont').onclick=()=>pause(false);$('stop').onclick=()=>{const g=G;pause(false);if(g&&g.mode!=='prac'&&g.done.length)finish(false,true);else home()};
function pause(v){if(!G)return;if(v)stopListen();paused=v;$('pause').hidden=!v;if(v)$('cont').focus();else document.activeElement?.blur()}
document.addEventListener('visibilitychange',()=>{if(document.hidden&&G&&!$('game').hidden)pause(true)});

/* ---- ゲーム進行 ---- */
// 妖怪にはHPがある。正しく読むたびにHPが1へる。0になると妖怪をたおせる。
// 消えた言葉やパスした言葉は、ステージと練習ではあとでもう一度出る。
let lastStart=null;
const say=(t,d=0)=>{$('msg').textContent=t||'';if(G)G.mt=d},pop=(t,c='#fff',sm='')=>{const p=$('pop');p.innerHTML=t+(sm?`<small>${sm}</small>`:'');p.style.color=c;p.style.fontSize=`clamp(28px,${Math.min(8,96/[...t].length)}vw,90px)`;p.className='t';void p.offsetWidth;p.className='t a';if(G)G.pt=1.1};
function start(mode,o){const gr=o.gr||S.gr,unit=o.unit??S.unit;let q;
 if(mode==='stage')q=shuffle(stages(gr,unit)[o.stage]||[]);else if(o.list)q=shuffle(o.list);else q=shuffle(pool(gr,unit));
 if(!q.length)return home();if(mode==='prac'&&!o.list)q=q.slice(0,10);
 lastStart=[mode,o];stopListen();
 G={mode,gr,unit,stage:o.stage,custom:!!o.list,q,qi:-1,n:0,life:3,score:0,combo:0,max:0,done:[],ph:'',t:0,p:0,hint:0,lim:mode==='prac'?0:+S.sp,time:300,world:mode==='stage'?o.stage%5:mode==='chal'?0:0|rnd(5),xp0:PR.xp,md0:wallet(),gainMd:0,mt:0,pt:0,yx:0,yh:0,hpMax:mode==='chal'?10:q.length,hp:0,kills:0};
 if(PR.day!==today()){PR.day=today();PR.medal+=3;G.gainMd+=3;G.daily=1;save()}
 paused=false;parts=[];beam=null;show('game');$('pause').hidden=$('ans').hidden=true;$('board').hidden=S.bd!=='1';$('band').textContent='';micUI();intro()}
function intro(){G.ph='intro';G.t=0;G.hp=G.hpMax;G.cur=null;$('card').hidden=true;buf='';drawBuf();SE.stage();
 const s=ST[G.world];pop(G.mode==='stage'?`ステージ${G.stage+1}`:G.mode==='chal'?`${G.kills?'つぎの妖怪':'スタート'}`:'練習',G.mode==='prac'?'#8fe39b':'#ffe14a',`${s.n}　${s.y}があらわれた！`);hud()}
function nextQ(){stopListen();if(G.hp<=0)return ko();
 G.qi++;if(G.qi>=G.q.length){G.q=shuffle(G.q);G.qi=0}G.cur={...G.q[G.qi]};
 buf='';G.hint=0;G.p=0;G.t=0;G.ph='play';G.miss=0;G.ax=W*(.3+rnd(.4));G.ad=rnd(1)<.5?-1:1;$('cw').innerHTML=cardHTML(G.cur);$('card').hidden=false;$('card').style.opacity=1;say('');drawBuf();tone(240,.35,'sawtooth',900,.06);hud()}
function hint(){if(!playing())return;G.hint=Math.min(G.hint+1,G.cur.y[0].length);buf='';drawBuf()}
function fire(){if(!playing()||!buf)return;const q=G.cur,a=[read(buf),read(buf,true)],hitY=q.y.find(y=>a.includes(y));
 if(!hitY){G.miss=1;G.combo=0;buf='';beam={t:0,miss:1,s:rnd(1)<.5?-1:1};SE.ng();say('おしい、ちがう読み！',1.2);hud();return}
 G.combo++;G.max=Math.max(G.max,G.combo);const left=G.lim?1-G.p:0,pt=Math.round((100+100*left+Math.min(G.combo,10)*10)*(G.hint?.5:1));G.score+=pt;
 const xp=G.hint||G.miss?5:10;PR.xp+=xp;G.n++;G.done.push({w:q.w,y:q.y,s:q.s,ok:true,miss:G.miss,hint:G.hint});save();
 beam={t:0};G.ph='hit';G.t=0;G.boom=0;SE.ok();say('');pop(`+${pt}`,G.combo>2?'#ffb02e':'#fff',G.combo>1?`${G.combo}れんぞく！`:'');
 $('band').innerHTML=`<b>${esc(q.w)}</b>${esc(hitY)}　${esc(imi(q.w))}`;hud()}
function miss(pass){const q=G.cur;G.combo=0;G.n++;G.done.push({w:q.w,y:q.y,s:q.s,ok:false,pass});save();if(G.mode==='stage')G.life--;
 if(G.mode!=='chal')G.q.splice(G.qi+1+(0|rnd(Math.max(1,G.q.length-G.qi))),0,{g:q.g,u:q.u,s:q.s,w:q.w,y:q.y}); // あとでもう一度出す
 G.ph='ans';G.t=0;G.hurt=1;buf='';stopListen();$('card').hidden=true;$('band').textContent='';SE.dmg();hud();
 $('ans').innerHTML=`<div><h3 class="t">${pass?'答えはこれ！':'消えちゃった…'}${G.mode==='stage'?`　のこり${'♥'.repeat(Math.max(0,G.life))||'0'}`:''}</h3><div class="sn">${cardHTML(q)}</div><div class="big">${esc(q.w)}</div><div class="rd">${esc(q.y.join('・'))}</div>${imi(q.w)?`<div class="im">${esc(imi(q.w))}</div>`:''}<button class="go" id="ansgo">${G.mode==='stage'&&G.life<=0?'結果を見る':'つぎへ'}</button></div>`;
 $('ans').hidden=false;$('ansgo').focus();G.auto=G.mode==='chal'?2.6:0}
function ansNext(){if(!G||G.ph!=='ans')return;$('ans').hidden=true;G.hurt=0;if(G.mode==='stage'&&G.life<=0)return finish(false);nextQ()}
$('ans').onclick=e=>{if(e.target.closest('#ansgo')||e.target===$('ans'))ansNext()};
function ko(){G.ph='ko';G.t=0;G.boom=0;G.cur=null;G.kills++;$('card').hidden=true;SE.ko();pop(`${ST[G.world].y}をたおした！`,'#ffe14a');hud()}
function hud(){if(!G)return;$('yname').textContent=ST[G.world].y;$('yhpb').style.width=(100*Math.max(0,G.hp)/G.hpMax)+'%';$('yhpn').textContent=`HP ${Math.max(0,G.hp)}/${G.hpMax}`;
 $('tag').textContent=G.mode==='stage'?`ステージ${G.stage+1}　${label('sp',S.sp)}`:G.mode==='chal'?`正解 ${G.done.filter(d=>d.ok).length}問`:'練習（時間制限なし）';
 $('sc').innerHTML=G.mode==='prac'?'':`とくてん <b>${G.score}</b>`;$('sc').hidden=G.mode==='prac';
 const L=$('life');L.className=G.mode==='chal'?'c':'';L.textContent=G.mode==='stage'?'♥'.repeat(Math.max(0,G.life))+'♡'.repeat(3-Math.max(0,G.life)):G.mode==='chal'?`${0|G.time/60}:${String(0|G.time%60).padStart(2,'0')}`:'';$('pass').textContent=G.mode==='prac'?'答えを見る':'パス'}
function finish(clear,quit){stopListen();const g=G;G=null;paused=false;$('pause').hidden=true;$('card').hidden=true;
 const ok=g.done.filter(d=>d.ok).length,perfect=g.done.every(d=>d.ok&&!d.miss),lv0=lvOf(g.xp0);let t,s='',md=0;
 if(g.mode==='stage'){const k=g.gr+'-'+g.unit+'-'+g.stage,o=PR.clear[k]||0;
  if(clear){const st=perfect?2:1;PR.clear[k]=Math.max(o,st);md+=2;PR.xp+=st===2?50:30;if(o<1)md+=3;if(st===2&&o<2)md+=5;t=st===2?'クリア2 達成！':'ステージクリア！';s=`ステージ${g.stage+1} <b>クリア${PR.clear[k]}</b>　`+(PR.clear[k]<2?'1回もまちがえずにたおすとクリア2　':'')}
  else{t=quit?'ここまで！':'また挑戦しよう！';s=`${ok}問 正解　`}}
 else if(g.mode==='chal'){const end=g.time<=0,k=g.gr+'-'+g.unit,b=PR.best[k]||0;t=`${ok}問 正解！`;md+=Math.floor(ok/5);
  if(end&&ok>b){PR.best[k]=ok;md+=5;t='自己ベスト更新！';s=`<b>${ok}問</b> 正解${b?`（前は${b}問）`:''}　`}else s=(end?'':'途中でやめたので、ベストには残りません　')+(b?`ベスト ${b}問　`:'');s+=`たおした妖怪 ${g.kills}体　`}
 else t=clear?'練習おわり！':'ここまで！';
 PR.medal+=md;g.gainMd+=md;save();const lv1=lvOf(PR.xp),newP=PLANES.filter(p=>p.lv>lv0&&p.lv<=lv1);
 show('end');if(clear||g.mode==='chal')SE.clear();if(newP.length)setTimeout(SE.lv,900);
 const HUE=['#ff4f6d','#ffb02e','#ffe14a','#2fd06b','#3fb6ff','#a45cff'];
 $('ttl').innerHTML=clear||g.mode==='chal'?[...t].map((c,i)=>`<span style="color:${HUE[i%6]}">${c}</span>`).join(''):t;
 $('sum').innerHTML=`${s}${g.mode!=='prac'?`とくてん ${g.score}　`:''}<i class="md"></i>+${g.gainMd}${g.daily?'（今日はじめてのボーナス3まいをふくむ）':''}　<span style="color:#7ad0ff">経験値 +${PR.xp-g.xp0}</span>`;
 $('got').innerHTML=(lv1>lv0?`<div><b style="font-size:24px">レベルアップ！ Lv.${lv1}</b></div>`:'')+newP.map(p=>`<div><img alt="" src="${planeIcon(PLANES.indexOf(p))}">新しいひこうき「${p.n}」に乗れる！</div>`).join('')+(g.md0<GACHA&&wallet()>=GACHA?'<div>メダルが10まいたまった！ガチャを回せるよ</div>':'');
 afterPlay(g);
 const ng=d=>!d.ok||d.miss||d.hint,seen=new Map();for(const d of g.done)if(!seen.has(d.w)||ng(d))seen.set(d.w,d);const L=[...seen.values()].sort((a,b)=>!!ng(b)-!!ng(a)),Wr=L.filter(ng);
 const B=[];if(g.mode==='stage'&&clear&&g.stage+1<stages(g.gr,g.unit).length)B.push(['次のステージ',()=>start('stage',{gr:g.gr,unit:g.unit,stage:g.stage+1}),1]);
 B.push([g.mode==='stage'&&!clear?'もう一度挑戦':'もう一度',()=>start(...lastStart),!B.length]);
 if(Wr.length)B.push(['間違えた言葉を練習',()=>start('prac',{gr:g.gr,unit:g.unit,list:Wr.map(d=>({s:d.s,w:d.w,y:d.y}))})]);
 if(g.mode==='stage')B.push(['ステージをえらぶ',()=>pickStage(g.gr,g.unit)]);B.push(['ホーム',()=>home()]);
 $('eb').innerHTML='';for(const[n,f,go]of B){const b=document.createElement('button');b.textContent=n;if(go)b.className='go';b.onclick=f;$('eb').append(b)}
 $('list').innerHTML=L.map(d=>`<li class="${ng(d)?'ng':''}"><strong>${esc(d.w)}</strong><span class="y">${esc(d.y.join('・'))}</span><br>${esc(imi(d.w))}<div class="sn">${cardHTML(d)}</div></li>`).join('');
 $('eb').querySelector('button').focus();$('end').scrollTop=0}

/* ---- 絵の動き ---- */
let prev=0,px=0;
const YB=['#ffb02e','#7af0ff','#b6ff5a','#c9e6ff','#ff3b6b'];// 妖怪が吐くビームの色（世界ごと）
// 妖怪は問題ごとに、さっと出てきて問題をビームで吐き出し、さっと去る（vis:見えているか）
const ease=v=>1-(1-clamp(v,0,1))**3;
function ypos(SH){const s=Math.min(W,SH)*.11,by=SH*.17,top=-s*1.8;let x=W/2,y=by,vis=1;if(!G)return{x,y,s,vis};const t=G.t;
 if(G.ph==='intro'){y=t<1.3?top+(by-top)*ease(t/.4):by+(top-by)*ease((t-1.3)/.35)}
 else if(G.ph==='play'){x=G.ax;if(t<.3)y=top+(by-top)*ease(t/.3);else if(t>.65){const f=ease((t-.65)/.35);y=by+(top-by)*f;x=G.ax+G.ad*W*.35*f}vis=t<1.05}
 else if(G.ph==='ko'){y=top+(by+s*.4-top)*ease(t/.35)}
 else vis=0;
 return{x:x+(G.yx||0),y,s,vis}}
function frame(now){requestAnimationFrame(frame);let dt=Math.min(.05,(now-prev)/1000||0);prev=now;if(paused)dt=0;T+=dt;
 const inGame=G&&!$('game').hidden,SH=inGame?$('stage').clientHeight:H;
 g.save();if(inGame&&G.hurt&&G.t<.35&&!calm)g.translate(rnd(10)-5,rnd(10)-5);bg(inGame?G.world:homeW%5,dt);
 if(!inGame){const u=Math.min(W,H)*.1;g.save();g.translate(W*.86,H*.36+Math.sin(T*2)*8);g.scale(u,u);MON[ST[homeW%5].m]();g.restore();if(!$('home').hidden)plane(W*.14,H*.72,Math.min(W,H)*.09,PR.pl,PR.eq)}
 else step(dt,SH);
 drawParts(dt);if(inGame&&G&&G.hurt&&G.t<.3){g.fillStyle='rgba(255,30,60,'+(.45*(1-G.t/.3))+')';g.fillRect(0,0,W,H)}g.restore()}
function step(dt,SH){G.t+=dt;if(G.mt>0){G.mt-=dt;if(G.mt<=0)say('')}if(G.pt>0){G.pt-=dt;if(G.pt<=0)$('pop').innerHTML=''}if(G.yh>0)G.yh-=dt;
 if(G.mode==='chal'){const before=0|G.time;G.time=Math.max(0,G.time-dt);if((0|G.time)!==before)hud();if(G.time<=0)return finish(true)}
 if(G.ph==='intro'&&G.t>1.7)nextQ();
 if(G.ph==='play'&&G.lim){G.p=clamp((G.t-.55)/G.lim,0,1);if(G.p>=1)return miss(false)}
 if(G.ph==='ans'&&G.auto&&G.t>G.auto)return ansNext();
 const m=ypos(SH),ps=Math.min(62,SH*.13,W*.12),py=SH-ps*1.25,mouth=m.y+m.s*.45;
 // 妖怪
 let ys=1,yr=0;G.yx=0;
 if(G.ph==='ko'){const t=G.t-.35;if(t>0&&!G.boom){G.boom=1;burst(m.x,m.y,40,m.s/60+.4)}if(t>0&&!calm)yr=Math.sin(t*40)*.12;ys=1+clamp(t*.3,0,.3);if(t>.9&&G.boom===1){G.boom=2;burst(m.x,m.y,160,m.s/45+.6,['#ffd83d','#fff','#ff5a36',ST[G.world].sun]);tone(80,.6,'sawtooth',30,.2)}if(t>.9)m.vis=0}
 const spit=G.ph==='play'&&G.t>.25&&G.t<.7;if(spit&&!calm)ys*=1+.15*Math.sin((G.t-.25)/.45*Math.PI);
 if(m.vis){g.save();g.translate(m.x,m.y);g.rotate(yr);g.scale(m.s*ys,m.s*ys);if(G.ph==='ko'&&G.t>.35&&(0|G.t*16)%2)g.globalAlpha=.5;MON[ST[G.world].m]();g.restore()}
 if(G.ph==='ko'&&G.t>2.6){if(G.mode==='chal'){G.world=(G.world+1)%5;return intro()}return finish(true)}
 // 問題はいつも画面の真ん中。妖怪の口からビームで吐き出される
 const c=$('card');c.style.fontSize=Math.min(SH*.075,46,Math.max(20,W*.045))+'px';const ch=c.offsetHeight,cw=c.offsetWidth,tx=W/2,ty=Math.max(60+ch/2,(56+(py-ps*1.1))/2);
 if(G.cur&&(G.ph==='play'||G.ph==='hit')){const k=G.ph==='hit'?1:G.t<.45?0:.3+.7*ease((G.t-.45)/.15);
  if(G.ph==='play'&&G.t>.25&&G.t<.75&&!calm){const a=G.t<.45?1:1-(G.t-.45)/.3,f=ease((G.t-.25)/.2),ex=m.x+(tx-m.x)*f,ey=mouth+(ty-mouth)*f,mw=m.s*.3,tw=Math.max(mw,Math.min(cw*.4,110)*k);g.save();g.globalAlpha=a;P(YB[G.world],[m.x-mw,mouth],[ex-tw,ey],[ex+tw,ey],[m.x+mw,mouth]);P('#fff',[m.x-mw*.35,mouth],[ex-tw*.3,ey],[ex+tw*.3,ey],[m.x+mw*.35,mouth]);E('#fff',m.x,mouth,mw*1.1,mw*.6);g.restore()}
  c.style.transform=`translate(${tx}px,${ty}px) translate(-50%,-50%) scale(${k})`;
  c.style.opacity=k<=0?0:G.lim&&G.ph==='play'?(G.p<.5?1:Math.max(0,1-(G.p-.5)/.5)):1;c.querySelector('#ctime i').style.transform=`scaleX(${G.lim?1-G.p:1})`;$('ctime').hidden=!G.lim}
 // 飛行機
 const want=G.ph==='play'||G.ph==='hit'?tx:W/2;px=px||W/2;px+=(want-px)*Math.min(1,dt*5);
 if(beam){beam.t+=dt;const f=beam.t/.32;if(f<1){const[c1,c2]=beamCol(PR.eq),hit=!beam.miss,bx=beam.miss?tx+beam.s*W*.3:tx,by=beam.miss?SH*.05:ty,w=ps*.5*(1-f)+2,sy=py-ps*.6;P(c1,[px-w,sy],[bx-w*.5,by],[bx+w*.5,by],[px+w,sy]);P(c2,[px-w*.4,sy],[bx-w*.2,by],[bx+w*.2,by],[px+w*.4,sy])}else beam=null}
 plane(px,py,ps,PR.pl,PR.eq);
 if(G.ph==='hit'){if(!G.boom&&G.t>.14){G.boom=1;burst(tx,ty,50,1,['#fff','#ffe14a',INK,'#ff8fa8']);c.hidden=true}
  if(G.boom===1&&G.t>.3){G.boom=2;G.hp--;tone(120,.25,'square',60,.12);hud();$('yhp').classList.remove('dm');void $('yhp').offsetWidth;$('yhp').classList.add('dm')}
  if(G.t>(G.mode==='prac'?2.2:1.5)){$('band').textContent='';nextQ()}}}

/* ---- 学級コードで入る・記録を送る（漢字パンチと同じしくみ） ----
   学級コード・出席番号・絵のあいことばで入ると、データが先生のスプレッドシートに保存される。
   先生は「記録」シート（1人1行）で見る。ほかのタブレットで入れば続きから遊べる */
const API=(window.KB_ENDPOINT||'').trim(),GK='kb-guest';
const api=async o=>{const c=new AbortController,t=setTimeout(()=>c.abort(),20000);try{const r=await fetch(API,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify(o),signal:c.signal});return await r.json()}finally{clearTimeout(t)}};
const me=()=>({c:LG.c,n:LG.n,p:LG.p});
const EMSG={code:'学級コードがちがうよ。',pw:'絵のあいことばがちがうよ。',locked:'何回もまちがえたので、5分待ってね。',bad:'入れた文字をたしかめてね。'};
const emsg=e=>EMSG[e]||'つながらなかったよ。少し待って、もう一度ためしてね。';
const dataOf=()=>({...PR,gr:S.gr,unit:S.unit});
function sumOf(){const v=Object.values(PR.clear),tm=PR.tm;return{plays:PR.plays,ok:Object.values(tm).reduce((a,b)=>a+b[0],0),c1:v.length,c2:v.filter(x=>x>1).length,boss:PR.kills,best:Math.max(0,...Object.values(PR.best)),medal:wallet(),total:PR.medal,own:PLANES.filter((p,i)=>hasPlane(i)).length,item:kinds(),
 weak:Object.entries(tm).filter(([,b])=>b[1]).sort((a,b)=>b[1][1]/(b[1][0]+b[1][1])-a[1][1]/(a[1][0]+a[1][1])||b[1][1]-a[1][1]).slice(0,10).map(a=>a[0]).join('、')}}
let syT=0,syBusy=false;
const syncSoon=(ms=2500)=>{if(!API||!LG||!dirty)return;clearTimeout(syT);syT=setTimeout(sync,ms+Math.random()*1500)}; // 同時に終わっても、送る時刻をずらす
async function sync(){if(syBusy||!LG||!dirty)return;syBusy=true;dirty=false;let r;try{r=await api({a:'save',...me(),data:dataOf(),sum:sumOf()})}catch{}syBusy=false;if(r?.ok){LG.bad=0;applyConf(r.conf)}else{dirty=true;if(r?.err==='pw'||r?.err==='code'){LG.bad=1}else syncSoon(30000)}netMark()}
// 先生が「設定」シートで決めた学年・単元。変わったときだけ合わせる（そのあと児童が変えてもよい）
function applyConf(c){if(!c)return;const k=c.gr+'-'+c.unit;if(S.conf===k)return;S.conf=k;if(/^([1-6]|jh|hd)$/.test(c.gr)){S.gr=c.gr;S.unit=KAN(c.gr)&&c.unit<=TANGEN['g'+c.gr].length?c.unit:0}save();if(!$('home').hidden)home(true)}
function netMark(){const e=$('net');e.hidden=!API;e.classList.toggle('in',!!LG&&!LG.bad);e.textContent=!LG?'学級コードで入る':LG.bad?`${LG.n}番　もう一度入ってね`:`${LG.n}番　${dirty?'記録を送る前':'記録ずみ'}`}
addEventListener('online',()=>syncSoon(500));addEventListener('visibilitychange',()=>{if(document.hidden&&dirty&&!syBusy)sync()});
const load=d=>{for(const k in PR)delete PR[k];Object.assign(PR,JSON.parse(JSON.stringify(PR0)),d||{});if(d&&/^([1-6]|jh|hd)$/.test(d.gr)){S.gr=d.gr;S.unit=+d.unit||0}delete PR.gr;delete PR.unit;if(!hasPlane(PR.pl))PR.pl=0};
const kzOf=()=>null; // 動物の絵（doubutsu.js）の飾りは使わない
let pin=[];const PINS=12;
function login(){const L=$('login');L.hidden=false;pin=[];if(LG&&!LG.bad){L.innerHTML=`<div><h2 class="t">${LG.n}番</h2><p>学級コード ${esc(LG.c)} で入っています。</p><button class="go" id="lx">とじる</button><button id="lo">ほかの人にかわる</button></div>`;$('lx').onclick=()=>L.hidden=true;$('lo').onclick=async()=>{$('lo').disabled=true;if(dirty){await sync();if(dirty){$('lo').textContent='記録を送れないので、まだかわれないよ';return}}LG=null;localStorage.removeItem('kb-login');let g={};try{g=JSON.parse(localStorage.getItem(GK)||'{}')}catch{}load(g);PR.who='';raw();L.hidden=true;home()};return}
 L.innerHTML=`<div><h2 class="t">学級コードで入る</h2><p>記録が先生にとどいて、ほかのタブレットでも続きから遊べるよ。</p><div class="lf"><label>学級コード<input id="lc" autocomplete="off" autocapitalize="characters" maxlength="12" value="${esc(LG?.c||'')}"></label><label>出席番号<input id="ln" type="number" inputmode="numeric" min="1" max="99" value="${LG?.n||''}"></label></div><p>絵のあいことば（3つ、じゅんばんにおす）　<b id="lp">○○○</b></p><div class="pins">${DOUBUTSU.slice(0,PINS).map((d,i)=>`<button data-i="${i}" aria-label="${d.n}">${doubutsuE(i)}</button>`).join('')}</div><p id="lm" role="status"></p><div class="row2"><button class="go" id="lg" disabled>入る</button><button id="lx">やめる</button></div></div>`;
 const up=()=>{$('lp').textContent='●'.repeat(pin.length)+'○'.repeat(3-pin.length);$('lg').disabled=pin.length<3||!$('lc').value.trim()||!$('ln').value};$('lc').oninput=$('ln').oninput=up;$('lx').onclick=()=>L.hidden=true;
 L.querySelector('.pins').onclick=e=>{const b=e.target.closest('[data-i]');if(!b)return;if(pin.length===3)pin=[];pin.push(+b.dataset.i);up()};
 let nw=false,first='';$('lg').onclick=async()=>{const o={c:$('lc').value.trim().toUpperCase(),n:+$('ln').value,p:pin.join('-')},b=$('lg');if(nw&&first!==o.p){$('lm').textContent='1回目とちがうよ。もう一度、同じ絵を3つえらんでね。';nw=false;first='';pin=[];up();return}b.disabled=true;$('lm').textContent='たしかめています…';let r;try{r=await api({a:'login',...o,nw})}catch{}
  if(r?.ok){LG=o;try{localStorage.setItem('kb-login',JSON.stringify(LG))}catch{}enter(r);L.hidden=true;return}
  if(r?.err==='new'){nw=true;first=o.p;pin=[];up();$('lm').textContent='はじめてだね。わすれないように、もう一度同じ絵を3つえらんで「入る」をおしてね。';return}nw=false;$('lm').textContent=emsg(r?.err);pin=[];up()}}
// 入った時：同じ人の記録なら新しいほう、ちがう人なら先生のところにある記録を使う
function enter(r){const id=LG.c+'-'+LG.n;let d=null;try{d=r.data?JSON.parse(r.data):null}catch{}
 if(PR.who===id){if(d&&(d.t||0)>(PR.t||0))load(d);else dirty=true}else{if(!PR.who)try{localStorage.setItem(GK,JSON.stringify(dataOf()))}catch{}if(d)load(d);else{if(PR.who)load({});dirty=true}}
 PR.who=id;S.conf='';raw();applyConf(r.conf);home(true);syncSoon(500)}
$('net').onclick=login;$('login').onclick=e=>{if(e.target===$('login'))$('login').hidden=true};
/* 遊び終わったら、言葉ごとの正解・まちがいを数えて保存し、先生に送る */
function afterPlay(g){PR.plays++;PR.kills+=g.kills||0;for(const d of g.done){const a=PR.tm[d.w]=PR.tm[d.w]||[0,0];a[d.ok&&!d.miss?0:1]++}save();netMark();syncSoon()}
/* ---- 違う端末で開く（QRコード） ---- */
const PAGE=/^https?:/.test(location.protocol)?location.href.split(/[?#]/)[0]:'';$('qb').hidden=!PAGE||typeof qrcode!=='function';
$('qb').onclick=()=>{const Q=$('qr'),q=qrcode(0,'M');q.addData(PAGE);q.make();
 Q.innerHTML=`<div><h2 class="t">違う端末で開く</h2><p>開きたい端末のカメラで、このQRコードを読みとってね。</p>${q.createSvgTag({cellSize:8,margin:32,scalable:true})}<p id="qu">${esc(PAGE)}</p><p>${API?'続きから遊ぶときは、開いた端末でも同じ学級コードで入ってね。':'メダルや記録は、端末ごとに別々になるよ。'}</p><button class="go" id="qx">とじる</button></div>`;
 Q.hidden=false;$('qx').onclick=()=>{Q.hidden=true;$('qb').focus()};$('qx').focus()};
$('qr').onclick=e=>{if(e.target===$('qr'))$('qr').hidden=true};
if(LG)syncSoon(1500);
home();requestAnimationFrame(frame);
