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
const PR0={xp:0,medal:0,used:0,clear:{},best:{},pl:0,nk:{},cx:{},use:'',item:{},eq:{},dup:0,day:'',tm:{},plays:0,kills:0,bt:{},t:0};
const PR=Object.assign(JSON.parse(JSON.stringify(PR0)),store.get('prog',{}));
const raw=()=>{store.set('set',S);store.set('prog',PR)},save=()=>{PR.t=Date.now();raw()};
const wallet=()=>PR.medal-PR.used,GACHA=20,PITY=3;
const lvOf=xp=>Math.floor(Math.sqrt(xp/50))+1,xpFor=l=>50*(l-1)**2;
const kinds=()=>KAZARI.slice(0,LAST).filter((z,i)=>PR.item[i]).length;
if(!PR.use)PR.use='X'+String((PR.pl|0)+1).padStart(2,'0');if(!nkHave(PR.use))PR.use='X01';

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
function home(keep){G=null;paused=false;stopListen();show('home');if(!keep)homeW++;KR.mark();
 const l=lvOf(PR.xp),nx=NK_ALL.find(c=>c.r==='x'&&c.lv>l),a=xpFor(l),b=xpFor(l+1),u=PR.use,cl=nkLv(PR.cx[u]),ca=nkXpFor(cl),cb=nkXpFor(cl+1),ne=nkNext(u);
 $('rank').textContent=`Lv.${l}`;{const c=classGr();$('grd').hidden=!c;$('grd').textContent=c?(GORD.indexOf(c)<6?grName(c)+'生':grName(c)):''}$('xpt').textContent=`経験値 ${PR.xp}　`+(nx?`Lv.${nx.lv}で「${nx.n[0]}」がなかまになる`:'経験値のなかまが全部そろった！');$('xpb').style.width=Math.min(100,(PR.xp-a)/(b-a)*100)+'%';
 $('coin').innerHTML=`<i class="md"></i>${wallet()}`;$('who').textContent=nkLookName(u);$('ptm').textContent=KR.timeText();
 $('nkc').innerHTML=`${nkName(u)}${nkLook(u)!==nkForm(u)?`<small>見た目：${nkLookName(u)}</small>`:''}<small>Lv.${cl}${cl>=NK_MAX?'（最大）':''}</small><span class="bar x"><i style="width:${Math.min(100,(PR.xp&&PR.cx[u]?(PR.cx[u]-ca)/(cb-ca)*100:0))}%"></i></span><small>${ne?`Lv.${ne}で進化`:'これ以上は進化しない'}</small><small>メダル +${Math.round(nkBonus(u)*100)}%</small>`;
 const ws=Object.values(PR.eq).filter(i=>KAZARI[i]);$('kzc').innerHTML=ws.length?ws.map(i=>`<img alt="${KAZARI[i].n}" title="${KAZARI[i].n}" src="${itemIcon(i)}">`).join(''):'<small>つけていない</small>';
 {const m=dmToday(),cg=classGr();$('dmc').innerHTML=m.got?`<b>達成！</b><small>メダル${DM_MD}まいをもらった。また明日</small>`:`<small>${cg?grName(cg)+'以上を':''}正答率80%以上でクリア <b>${m.c}/${DM_N}</b></small><small>${cg&&GORD.indexOf(cg)>0?grName(GORD[GORD.indexOf(cg)-1])+'以上の':''}チャレンジを最後まで <b>${m.ch}/1</b></small><small>2つできたらメダル${DM_MD}まい</small>`}
 segs();const bk=PR.best[bkey()];$('bestTxt').textContent='5分チャレンジ・50問トライ';
 for(const x of $('modes').children)x.setAttribute('aria-pressed',x.dataset.m===S.mode);
 $('setb').innerHTML=`${grName(S.gr)}　${KAN(S.gr)&&S.unit?`${S.unit}. ${esc(TANGEN['g'+S.gr][S.unit-1])} まで`:'（全部）'}<small>速さ：${label('sp',S.sp)}　おして変える${gRate(S.gr)!==1?`　メダル×${gRate(S.gr)}`:''}${gLow(S.gr)?'（クリアずみは0・チャレンジは1日1回）':gOne(S.gr)?'（クリアずみは0・チャレンジはそのまま1日3回まで）':''}</small>`}
if(!['stage','chal','prac'].includes(S.mode))S.mode='stage';
$('modes').onclick=e=>{const b=e.target.closest('[data-m]');if(!b)return;tone(500,.05);S.mode=b.dataset.m;save();home(true)};
$('go').onclick=()=>{tone(500,.05);if(S.mode==='stage')pickStage(S.gr,S.unit);else if(S.mode==='chal')chalSel();else start(S.mode,{})};
const fmtT=x=>`${0|x/60}:${(x%60).toFixed(1).padStart(4,'0')}`;
function chalSel(){const k=bkey(),b=PR.best[k],t=PR.bt[k];$('c5b').textContent=b?`ベスト ${b}問`:'まだ記録なし';$('c50b').textContent=t?`ベスト ${fmtT(t)}`:'まだ記録なし';$('csel').hidden=false}
$('c5').onclick=()=>{$('csel').hidden=true;start('chal',{})};$('c50').onclick=()=>{$('csel').hidden=true;start('chal',{ta:1})};
$('setb').onclick=$('optb').onclick=()=>{$('sset').hidden=false};
document.addEventListener('click',e=>{const x=e.target.closest('[data-x]'),sh=e.target.classList&&e.target.classList.contains('sh')?e.target:x&&x.closest('.sh');if(sh&&(x||e.target===sh)){sh.hidden=true;if(!$('home').hidden)home(true)}});
$('nkc').onclick=()=>gacha('n');$('kzc').onclick=()=>gacha('k');
for(const b of document.querySelectorAll('[data-g]'))b.onclick=()=>gacha(b.dataset.g);

/* ---- ステージをえらぶ ---- */
function pickStage(gr,unit){const L=stages(gr,unit);if(!L.length)return home();show('pick');$('pickT').textContent=`ステージ　${grName(gr)}`;$('list1').className='s';
 $('pickN').textContent=`${unitName(gr,unit)}　${L.length}ステージ。どこからでも遊べるよ。速さ：${label('sp',S.sp)}`+(mixed(gr,unit)?`　${gr-1}年の問題もまざるよ。`:'');
 $('list1').innerHTML=L.map((s,i)=>{const c=PR.clear[gr+'-'+unit+'-'+i]||0;return`<button data-i="${i}" class="${c?'c'+c:''}"><span class="no t">${i+1}</span>${ST[i%5].n}<br><b>${c?'クリア'+c:'まだ'}</b><small>妖怪のHP ${s.length}</small></button>`}).join('');
 $('list1').onclick=e=>{const b=e.target.closest('[data-i]');if(b)start('stage',{gr,unit,stage:+b.dataset.i})}}

/* ---- なかま ---- */
// 進化の順に小さな絵を並べる。持っていないなかまは影だけ
function nkEvo(c,have){if(c.n.length<2)return'';const f=have?nkForm(c.id):-1,lk=have?nkLook(c.id):-1;return`<span class="evo">${c.n.map((n,k)=>nkArt(c.id,k)?`<span class="${k<=f?'on':''}${have?'':' lk'}${have&&f>0&&k===lk?' sel':''}"${have&&f>0&&k<=f?` data-look="${k}" title="おすと見た目を「${n}」にする"`:''}><img alt="${have?n:''}" title="${have?n:''}" src="img/${nkKey(c.id,k)}.webp"><i>${k?`Lv.${NK_FORM_LV[c.r][k]}`:'はじめ'}</i></span>`:'').join('<em>▶</em>')}</span>${have?`<small class="evn">${c.n.join(' → ')}</small>`:''}`}
function nkBtn(c){const id=c.id;if(!nkHave(id))return`<button class="lk" disabled><img alt="" src="img/${nkKey(id,0)}.webp">？？？<small>${c.r==='x'?`Lv.${c.lv}でなかまになる`:`ガチャで出る（${RARE[c.r]}）`}</small>${nkEvo(c,false)}</button>`;
 const x=PR.cx[id]||0,l=nkLv(x),a=nkXpFor(l),b=nkXpFor(l+1),nx=nkNext(id);
 return`<button data-id="${id}" aria-pressed="${id===PR.use}"><img alt="" src="${nkIcon(id,id===PR.use?PR.eq:null)}">${nkName(id)}<small>Lv.${l}${l>=NK_MAX?'（最大）':''}${nx?`　Lv.${nx}で進化`:''}<br>メダル +${Math.round(nkBonus(id)*100)}%</small><span class="bar x"><i style="width:${Math.min(100,(x-a)/(b-a)*100)}%"></i></span>${nkEvo(c,true)}</button>`}
function nakama(){return gacha('n')}
function nakamaOld(){show('pick');const l=lvOf(PR.xp),u=PR.use;$('pickT').textContent=`なかま ${NK_ALL.filter(c=>nkHave(c.id)).length}/${NK_ALL.length}`;
 $('pickN').textContent=`いっしょに戦うなかま：${nkName(u)}（Lv.${nkLv(PR.cx[u])}）。戦ったなかまにも経験値がたまって、レベルが上がると進化するよ。`;$('list1').className='z';
 $('list1').innerHTML=`<h3>経験値でなかまになる（いまLv.${l}）</h3>`+NK_ALL.filter(c=>c.r==='x').map(nkBtn).join('')+`<h3>ガチャで出るなかま</h3>`+NK_GACHA.map(nkBtn).join('');
 $('list1').onclick=e=>{const b=e.target.closest('[data-id]');if(!b)return;PR.use=b.dataset.id;nkPic(nkKey(PR.use,nkForm(PR.use)));save();tone(880,.08);const t=$('pick').scrollTop;nakama();$('pick').scrollTop=t}}
window.nkLoaded=()=>{if(!$('gacha').hidden)$('gv').innerHTML=`<img alt="いまのなかま" src="${nkIcon(PR.use,PR.eq)}">`};

/* ---- ガチャ ---- */
const machine=()=>`<svg viewBox="0 0 200 260" aria-hidden="true"><rect x="40" y="150" width="120" height="100" rx="14" fill="#e0457f" stroke="#17131f" stroke-width="6"/><circle cx="100" cy="85" r="75" fill="#bfeaff" stroke="#17131f" stroke-width="6"/>${[[70,70,'#ffe14a'],[115,60,'#ff5a7a'],[90,110,'#2fd06b'],[130,100,'#3fb6ff'],[60,115,'#a45cff'],[100,40,'#ff7a1a']].map(([x,y,c])=>`<circle cx="${x}" cy="${y}" r="17" fill="${c}" stroke="#17131f" stroke-width="4"/>`).join('')}<circle cx="100" cy="195" r="24" fill="#fff" stroke="#17131f" stroke-width="5"/><rect x="88" y="190" width="24" height="10" rx="4" fill="#17131f"/><rect x="72" y="228" width="56" height="14" rx="6" fill="#17131f"/></svg>`;
let gGot=-1;
let GT='k';
function gacha(t){if(t==='k'||t==='n')GT=t;show('gacha');$('gres').hidden=true;const w=wallet();$('gm').innerHTML=machine();$('gv').innerHTML=`<img alt="いまのなかま" src="${nkIcon(PR.use,PR.eq)}">`;$('gw').innerHTML=`<i class="md"></i>使えるメダル ${w}まい`;$('gp').disabled=w<GACHA;$('gp10').disabled=w<GACHA*9;{const n=PR.g10||0;$('gp10').innerHTML=n>=G10N?'10連（180まい）<small>今回はレア以上2まい確定！</small>':`10連（180まい）<small>9回ぶんで10回　あと${G10N-n}回でレア以上2まい確定</small>`}
 $('gh').textContent=(w<GACHA?`あと${GACHA-w}まいで回せるよ。`:'')+'コスチュームか、なかまが出る。レアとSRのなかまは出にくい。同じなかまがまた出ると、そのなかまの経験値が100ふえる。';
 $('gtk').textContent=`コスチューム ${kinds()}/${LAST}`;$('gtn').textContent=`なかま ${NK_ALL.filter(c=>nkHave(c.id)).length}/${NK_ALL.length}`;$('gtk').setAttribute('aria-pressed',GT==='k');$('gtn').setAttribute('aria-pressed',GT==='n');
 $('glist').hidden=GT!=='k';$('nlist').hidden=GT!=='n';const u=PR.use;
 $('gnote').textContent=GT==='k'?'コスチュームをおすと、つけたり外したりできるよ。':`いっしょに戦うなかま：${nkName(u)}（Lv.${nkLv(PR.cx[u])}）。おすと、いっしょに戦うなかまを変えられるよ。進化したなかまは、下の小さな絵をおすと、進化前の姿にもできる（強さは進化後のまま）。戦ったなかまにも経験値がたまって、レベルが上がると進化する。`;
 $('nlist').innerHTML=`<h3>経験値でなかまになる（いまLv.${lvOf(PR.xp)}）</h3>`+NK_ALL.filter(c=>c.r==='x').map(nkBtn).join('')+`<h3>ガチャで出るなかま</h3>`+NK_GACHA.map(nkBtn).join('');
 let h='';for(const s of Object.keys(SLOTS)){h+=`<h3>${SLOTS[s]}</h3>`;KAZARI.forEach((z,i)=>{if(z.s!==s)return;const n=PR.item[i]||0;h+=n?`<button data-i="${i}" class="${z.sp?'sp':''}" aria-pressed="${PR.eq[z.s]===i}"><img alt="" src="${itemIcon(i)}">${z.n}${n>1?`<em>×${n}</em>`:''}</button>`:`<button disabled class="${z.sp?'sp':''}"><img alt="" src="${itemIcon(i)}">${z.sp?'全部そろえると…':'？？？'}</button>`})}
 $('glist').innerHTML=h}
const wear=(i,on)=>{const s=KAZARI[i].s;if(on)PR.eq[s]=i;else delete PR.eq[s];save()};
$('gtab').onclick=e=>{const b=e.target.closest('[data-t]');if(!b)return;tone(500,.05);gacha(b.dataset.t)};
$('nlist').onclick=e=>{const b=e.target.closest('[data-id]');if(!b)return;PR.use=b.dataset.id;const lb=e.target.closest('[data-look]');if(lb){const k=+lb.dataset.look;PR.look=PR.look||{};if(k<nkForm(PR.use))PR.look[PR.use]=k;else delete PR.look[PR.use]}nkPic(nkKey(PR.use,nkForm(PR.use)));save();tone(880,.08);const t=$('gacha').scrollTop;gacha();$('gacha').scrollTop=t};
$('glist').onclick=e=>{const b=e.target.closest('[data-i]');if(!b)return;const i=+b.dataset.i,t=$('gacha').scrollTop;wear(i,PR.eq[KAZARI[i].s]!==i);gacha();$('gacha').scrollTop=t};
function gshow(i,isNew){gGot=i;if(typeof i==='string'){const c=NK[i];$('gr1').innerHTML=`<img alt="" src="${nkIcon(i)}">`;$('gr2').textContent=nkName(i);$('gr3').textContent=(isNew?`新しいなかま！（${RARE[c.r]}）`:`もう持っているよ（×${PR.nk[i]}）　経験値+100`)+(c.n.length>1?`　${c.n.length}段階まで進化する`:'');$('gwear').textContent='いっしょに戦う';$('gwear').hidden=PR.use===i;$('gres').hidden=false;isNew||c.r!=='n'?SE.lv():SE.ng();return}$('gwear').textContent='つける';const z=KAZARI[i];$('gr1').innerHTML=`<img alt="" src="${itemIcon(i)}">`;$('gr2').textContent=z.n;$('gr3').textContent=(z.sp?'コンプリートおめでとう！ 特別なコスチュームだ！':isNew?`新しいコスチューム！（${kinds()}/${LAST}）`:`もう持っているよ（×${PR.item[i]}）`)+`　つける場所：${SLOTS[z.s]}`;$('gwear').hidden=PR.eq[z.s]===i;$('gres').hidden=false;z.sp||isNew?SE.lv():SE.ng()}
// 1回ぶん引く（重さとSR1%の決まりは同じ）
function gdraw(force){const all=[...Array(LAST).keys(),...NK_GACHA.map(c=>c.id)],has=k=>typeof k==='number'?PR.item[k]:PR.nk[k],nw=all.filter(k=>!has(k));
 const isR=k=>typeof k==='string'&&NK[k].r!=='n',L=force?all.filter(isR):nw.length&&PR.dup>=PITY?nw:all,isS=k=>typeof k==='string'&&NK[k].r==='s',w0=k=>typeof k==='number'?1:GW[NK[k].r],base=L.filter(k=>!isS(k)).reduce((a,k)=>a+w0(k),0),nS=L.filter(isS).length,wS=nS?(base?base*SR_P/(1-SR_P)/nS:1):0,wt=k=>isS(k)?wS:w0(k);let r=Math.random()*L.reduce((a,k)=>a+wt(k),0),i=L[L.length-1];for(const k of L){r-=wt(k);if(r<0){i=k;break}}
 const isNew=!has(i);PR.dup=isNew?0:PR.dup+1;if(typeof i==='number')PR.item[i]=(PR.item[i]||0)+1;else{PR.nk[i]=(PR.nk[i]||0)+1;if(!isNew)PR.cx[i]=(PR.cx[i]||0)+100;nkPic(nkKey(i,nkForm(i)))}return{i,isNew}}
const gspin=f=>{save();$('gp').disabled=$('gp10').disabled=true;$('gm').className='';void $('gm').offsetWidth;$('gm').className='sp';tone(300,.4,'triangle',900,.15);setTimeout(f,calm?0:550)};
$('gp').onclick=()=>{if(wallet()<GACHA)return;PR.used+=GACHA;const{i,isNew}=gdraw();gspin(()=>{gacha();gshow(i,isNew)})};
// 10連：9回ぶんのメダルで10回
// 10連を3回まわすと、次の10連はレア以上2まい確定（足りないときは最後の分をレア以上から引く）
const G10N=3,isRare=i=>typeof i==='string'&&NK[i].r!=='n';
$('gp10').onclick=()=>{if(wallet()<GACHA*9)return;PR.used+=GACHA*9;const kaku=(PR.g10||0)>=G10N,R=[];let c=0;for(let k=0;k<10;k++){const x=gdraw(kaku&&2-c>=10-k);if(isRare(x.i))c++;R.push(x)}PR.g10=kaku?0:(PR.g10||0)+1;R.kaku=kaku;gspin(()=>{gacha();gshow10(R)})};
function gshow10(R){gGot=null;const nw=R.filter(x=>x.isNew).length,best=R.find(x=>typeof x.i==='string'&&NK[x.i].r==='s')?'SR':R.find(x=>typeof x.i==='string'&&NK[x.i].r==='r')?'レア':'';
 $('gr1').innerHTML=`<div class="g10">${R.map(({i,isNew})=>{const n=typeof i==='string',r=n?NK[i].r:'';return`<div class="${r==='s'?'sr':r==='r'?'rr':''}"><img alt="" src="${n?nkIcon(i):itemIcon(i)}"><span>${esc(n?nkName(i):KAZARI[i].n)}</span>${isNew?'<b>NEW</b>':''}${n&&r!=='n'?`<i>${RARE[r]}</i>`:''}</div>`}).join('')}</div>`;
 $('gr2').textContent=R.kaku?'10連の結果（レア以上2まい確定）':'10連の結果';$('gr3').textContent=`新しいもの ${nw}こ`+(best?`　${best}が出た！`:'')+'　同じなかまが出たら経験値+100';$('gwear').hidden=true;$('gres').hidden=false;$('gres').classList.add('w10');nw||best?SE.lv():SE.ng()}
const gnext=()=>{$('gres').hidden=true;$('gres').classList.remove('w10');if(kinds()===LAST&&!PR.item[LAST]){PR.item[LAST]=1;save();gacha();gshow(LAST,true)}else gacha()};
const GW={n:1,r:.5},SR_P=.01; // SRは合計1%。残りはコスチューム・ノーマル1、レア0.5の重み
$('gwear').onclick=()=>{if(typeof gGot==='string'){PR.use=gGot;save()}else wear(gGot,true);gnext()};$('gclose').onclick=gnext;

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
addEventListener('keydown',e=>{if(!G||$('game').hidden)return;FT=null;if(e.key==='Escape'){e.preventDefault();return pause(!paused)}
 if(paused||e.ctrlKey||e.metaKey||e.altKey)return;
 if(!$('ans').hidden){if(e.key==='Enter'||e.code==='Space'){e.preventDefault();if(!e.repeat)ansNext()}return}
 if(e.key==='Enter'||e.code==='Enter'||e.code==='NumpadEnter'){e.preventDefault();if(!e.repeat)fire();return}
 if(e.code==='Backspace'){e.preventDefault();return del()}
 if(e.code==='Space'){e.preventDefault();if(!e.repeat)fire();return} // スペースキーもエンターと同じ「うつ」
 if(S.kb==='k'){const m=JIS[e.code];if(m){e.preventDefault();add(m[e.shiftKey?1:0])}return}
 let k=e.key.length===1?e.key.toLowerCase():/^Key[A-Z]$/.test(e.code)?e.code[3].toLowerCase():e.code==='Minus'?'-':'';
 if(/^[a-z'-]$/.test(k)){e.preventDefault();add(k)}});
/* ---- 読みの入力：まなびタウンと同じ。かな入力（スマホと同じ12のキー。フリックもできる）、ローマ字入力、五十音入力の3つを切りかえる ---- */
const KM=[['kn','かな入力'],['rm','ローマ字入力'],['gj','五十音入力']];
let kMode=(()=>{try{const v=localStorage.getItem('kb-kana');return KM.some(m=>m[0]===v)?v:'gj'}catch{return'gj'}})();
/* 五十音は、教科書の表と同じで、右から あ行・か行… とならぶ */
const GJ=['あいうえお','かきくけこ','さしすせそ','たちつてと','なにぬねの','はひふへほ','まみむめも','や　ゆ　よ','らりるれろ','わ　を　ん'],
/* かな入力のキー。[まん中, 左, 上, 右, 下] */
FK=['あいうえお','かきくけこ','さしすせそ','たちつてと','なにぬねの','はひふへほ','まみむめも','や　ゆ　よ','らりるれろ','わをんー　'],DKT={},HDT={},SMT={};
for(const g of['かが','きぎ','くぐ','けげ','こご','さざ','しじ','すず','せぜ','そぞ','ただ','ちぢ','つづ','てで','とど','はば','ひび','ふぶ','へべ','ほぼ'])DKT[g[0]]=g[1];
for(const g of['はぱ','ひぴ','ふぷ','へぺ','ほぽ'])HDT[g[0]]=g[1];for(const g of['やゃ','ゆゅ','よょ','つっ'])SMT[g[0]]=g[1];
const KBASE={};for(const t of[DKT,HDT,SMT])for(const k in t)KBASE[t[k]]=k;
/* 最後の字に、゛や゜を付ける、小さくする。もう一度おすと、もとにもどる */
function kMark(t){if(!playing())return;const r=read(buf),l=r.slice(-1),b=KBASE[l]||l,n=t[b];if(!n)return;FT=null;buf=r.slice(0,-1)+(l===n?b:n);drawBuf()}
/* かな入力で、同じキーを続けておしたときに字を送る。FT は、いま送っているキーの番号と何番めか */
let FT=null;
function fTap(r,d){if(!playing())return;const L=[...FK[r]].filter(c=>c!=='　');if(d>0){const c=FK[r][d];FT=null;if(c!=='　')add(c);return}
 if(FT&&FT.r===r&&buf.length===FT.n){FT.i=(FT.i+1)%L.length;buf=buf.slice(0,-1)+L[FT.i];drawBuf()}else{add(L[0]);FT={r,i:0,n:buf.length}}}
function kPad(){const tab=`<div class="ktab" role="group" aria-label="入力のしかた">${KM.map(([k,n])=>`<button data-km="${k}" aria-pressed="${k===kMode}">${n}</button>`).join('')}</div>`,dl='<button class="kd" data-kx="del">けす</button>',ok='<button class="ok" data-kx="ok">うつ</button>';
 if(kMode==='kn'){const fk=r=>{const f=FK[r],q=(i,c)=>f[i]&&f[i]!=='　'?`<i class="${c}">${f[i]}</i>`:'';return`<button class="fk" data-fk="${r}" aria-label="${f.replace(/　/g,'')}"><b>${f[0]}</b>${q(1,'l')}${q(2,'up')}${q(3,'r')}${q(4,'d')}</button>`};
  return`<div class="kp">${tab}<div class="fp">${fk(0)}${fk(1)}${fk(2)}${dl}${fk(3)}${fk(4)}${fk(5)}<button class="kd" data-kx="nx">つぎの字</button>${fk(6)}${fk(7)}${fk(8)}<button class="ok tall" data-kx="ok">うつ</button><button class="kd" data-kx="cyc">゛゜小</button>${fk(9)}<span></span></div><p class="kh">くり返しおすと「か→き→く」とかわる。字のほうへ指をすべらせてもよい</p></div>`}
 if(kMode==='rm')return`<div class="kp">${tab}<div class="rp">${['QWERTYUIOP','ASDFGHJKL-','ZXCVBNM'].map((r,i)=>`<div class="r${i}">${[...r].map(c=>`<button data-rk="${c.toLowerCase()}" class="${/[AIUEO]/.test(c)?'vw':''}">${c==='-'?'ー':c}</button>`).join('')}${i===2?dl:''}</div>`).join('')}</div>${ok}<p class="kh">「ん」は NN。小さい「っ」は、つぎの字を2回（きって＝KITTE）</p></div>`;
 return`<div class="kp">${tab}<div class="gj">${GJ.map((r,i)=>`<div class="${i%2?'e':''}" style="grid-column:${10-i}">${[...r].map(c=>c==='　'?'<span></span>':`<button data-kc="${c}">${c}</button>`).join('')}</div>`).join('')}</div><div class="gf"><button class="kd" data-kx="dk">゛<small>が・ざ</small></button><button class="kd" data-kx="hd">゜<small>ぱ・ぴ</small></button><button class="kd" data-kx="sm">小<small>っ・ゃ</small></button><button class="kd" data-kc="ー">ー<small>のばす</small></button>${dl}${ok}</div></div>`}
/* キーは、指をはなすのを待たずに、押した瞬間に入る */
const kTap=(root,sel,f)=>root.querySelectorAll(sel).forEach(e=>{e.onpointerdown=x=>{if(x.button)return;x.preventDefault();e.classList.add('pr');setTimeout(()=>e.classList.remove('pr'),110);f(e)};e.onclick=x=>{if(!x.detail)f(e)}});
function kOn(){FT=null;const B=$('board'),X={del:()=>{FT=null;del()},ok:()=>fire(),nx:()=>{FT=null},cyc:()=>{FT=null;if(playing())mod('cyc')},dk:()=>kMark(DKT),hd:()=>kMark(HDT),sm:()=>kMark(SMT)};
 B.querySelectorAll('[data-km]').forEach(e=>e.onclick=()=>{kMode=e.dataset.km;try{localStorage.setItem('kb-kana',kMode)}catch{}B.innerHTML=kPad();kOn()});
 kTap(B,'[data-kc]',e=>{FT=null;add(e.dataset.kc)});kTap(B,'[data-kx]',e=>X[e.dataset.kx]());kTap(B,'[data-rk]',e=>{FT=null;add(e.dataset.rk)});
 B.querySelectorAll('[data-fk]').forEach(b=>{const r=+b.dataset.fk;let p=null,d=0,o=null;/* 押した瞬間に1つ目の字を入れ、指をすべらせたら、その字に入れかえる */const back=()=>{buf=o.s;FT=o.f&&{...o.f}},dir=e=>{const x=e.clientX-p[0],y=e.clientY-p[1];return Math.hypot(x,y)<22?0:Math.abs(x)>Math.abs(y)?x<0?1:3:y<0?2:4},end=()=>{p=null;b.removeAttribute('data-d')};
  b.onpointerdown=e=>{if(e.button)return;e.preventDefault();b.setPointerCapture(e.pointerId);if(!playing())return;p=[e.clientX,e.clientY];d=0;b.dataset.d=0;o={s:buf,f:FT&&{...FT}};fTap(r,0)};
  b.onpointermove=e=>{if(!p||!playing())return;const n=dir(e);if(n===d)return;d=n;b.dataset.d=d;back();fTap(r,d);drawBuf()};b.onpointerup=()=>{if(p)end()};b.onpointercancel=()=>{if(p&&playing()){back();drawBuf()}end()}})}
$('board').innerHTML=kPad();kOn();
const tap=(id,f)=>$(id).onclick=()=>{$(id).blur();f()};

/* ---- 声で答える（ブラウザの音声認識が使える端末だけ） ---- */
let rec=null,listening=false;
const clean=t=>hira(String(t).replace(/[\s。、．，,.!?！？「」]/g,''));
function micUI(){$('mic').hidden=S.kb!=='v';$('mic').textContent=listening?'きいています…':'話して答える';$('mic').classList.toggle('on',listening)}
function stopListen(){if(rec&&listening){try{rec.abort()}catch{}}listening=false;micUI()}
function listen(){if(!SR||!playing())return;if(listening){try{rec.stop()}catch{}return}
 const q=G.cur;rec=new SR();rec.lang='ja-JP';rec.interimResults=true;rec.maxAlternatives=5;rec.continuous=false;listening=true;micUI();
 rec.onresult=e=>{KR.touch();const r=e.results[e.results.length-1],alts=[...r].map(a=>clean(a.transcript)).filter(Boolean);$('buf').textContent=alts[0]||'';if(!r.isFinal)return;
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
 G={mode,gr,unit,stage:o.stage,custom:!!o.list,q,qi:-1,n:0,life:3,score:0,combo:0,max:0,done:[],ph:'',t:0,p:0,hint:0,lim:mode==='prac'?0:+S.sp,time:300,world:mode==='stage'?o.stage%5:mode==='chal'?0:0|rnd(5),xp0:PR.xp,md0:wallet(),gainMd:0,mt:0,pt:0,yx:0,yh:0,hpMax:mode==='chal'?10:q.length,hp:0,kills:0,ta:mode==='chal'&&!!o.ta,gmd:0,gok:0};if(G.ta)G.time=0;ALOG.log('kanji-beam',mode==='stage'?'ステージ':mode==='prac'?'練習':G.ta?'50問トライ':'5分チャレンジ',grName(gr)+(KAN(gr)&&+unit?` 単元${unit}まで`:'')+(mode==='stage'?` ステージ${+o.stage+1}`:''));
 if(PR.day!==today()){PR.day=today();PR.medal+=3;G.gainMd+=3;G.daily=1;save()}
 paused=false;parts=[];beam=null;show('game');$('pause').hidden=$('ans').hidden=true;$('board').hidden=S.bd!=='1';$('panel').classList.toggle('pad',S.bd==='1');$('band').textContent='';micUI();intro()}
function intro(){G.ph='intro';G.t=0;G.hp=G.hpMax;G.cur=null;$('card').hidden=true;buf='';drawBuf();SE.stage();
 const s=ST[G.world];pop(G.mode==='stage'?`ステージ${G.stage+1}`:G.mode==='chal'?`${G.kills?'つぎの妖怪':'スタート'}`:'練習',G.mode==='prac'?'#8fe39b':'#ffe14a',`${s.n}　${s.y}があらわれた！`);hud()}
// ゲリラ：ときどき1つ上の学年の問題が出る。正解するとメダルがたくさんもらえる（ステージと5分チャレンジだけ）
const UPGR={'1':'2','2':'3','3':'4','4':'5','5':'6','6':'jh','jh':'hd'},GUERRILLA=.1,GMD=5;
function nextQ(){stopListen();if(G.ta&&G.done.filter(d=>d.ok&&!d.gb).length>=50)return finish(true);if(G.hp<=0)return ko();
 const up=UPGR[G.gr],gl=up&&(G.mode==='stage'||G.mode==='chal'&&!G.ta)&&G.n>0&&!(G.cur&&G.cur.gb)&&rnd(1)<GUERRILLA?items(up):null;
 if(gl&&gl.length){G.cur={...gl[0|rnd(gl.length)],gb:1}}else{G.qi++;if(G.qi>=G.q.length){G.q=shuffle(G.q);G.qi=0}G.cur={...G.q[G.qi]}}
 $('card').classList.toggle('gb',!!G.cur.gb);if(G.cur.gb){pop('ゲリラ！','#ffd83d',`${grName(UPGR[G.gr])}の漢字。読めたらメダル+${GMD}`);tone(988,.12,'square',988,.06);tone(1319,.2,'square',1319,.06,.12)}
 buf='';G.hint=0;G.p=0;G.t=0;G.ph='play';G.miss=0;G.ax=W*(.3+rnd(.4));G.ad=rnd(1)<.5?-1:1;$('cw').innerHTML=cardHTML(G.cur);$('card').hidden=false;$('card').style.opacity=1;say('');drawBuf();tone(240,.35,'sawtooth',900,.06);hud()}
function hint(){if(!playing())return;G.hint=Math.min(G.hint+1,G.cur.y[0].length);buf='';drawBuf()}
function fire(){if(!playing()||!buf)return;const q=G.cur,a=[read(buf),read(buf,true)],hitY=q.y.find(y=>a.includes(y));
 if(!hitY){G.miss=1;G.combo=0;buf='';beam={t:0,miss:1,s:rnd(1)<.5?-1:1};SE.ng();say('おしい、ちがう読み！',1.2);hud();return}
 G.combo++;G.max=Math.max(G.max,G.combo);const left=G.lim?1-G.p:0,pt=Math.round((100+100*left+Math.min(G.combo,10)*10)*(G.hint?.5:1));G.score+=pt;
 const xp=G.hint||G.miss?5:10;PR.xp+=xp;G.n++;G.done.push({w:q.w,y:q.y,s:q.s,ok:true,miss:G.miss,hint:G.hint,gb:q.gb});save();
 beam={t:0};G.ph='hit';G.t=0;G.boom=0;SE.ok();say('');if(q.gb){const m=G.hint?2:GMD;G.gmd+=m;G.gok++;pop(`メダル+${m}`,'#ffd83d','ゲリラ成功！')}else pop(`+${pt}`,G.combo>2?'#ffb02e':'#fff',G.combo>1?`${G.combo}れんぞく！`:'');
 $('band').innerHTML=`<b>${esc(q.w)}</b>${esc(hitY)}　${esc(imi(q.w))}`;hud()}
function miss(pass){const q=G.cur;G.combo=0;G.n++;G.done.push({w:q.w,y:q.y,s:q.s,ok:false,pass,gb:q.gb});save();if(G.mode==='stage'&&!q.gb)G.life--;
 if(G.mode!=='chal'&&!q.gb)G.q.splice(G.qi+1+(0|rnd(Math.max(1,G.q.length-G.qi))),0,{g:q.g,u:q.u,s:q.s,w:q.w,y:q.y}); // あとでもう一度出す
 G.ph='ans';G.t=0;G.hurt=1;buf='';stopListen();$('card').hidden=true;$('band').textContent='';SE.dmg();hud();
 $('ans').innerHTML=`<div><h3 class="t">${pass?'答えはこれ！':'消えちゃった…'}${G.mode==='stage'?`　のこり${'♥'.repeat(Math.max(0,G.life))||'0'}`:''}</h3><div class="sn">${cardHTML(q)}</div><div class="big">${esc(q.w)}</div><div class="rd">${esc(q.y.join('・'))}</div>${imi(q.w)?`<div class="im">${esc(imi(q.w))}</div>`:''}<button class="go" id="ansgo">${G.mode==='stage'&&G.life<=0?'結果を見る':'つぎへ'}</button></div>`;
 $('ans').hidden=false;$('ansgo').focus();G.auto=G.mode==='chal'?2.6:0}
function ansNext(){if(!G||G.ph!=='ans')return;$('ans').hidden=true;G.hurt=0;if(G.mode==='stage'&&G.life<=0)return finish(false);nextQ()}
$('ans').onclick=e=>{if(e.target.closest('#ansgo')||e.target===$('ans'))ansNext()};
function ko(){G.ph='ko';G.t=0;G.boom=0;G.cur=null;G.kills++;$('card').hidden=true;SE.ko();pop(`${ST[G.world].y}をたおした！`,'#ffe14a');hud()}
function hud(){if(!G)return;$('yname').textContent=ST[G.world].y;$('yhpb').style.width=(100*Math.max(0,G.hp)/G.hpMax)+'%';$('yhpn').textContent=`HP ${Math.max(0,G.hp)}/${G.hpMax}`;
 $('tag').textContent=G.mode==='stage'?`ステージ${G.stage+1}　${label('sp',S.sp)}`:G.mode==='chal'?(G.ta?`50問トライ　正解 ${G.done.filter(d=>d.ok).length}/50`:`正解 ${G.done.filter(d=>d.ok).length}問`):'練習（時間制限なし）';
 $('sc').innerHTML=G.mode==='prac'?'':`とくてん <b>${G.score}</b>`;$('sc').hidden=G.mode==='prac';
 const L=$('life');L.className=G.mode==='chal'?'c':'';L.textContent=G.mode==='stage'?'♥'.repeat(Math.max(0,G.life))+'♡'.repeat(3-Math.max(0,G.life)):G.mode==='chal'?`${0|G.time/60}:${String(0|G.time%60).padStart(2,'0')}`:'';$('pass').textContent=G.mode==='prac'?'答えを見る':'パス'}
function finish(clear,quit){stopListen();const g=G;G=null;paused=false;$('pause').hidden=true;$('card').hidden=true;
 const ok=g.done.filter(d=>d.ok&&!d.gb).length,perfect=g.done.filter(d=>!d.gb).every(d=>d.ok&&!d.miss),lv0=lvOf(g.xp0);let t,s='',md=0,noMd='';const lowG=gLow(g.gr),lowOne=gOne(g.gr);
 if(g.mode==='stage'){const k=g.gr+'-'+g.unit+'-'+g.stage,o=PR.clear[k]||0;
  if(clear){const st=perfect?2:1;PR.clear[k]=Math.max(o,st);md+=2;PR.xp+=st===2?50:30;if(o<1)md+=3;if(st===2&&o<2)md+=5;if((lowG||lowOne)&&o>=1&&!(st===2&&o<2))noMd=`${grName(g.gr)}のクリアずみのステージなので、メダルはもらえません`;t=st===2?'クリア2 達成！':'ステージクリア！';s=`ステージ${g.stage+1} <b>クリア${PR.clear[k]}</b>　`+(PR.clear[k]<2?'1回もまちがえずにたおすとクリア2　':'')}
  else{t=quit?'ここまで！':'また挑戦しよう！';s=`${ok}問 正解　`}}
 else if(g.mode==='chal'&&g.ta){const end=ok>=50,k=g.gr+'-'+g.unit,b=PR.bt[k]||0,tm=fmtT(g.time);md+=Math.floor(ok/5);t=end?`50問 ${tm}！`:'ここまで！';
  if(end&&(!b||g.time<b)){PR.bt[k]=g.time;md+=5;t='自己ベスト更新！';s=`50問 <b>${tm}</b>${b?`（前は${fmtT(b)}）`:''}　`}else s=(end?'':`${ok}問で やめたので、ベストには残りません　`)+(b?`ベスト ${fmtT(b)}　`:'')}
 else if(g.mode==='chal'){const end=g.time<=0,k=g.gr+'-'+g.unit,b=PR.best[k]||0;t=`${ok}問 正解！`;md+=Math.floor(ok/5);
  if(end&&ok>b){PR.best[k]=ok;md+=5;t='自己ベスト更新！';s=`<b>${ok}問</b> 正解${b?`（前は${b}問）`:''}　`}else s=(end?'':'途中でやめたので、ベストには残りません　')+(b?`ベスト ${b}問　`:'');s+=`たおした妖怪 ${g.kills}体　`}
 else t=clear?'練習おわり！':'ここまで！';
 if(lowG&&g.mode==='chal'){if(PR.lcd===today())noMd=`${grName(g.gr)}のチャレンジのメダルは1日1回だけ。今日はもうもらいました`;else if(md+g.gmd>0)PR.lcd=today()}
 if(lowOne&&g.mode==='chal'&&!noMd){if(!PR.l1||PR.l1.d!==today())PR.l1={d:today(),n:0};if(PR.l1.n>=L1_N)noMd=`${grName(g.gr)}のチャレンジのメダルは1日${L1_N}回まで。今日はもうもらいました`;else if(md+g.gmd>0){PR.l1.n++;s+=`${grName(g.gr)}のチャレンジ 今日${PR.l1.n}/${L1_N}回め　`}}
 if(noMd){md=0;g.gmd=0;g.gok=0;s+=noMd+'　'}
 const dmMsg=dmCheck(g,clear,quit,ok);
 const u=PR.use;md+=g.gmd;const gf=lowOne&&g.mode==='chal'?1:gRate(g.gr);if(gf!==1&&md>0){const m2=Math.max(1,Math.round(md*gf));s+=`${grName(g.gr)}の問題なので メダル×${gf}（${md}→${m2}まい）　`;md=m2}const nb=md>0?Math.max(1,Math.round(md*nkBonus(u))):0;md+=nb;if(g.gok)s+=`ゲリラ成功 ${g.gok}問（メダル+${g.gmd}）　`;if(nb)s+=`なかまボーナス +${nb}まい　`;
 PR.medal+=md;g.gainMd+=md;if(dmMsg.bonus){PR.medal+=DM_MD;g.gainMd+=DM_MD}if(dmMsg.t)s=`<b style="color:#ffe14a">${dmMsg.t}</b>　`+s;const cx0=PR.cx[u]||0,f0=nkForm(u),n0=nkName(u);PR.cx[u]=cx0+Math.max(0,PR.xp-g.xp0);const evo=nkForm(u)>f0;if(evo)nkPic(nkKey(u,nkForm(u)));save();const lv1=lvOf(PR.xp),newP=NK_ALL.filter(c=>c.r==='x'&&c.lv>lv0&&c.lv<=lv1);
 show('end');if(clear||g.mode==='chal')SE.clear();if(newP.length||evo)setTimeout(SE.lv,900);
 const HUE=['#ff4f6d','#ffb02e','#ffe14a','#2fd06b','#3fb6ff','#a45cff'];
 $('ttl').innerHTML=clear||g.mode==='chal'?[...t].map((c,i)=>`<span style="color:${HUE[i%6]}">${c}</span>`).join(''):t;
 $('sum').innerHTML=`${s}${g.mode!=='prac'?`とくてん ${g.score}　`:''}<i class="md"></i>+${g.gainMd}${g.daily?'（今日はじめてのボーナス3まいをふくむ）':''}　<span style="color:#7ad0ff">経験値 +${PR.xp-g.xp0}</span>`;
 $('got').innerHTML=(lv1>lv0?`<div><b style="font-size:24px">レベルアップ！ Lv.${lv1}</b></div>`:'')+(evo?`<div><img alt="" src="img/${nkKey(u,nkForm(u))}.webp"><b>「${n0}」が「${nkName(u)}」に進化した！</b></div>`:nkLv(PR.cx[u])>nkLv(cx0)?`<div>${nkName(u)} Lv.${nkLv(PR.cx[u])} になった！${nkNext(u)?`（Lv.${nkNext(u)}で進化）`:''}</div>`:'')+newP.map(c=>`<div><img alt="" src="img/${nkKey(c.id,0)}.webp">新しいなかま「${c.n[0]}」！</div>`).join('')+(g.md0<GACHA&&wallet()>=GACHA?`<div>メダルが${GACHA}まいたまった！ガチャを回せるよ</div>`:'');
 afterPlay(g,clear);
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
 if(!inGame){if(!$('home').hidden){const r=$('mid').children[1].getBoundingClientRect(),lw=$('low').getBoundingClientRect(),cx=r.left+r.width/2,ps=Math.max(30,Math.min(r.height/3.4,r.width/3.6,150)),py=lw.top-ps*1.2;
  g.save();g.globalAlpha=.85;const gr=g.createRadialGradient(cx,py-ps*.4,0,cx,py-ps*.4,ps*2.1);gr.addColorStop(0,'#fff8c8');gr.addColorStop(.7,'#ffe98acc');gr.addColorStop(1,'rgba(255,233,138,0)');g.fillStyle=gr;g.beginPath();g.arc(cx,py-ps*.4,ps*2.1,0,7);g.fill();g.restore();
  nkDraw(cx,py,ps,PR.use,PR.eq)}}
 else step(dt,SH);
 drawParts(dt);if(inGame&&G&&G.hurt&&G.t<.3){g.fillStyle='rgba(255,30,60,'+(.45*(1-G.t/.3))+')';g.fillRect(0,0,W,H)}g.restore()}
function step(dt,SH){G.t+=dt;if(G.ph==='play'&&dt)KR.tick(dt);if(G.mt>0){G.mt-=dt;if(G.mt<=0)say('')}if(G.pt>0){G.pt-=dt;if(G.pt<=0)$('pop').innerHTML=''}if(G.yh>0)G.yh-=dt;
 if(G.mode==='chal'){const before=0|G.time;if(G.ta)G.time+=dt;else G.time=Math.max(0,G.time-dt);if((0|G.time)!==before)hud();if(!G.ta&&G.time<=0)return finish(true)}
 if(G.ph==='intro'&&G.t>1.7)nextQ();
 if(G.ph==='play'&&G.lim){G.p=clamp((G.t-.55)/G.lim,0,1);if(G.p>=1)return miss(false)}
 if(G.ph==='ans'&&G.auto&&G.t>G.auto)return ansNext();
 const m=ypos(SH),ps=Math.min(62,SH*.13,W*.12),py=SH-ps*1.25,ym=yMouth(ST[G.world].m),mouth=m.y+m.s*ym[1],mx0=m.x+m.s*ym[0];
 // 妖怪
 let ys=1,yr=0;G.yx=0;
 if(G.ph==='ko'){const t=G.t-.35;if(t>0&&!G.boom){G.boom=1;burst(m.x,m.y,40,m.s/60+.4)}if(t>0&&!calm)yr=Math.sin(t*40)*.12;ys=1+clamp(t*.3,0,.3);if(t>.9&&G.boom===1){G.boom=2;burst(m.x,m.y,160,m.s/45+.6,['#ffd83d','#fff','#ff5a36',ST[G.world].sun]);tone(80,.6,'sawtooth',30,.2)}if(t>.9)m.vis=0}
 const spit=G.ph==='play'&&G.t>.25&&G.t<.7;if(spit&&!calm)ys*=1+.15*Math.sin((G.t-.25)/.45*Math.PI);
 if(m.vis){g.save();g.translate(m.x,m.y);g.rotate(yr);g.scale(m.s*ys,m.s*ys);if(G.ph==='ko'&&G.t>.35&&(0|G.t*16)%2)g.globalAlpha=.5;MON[ST[G.world].m]();g.restore()}
 if(G.ph==='ko'&&G.t>2.6){if(G.mode==='chal'){G.world=(G.world+1)%5;return intro()}return finish(true)}
 // 問題はいつも画面の真ん中。妖怪の口からビームで吐き出される
 const c=$('card');c.style.fontSize=Math.min(SH*.075,46,Math.max(20,W*.045))+'px';const ch=c.offsetHeight,cw=c.offsetWidth,tx=W/2,ty=Math.max(60+ch/2,(56+(py-ps*1.9))/2);
 if(G.cur&&(G.ph==='play'||G.ph==='hit')){const k=G.ph==='hit'?1:G.t<.45?0:.3+.7*ease((G.t-.45)/.15);
  if(G.ph==='play'&&G.t>.25&&G.t<.75&&!calm){const a=G.t<.45?1:1-(G.t-.45)/.3,f=ease((G.t-.25)/.2),ex=mx0+(tx-mx0)*f,ey=mouth+(ty-mouth)*f,mw=m.s*.3,tw=Math.max(mw,Math.min(cw*.4,110)*k);g.save();g.globalAlpha=a;P(YB[G.world],[mx0-mw,mouth],[ex-tw,ey],[ex+tw,ey],[mx0+mw,mouth]);P('#fff',[mx0-mw*.35,mouth],[ex-tw*.3,ey],[ex+tw*.3,ey],[mx0+mw*.35,mouth]);E('#fff',mx0,mouth,mw*1.1,mw*.6);g.restore()}
  c.style.transform=`translate(${tx}px,${ty}px) translate(-50%,-50%) scale(${k})`;
  const bd=$('band');bd.style.top=Math.round(ty+ch/2+12)+'px';bd.style.bottom='auto';bd.style.opacity=G.ph==='hit'&&G.t<.3?0:1;
  c.style.opacity=k<=0?0:G.lim&&G.ph==='play'?(G.p<.5?1:Math.max(0,1-(G.p-.5)/.5)):1;c.querySelector('#ctime i').style.transform=`scaleX(${G.lim?1-G.p:1})`;$('ctime').hidden=!G.lim}
 // なかま
 const want=G.ph==='play'||G.ph==='hit'?tx:W/2;px=px||W/2;px+=(want-px)*Math.min(1,dt*5);
 const bf=beam?beam.t/.32:1,nb=nkDraw(px,py,ps,PR.use,PR.eq,{fire:bf<1?1-bf:0});
 if(beam){beam.t+=dt;const f=beam.t/.32;if(f<1){const[c1,c2]=beamCol(PR.eq),ev=1+.4*nb.f,bx=beam.miss?tx+beam.s*W*.3:tx,by=beam.miss?SH*.05:ty,w=(ps*.4*(1-f)+2)*ev,mx=nb.mx,my=nb.my;
  if(nb.f>1){g.save();g.globalAlpha=.35*(1-f);P('#fff',[mx-w*1.8,my],[bx-w*1.2,by],[bx+w*1.2,by],[mx+w*1.8,my]);g.restore()}
  P(c1,[mx-w,my],[bx-w*.5,by],[bx+w*.5,by],[mx+w,my]);P(c2,[mx-w*.4,my],[bx-w*.2,by],[bx+w*.2,by],[mx+w*.4,my]);
  if(nb.f)for(let k=0;k<3+nb.f*2;k++){const q=(k/(3+nb.f*2)+f*1.5)%1;star(k%2?'#fff':c1,mx+(bx-mx)*q+Math.sin(k*2.3+T*9)*w,my+(by-my)*q,ps*.12,0)}}else beam=null}
 if(G.ph==='hit'){if(!G.boom&&G.t>.14){G.boom=1;burst(tx,ty,50,1,['#fff','#ffe14a',INK,'#ff8fa8']);c.hidden=true}
  if(G.boom===1&&G.t>.3){G.boom=2;G.hp--;tone(120,.25,'square',60,.12);hud();$('yhp').classList.remove('dm');void $('yhp').offsetWidth;$('yhp').classList.add('dm')}
  if(G.t>(G.mode==='prac'?2.2:1.5)){$('band').textContent='';nextQ()}}}

/* ---- 記録・プレイ時間・パスキー（kiroku.js。漢字パンチと同じしくみ） ---- */
// 先生が「設定」シートで決めた学年・単元。変わったときだけ合わせる（そのあと児童が変えてもよい）
function applyConf(c){if(!c)return;if(typeof c.gr==='string'&&S.cg!==c.gr){S.cg=c.gr;save();if(!$('home').hidden)home(true)}const k=c.gr+'-'+c.unit;if(S.conf===k)return;S.conf=k;if(/^([1-6]|jh|hd)$/.test(c.gr)){S.gr=c.gr;S.unit=KAN(c.gr)&&c.unit<=TANGEN['g'+c.gr].length?c.unit:0}save();if(!$('home').hidden)home(true)}
/** 先生用：全ステージのクリア2、全部のなかま（いちばん上のレベル）とコスチューム */
function fullData(){for(const gr of['1','2','3','4','5','6','jh','hd'])for(let u=0;u<=(KAN(gr)?TANGEN['g'+gr].length:0);u++)stages(gr,u).forEach((_,i)=>{PR.clear[gr+'-'+u+'-'+i]=2});
 PR.xp=Math.max(PR.xp,xpFor(Math.max(NK_MAX,...NK_ALL.map(c=>c.lv||1))));for(const c of NK_ALL){PR.cx[c.id]=Math.max(PR.cx[c.id]||0,nkXpFor(NK_MAX));if(c.r!=='x')PR.nk[c.id]=PR.nk[c.id]||1}
 KAZARI.forEach((_,i)=>{PR.item[i]=PR.item[i]||1});PR.medal=PR.used+Math.max(wallet(),9999);save();home(true)}
/* 児童の学年：先生用画面で決めた学年（学級コードで入った端末に届く）。届いていなければ config.js の KB_CLASS_GR。
 その学年より下の問題ではメダルが少なく、上の問題では多くなる */
/* ---- 今日のミッション（デイリーボーナス）：自分の学年以上で、正答率80%以上のクリアを3回、1つ下の学年以上のチャレンジを最後まで1回。両方できたらメダル100まい。途中でやめた回は数えない ---- */
const DM_MD=100,DM_N=3,DM_ACC=.8;
function dmToday(){if(!PR.dm||PR.dm.d!==today())PR.dm={d:today(),c:0,ch:0,got:0};return PR.dm}
function dmCheck(g,clear,quit,ok){const m=dmToday(),r={t:'',bonus:false};if(quit||m.got)return r;const cg=classGr(),up=!cg||GORD.indexOf(String(g.gr))>=GORD.indexOf(cg);
 const L=g.done.filter(d=>!d.gb),acc=L.length?L.filter(d=>d.ok&&!d.miss).length/L.length:0;
 if(g.mode==='stage'&&clear&&m.c<DM_N){if(!up)r.t=`今日のミッション：${grName(cg)}より下の学年なので数えません`;else if(acc<DM_ACC)r.t=`今日のミッション：正答率${Math.round(acc*100)}%なので数えません（80%から）`;else{m.c++;r.t=`今日のミッション：クリア ${m.c}/${DM_N}`}}
 if(g.mode==='chal'&&(g.ta?ok>=50:g.time<=0)&&!m.ch){if(cg&&GORD.indexOf(String(g.gr))<GORD.indexOf(cg)-1)r.t=`今日のミッション：チャレンジは${grName(GORD[GORD.indexOf(cg)-1])}より下の学年なので数えません`;else{m.ch=1;r.t='今日のミッション：チャレンジ達成'}}
 if(m.c>=DM_N&&m.ch){m.got=1;r.bonus=true;r.t=`今日のミッション達成！ メダル+${DM_MD}`}return r}
const GORD=['1','2','3','4','5','6','jh','hd'],classGr=()=>S.cg||String(window.KB_CLASS_GR||''),
 L1_N=3,gOne=pg=>{const c=classGr(),i=GORD.indexOf(c);return!!c&&i>0&&GORD.indexOf(String(pg))===i-1},
 gLow=pg=>{const c=classGr(),i=GORD.indexOf(c);return!!c&&i>=0&&GORD.indexOf(String(pg))<=i-2},
 gRate=pg=>{const c=classGr();if(!c||GORD.indexOf(c)<0)return 1;const d=GORD.indexOf(String(pg))-GORD.indexOf(c);return d>0?1.5:d===0?1:d===-1?.5:.25};
KR.init({grades:[['1','1年'],['2','2年'],['3','3年'],['4','4年'],['5','5年'],['6','6年'],['jh','中学']],gradeDef:String(window.KB_CLASS_GR||''),gradeNote:'この学年より下の学年の問題を遊ぶと、もらえるメダルが少なくなります（1つ下は半分、2つ以上下は4分の1）。クリアずみのステージをもう一度クリアしても、メダルはもらえません。1つ下のチャレンジは1日3回まで、自分の学年と同じメダルです。2つ以上下のチャレンジのメダルは1日1回だけです。上の学年の問題は1.5倍です。学級コードで入っている端末に伝わります。',full:fullData,pre:'kbr-',api:(window.KB_ENDPOINT||'').trim(),page:/^https?:/.test(location.protocol)?location.href.split(/[?#]/)[0]:'',data:['kb-prog','kb-set'],used:()=>PR.plays>0||PR.xp>0,conf:applyConf});
/* 遊び終わったら、言葉ごとの正解・まちがいを数えて、記録に足す */
function afterPlay(g,clear){PR.plays++;PR.kills+=g.kills||0;const k={};for(const d of g.done){const ok=d.ok&&!d.miss?0:1;for(const m of[PR.tm,k])(m[d.w]=m[d.w]||[0,0])[ok]++}save();
 KR.add({stage:'s',chal:'c',prac:'p'}[g.mode],grName(g.gr)+(g.unit?` ${g.unit}. ${TANGEN['g'+g.gr][g.unit-1]} まで`:''),g.mode==='stage'?clear?g.done.every(d=>d.ok&&!d.miss)?2:1:3:0,k)}
home();requestAnimationFrame(frame);
