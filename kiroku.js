/* 記録・プレイ時間・パスキー・先生用の画面（漢字ビームと漢字パンチで同じファイルを使う）
 *
 * ・遊んだ記録とプレイ時間は端末の中にためておき、「まとめて先生に送る」をおしたときだけ送る。
 *   届いたものは消すので、次に送るのは、前に送ってからの分だけになる
 * ・「パスキーを作る」をおすと、その時点のデータを受け取り口に7日間あずける。別の端末でパスキーを入れると、続きから遊べる */
const KR=(()=>{
let O={},LOG=[],PT={},PTS={},PTQ=[],act=0,keep=0,sending=false,mvSure=false;const MAX=600,IDLE=30;
const $=i=>document.getElementById(i),esc=t=>String(t).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const get=(k,d)=>{try{const v=localStorage.getItem(O.pre+k);return v===null?d:JSON.parse(v)}catch{return d}},set=(k,v)=>{try{localStorage.setItem(O.pre+k,JSON.stringify(v))}catch{}};
const rid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,8);
const dkey=d=>`${d.getFullYear()}-${d.getMonth()+1}-${d.getDate()}`,md=t=>{const d=new Date(t);return`${d.getMonth()+1}月${d.getDate()}日`};
/** 今週の月曜から日曜まで */
const week=()=>{const n=new Date(),w=(n.getDay()+6)%7;return Array.from({length:7},(_,i)=>dkey(new Date(n.getFullYear(),n.getMonth(),n.getDate()-w+i)))};
const text=s=>{const m=Math.floor(s/60);return m>=60?`${Math.floor(m/60)}時間${m%60?m%60+'分':''}`:s>0&&!m?'1分未満':m+'分'};
const ERR={bad:'先生の受け取り口がまだ新しくなっていないため、使えません。先生に知らせてください。',net:'つながりません。もう一度ためしてください。',code:'学級コードが違うか、期間が終わっています。先生に新しいコードを聞いてください。',key:'先生用コードが違います。',locked:'まちがいが続いたため、10分ほど使えません。',pass:'パスキーが違うか、7日をすぎています。もう一度確かめてください。',big:'データが大きいため作れません。先に、学級コードで記録を先生に送ってください。',crowd:'こみ合っています。10分ほど待ってください。'};
const err=e=>ERR[e]||ERR.net;
const api=async(o,ms=45000)=>{const c=new AbortController,t=setTimeout(()=>c.abort(),ms);try{const r=await fetch(O.api,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify(o),signal:c.signal});if(!r.ok)throw'net';return await r.json()}finally{clearTimeout(t)}};

/* ---- プレイ時間：問題が出ている間だけ数える。30秒なにも操作しなければ、次に操作するまで止める ---- */
const touch=()=>{act=performance.now()};
function tick(dt){if(document.hidden||performance.now()-act>IDLE*1000)return;const k=dkey(new Date());PT[k]=(PT[k]||0)+dt;if((keep+=dt)>5)save()}
function save(){keep=0;const t=d=>new Date(d.replace(/-/g,'/'));for(const k of Object.keys(PT).sort((a,b)=>t(a)-t(b)).slice(0,-60)){delete PT[k];delete PTS[k]}set('pt',PT)}
const timeText=()=>`プレイ時間　今日 ${text(PT[dkey(new Date())]||0)}　今週 ${text(week().reduce((a,d)=>a+(PT[d]||0),0))}`;
// PTS：{日付:もう送る分に入れた秒}、PTQ：まだ届いていない分（IDつきなので、送り直しても、ほかの端末にうつしても、二重に数えられない）
const left=()=>Object.keys(PT).reduce((a,d)=>a+Math.max(0,PT[d]-(PTS[d]||0)),0)+PTQ.reduce((a,x)=>a+x.s,0);
function cut(){for(const d in PT){const s=Math.floor(PT[d]-(PTS[d]||0));if(s>0){PTQ.push({i:rid(),d,s:Math.min(s,86400)});PTS[d]=(PTS[d]||0)+s}}save();set('pts',PTS);set('ptq',PTQ)}

/* ---- 記録 ---- */
/** 1回遊ぶごとに足す。m:遊び方、u:学年と単元、w:結果、k:{漢字:[一回で正解した数,まちがえた数]} */
function add(m,u,w,k){save();const v=Object.values(k),o=v.reduce((a,x)=>a+x[0],0),x=v.reduce((a,x)=>a+x[1],0);if(!(o+x))return;
 LOG=[...LOG,{i:rid(),t:Math.round(Date.now()/1000),m,u:u.replace(/[<>"'&=]/g,'').slice(0,60),w,n:Math.min(500,o+x),o:Math.min(500,o),x:Math.min(500,x),k}].slice(-MAX);set('log',LOG)}
const rec=()=>{const r=get('rec',null);return r&&r.u>Date.now()?r:null};
const any=()=>LOG.length||left()>=1;
function mark(){const e=$('net'),r=rec();e.hidden=!O.api;e.classList.toggle('in',!!r);e.textContent=r?`${r.b}番${LOG.length?`（まだ送っていない ${LOG.length}）`:'で入っています'}`:'学級コードで入る'}

/* ---- 画面 ---- */
const open=(id,h)=>{const L=$(id);L.className='kr';L.innerHTML=`<div>${h}</div>`;L.hidden=false;L.scrollTop=0;L.onclick=e=>{if(e.target===L&&!sending)L.hidden=true};const x=L.querySelector('[data-x]');if(x)x.onclick=()=>{L.hidden=true}};
const head=t=>`<div class="hd"><h2 class="t">${t}</h2><button data-x>とじる</button></div>`;
function cls(msg=''){const r=rec(),o=get('rec',null),ls=get('sent',null),d=sending?'disabled':'';
 const st=`<div class="st"><div>まだ送っていない記録<b>${LOG.length}回</b></div><div>送っていないプレイ時間<b>${text(left())}</b></div><div>前に送った日<b>${ls?md(ls.t):'まだ'}</b></div></div>`;
 open('login',head('学級コードで入る')+(r?`<p>${r.b}番で入っています。学級コード ${esc(r.k)} は ${md(r.u)}まで使えます。</p>${st}<button class="go bg" id="krs" ${any()&&!sending?'':'disabled'}>まとめて先生に送る</button><p id="krm" role="status">${msg}</p><p class="nt">このボタンをおしたときだけ、前に送ってからの記録とプレイ時間が先生に届きます。</p><button id="krx" ${d}>出る</button>`:
 `${o?'<p>学級コードの期間が終わりました。先生に新しいコードを聞いてください。記録は消えていません。</p>':''}${any()?st:''}<p class="nt">コードを入れると、これまでの記録とプレイ時間をまとめて先生に送れます。入れただけでは送られません。</p><div class="rw"><input id="krk" inputmode="numeric" maxlength="5" autocomplete="off" aria-label="学級コード" placeholder="5けた"><label>出席番号 <select id="krb"><option value="">--</option>${Array.from({length:45},(_,i)=>`<option${o&&o.b===i+1?' selected':''}>${i+1}</option>`).join('')}</select></label><button class="go" id="krg">入る</button></div><p id="krm" role="status">${msg}</p>`)+`<button class="te" id="krt" ${d}>先生用</button>`);
 $('krt').onclick=tea;
 if(r){$('krs').onclick=send;$('krx').onclick=()=>{set('rec',null);mark();cls()}}
 else $('krg').onclick=async()=>{const k=$('krk').value.normalize('NFKC').trim(),b=+$('krb').value;if(!/^\d{5}$/.test(k)||!b){$('krm').textContent='5けたのコードと出席番号を入れてください。';return}$('krg').disabled=true;$('krm').textContent='確かめています…';
  try{const x=await api({a:'chk',k},20000);if(x.ok){set('rec',{k,b,u:x.u});O.conf(x.conf);mark();return cls()}$('krm').textContent=err(x.err)}catch(e){$('krm').textContent=err(e)}$('krg').disabled=false}}
/** たまっている記録を100回分ずつ送る。学級全員が一度に押すとこみ合うので、だめなときは少し待って送り直す */
async function send(){const rc=rec();if(sending||!rc||!any())return;sending=true;cut();let done=0,sec=0,miss=0,msg='',conf=null;cls('送っています…');const say=t=>{if($('krm'))$('krm').textContent=t};
 while(LOG.length||PTQ.length){const b=LOG.slice(0,100),p=PTQ.slice(0,200);let r=null;try{r=await api({a:'send',k:rc.k,r:b.map(x=>({...x,b:rc.b})),p:p.map(x=>({...x,b:rc.b}))})}catch{}
  if(r&&r.ok){const ids=new Set(r.ids),pids=new Set(r.pids),n=LOG.length+PTQ.length;conf=r.conf;done+=b.filter(x=>ids.has(x.i)).length;sec+=p.reduce((a,x)=>a+(pids.has(x.i)?x.s:0),0);LOG=LOG.filter(x=>!ids.has(x.i));PTQ=PTQ.filter(x=>!pids.has(x.i));set('log',LOG);set('ptq',PTQ);miss=0;if(n===LOG.length+PTQ.length){msg=err('net');break}say(`送っています… ${done}回分`);continue}
  if(r&&r.err==='code'){set('rec',{...rc,u:0});break}
  if(++miss>4){msg='いまは送れませんでした。記録は残っているので、あとでもう一度おしてください。';break}
  say('こみ合っています。少し待って送り直します…');await new Promise(f=>setTimeout(f,2000+Math.random()*5000))}
 if(done||sec)set('sent',{t:Date.now(),n:done});sending=false;if(conf)O.conf(conf);mark();if(!$('login').hidden)cls((done||sec?`${[done&&done+'回分の記録',sec&&'プレイ時間 '+text(sec)].filter(Boolean).join('と、')}を先生に送りました。`:'')+msg)}

/* ---- 違う端末で開く・パスキー ---- */
const OWN=['rec','log','sent','pt','pts','ptq'];
/** ほかの人が作ったデータでも画面がこわれないように、文字と形を確かめてから入れかえる */
const clean=v=>typeof v==='string'?!/[<>"'&]/.test(v):v===null||typeof v!=='object'||Object.entries(v).every(([k,x])=>clean(k)&&clean(x));
function move(){let svg='';try{const q=qrcode(0,'M');q.addData(O.page);q.make();svg=q.createSvgTag({cellSize:8,margin:32,scalable:true})}catch{}mvSure=false;
 open('qr',head('違う端末で開く')+`<p>開きたい端末のカメラで、このQRコードを読みとってね。</p>${svg}<p id="qu">${esc(O.page)}</p>${O.api?`<div class="krb"><h3>この端末のデータをうつす</h3><p class="nt">学校で作って、家の端末の「違う端末で開く」で入れると、家でも続きから遊べます。学校にもどるときは、家で新しいパスキーを作ります。</p><button id="mkb">パスキーを作る</button><div id="mkv" class="t" hidden></div><p id="mkm" role="status"></p></div><div class="krb"><h3>パスキーを入れて、続きから遊ぶ</h3><input id="mki" inputmode="numeric" maxlength="12" autocomplete="off" aria-label="パスキー" placeholder="10けた"><button class="go bg" id="mkg">データを引きつぐ</button><p id="mkr" role="status"></p></div>`:'<p class="nt">メダルや記録は、端末ごとに別々になるよ。</p>'}`);
 if(!O.api)return;
 $('mkb').onclick=async()=>{const b=$('mkb'),m=$('mkm');b.disabled=true;$('mkv').hidden=true;m.textContent='作っています…';cut();const d={};for(const k of[...O.data,...OWN.map(k=>O.pre+k)]){const v=localStorage.getItem(k);if(v!==null)d[k]=JSON.parse(v)}
  try{const r=await api({a:'pkc',d:JSON.stringify({g:O.pre,d})});if(r.ok){$('mkv').textContent=r.k.slice(0,5)+' '+r.k.slice(5);$('mkv').hidden=false;m.textContent=`${md(r.u)}まで使えます。このあとこの端末で遊んだ分は、うつりません。`}else m.textContent=err(r.err)}catch(e){m.textContent=err(e)}b.disabled=false};
 $('mki').oninput=()=>{mvSure=false};
 $('mkg').onclick=async()=>{const m=$('mkr'),k=$('mki').value.normalize('NFKC').replace(/\D/g,'');if(k.length!==10){m.textContent='10けたの数字を入れてください。';return}
  if(!mvSure&&(LOG.length||O.used())){mvSure=true;m.textContent='いまこの端末にあるデータは消えて、入れかわります。よければ、もう一度おしてください。';return}mvSure=false;$('mkg').disabled=true;m.textContent='読みこんでいます…';
  try{const r=await api({a:'pkg',k});if(r.ok){const x=JSON.parse(r.d);if(x.g!==O.pre||!x.d||typeof x.d[O.data[0]]!=='object'||!clean(x.d))throw 0;for(const n of[...O.data,...OWN.map(k=>O.pre+k)])n in x.d?localStorage.setItem(n,JSON.stringify(x.d[n])):localStorage.removeItem(n);location.reload();return}m.textContent=err(r.err)}catch(e){m.textContent=err(e)}$('mkg').disabled=false}}

/* ---- 先生用 ---- */
const PER={w:'1週間',m:'1か月',q:'3か月'};let TR=null,per='m',sure=false,fullSure=false;
function tea(){sure=fullSure=false;TR=null;open('login',head('先生用')+`<div class="rw"><label>先生用コード <input id="tk" type="password" autocomplete="off"></label><button id="tl">読みこむ</button></div>
<div class="krb"><span class="nt">いまの学級コード</span><div class="t" id="tc"></div><p id="tu"></p><p class="nt">児童は「学級コードで入る」に、このコードと出席番号を入れます。「まとめて先生に送る」をおすと、前に送ってからの記録とプレイ時間が届きます。</p><div class="rw"><span class="nt">コードを変える期間</span>${Object.keys(PER).map(k=>`<button data-p="${k}">${PER[k]}</button>`).join('')}</div><button id="tm">新しい学級コードにする</button></div>
${O.grades?`<div class="krb"><div class="rw"><label>児童の学年 <select id="tg">${O.grades.map(([v,n])=>`<option value="${v}">${n}</option>`).join('')}</select></label></div><p class="nt">${O.gradeNote||''}</p></div>`:''}<p id="tmsg" role="status"></p><div class="rw"><label>期間 <select id="ts"></select></label><button id="tcsv">CSVをコピー</button></div><div class="sc"><table id="tt"></table></div><button id="tf" disabled></button>`);$('login').firstChild.classList.add('krw');
 if(O.grades)$('tg').onchange=()=>call({a:'cgr',gr:$('tg').value,k:$('ts').value},r=>`児童の学年を「${$('tg').selectedOptions[0].textContent}」にしました。児童が学級コードで入ったときと、送ったときに伝わります。`);
 $('tk').value=get('tkey','');$('tl').onclick=$('ts').onchange=()=>load();for(const b of $('login').querySelectorAll('[data-p]'))b.onclick=()=>{per=b.dataset.p;draw()};
 $('tm').onclick=async()=>{if(TR&&!sure){sure=true;$('tm').textContent='もう一度おすと、いまのコードは使えなくなります';return}sure=false;$('tm').disabled=true;await call({a:'cmk',per},()=>'新しい学級コードにしました。児童に伝えてください。');$('tm').disabled=false;draw()};
 // 見本や動作確認のために、この端末を全部そろったデータにする。先生用コードが通ったあとだけおせる。記録と自己ベストは変えない
 $('tf').onclick=async()=>{if(!TR)return;if(!fullSure){fullSure=true;$('tf').textContent='もう一度おすと、この端末のデータが変わります（元に戻せません）';return}fullSure=false;$('tf').disabled=true;let t='全部そろったデータにしました。「違う端末で開く」でパスキーを作ると、別の端末にもうつせます。';try{await O.full()}catch{t=err('net')}if($('tmsg')){draw();$('tmsg').textContent=t}};
 $('tcsv').onclick=async()=>{try{await navigator.clipboard.writeText([TH,...sum()].map(r=>r.join(',')).join('\r\n'));$('tmsg').textContent='コピーしました。'}catch{$('tmsg').textContent='コピーできませんでした。'}};
 draw();if($('tk').value)load()}
async function call(q,done){const t=$('tk').value.trim();if(!t){$('tmsg').textContent='先生用コードを入れてください。';return}$('tmsg').textContent='読みこんでいます…';try{const r=await api({...q,t});if(!$('tmsg'))return;if(!r.ok||!r.cur){$('tmsg').textContent=err(r.ok?'bad':r.err);return}set('tkey',t);TR=r;per=r.cur.per;$('tmsg').textContent=done(r);draw()}catch(e){if($('tmsg'))$('tmsg').textContent=err(e)}}
const load=()=>call({a:'list',k:$('ts').value},r=>r.r.length||r.p.length?`${new Set([...r.r,...r.p].map(x=>x.b)).size}人から、${r.r.reduce((a,x)=>a+x.c,0)}回分の記録が届いています。`:'このコードの期間には、まだ記録が届いていません。');
const TH=['番号','プレイ時間（分）','今週（分）','遊んだ回数','問題','一回で正解','正答率','クリアした回数','まちがえた漢字','最後に送った日','学年と単元'];
function sum(){if(!TR)return[];const wk=new Set(week()),mi=l=>Math.round(l.reduce((s,x)=>s+x.s,0)/60);return[...new Set([...TR.r,...TR.p].map(x=>x.b))].sort((a,b)=>a-b).map(b=>{const a=TR.r.find(x=>x.b===b)||{c:0,n:0,o:0,cl:0,at:0,u:[],w:[]},q=TR.p.filter(x=>x.b===b),at=Math.max(a.at,...q.map(x=>x.at));return[b,mi(q),mi(q.filter(x=>wk.has(x.d))),a.c,a.n,a.o,a.n?Math.round(100*a.o/a.n)+'%':'-',a.cl,a.w.join('、'),at?md(at*1000):'-',a.u.join('、')]})}
function draw(){const c=TR&&TR.cur;$('tf').disabled=!c;if(!fullSure)$('tf').textContent='この端末を全部そろったデータにする';$('tc').textContent=c?c.k:'';$('tu').textContent=c?`${md(c.u*1000)}まで使えます。期間が終わると、この画面を開いたときに新しいコードに変わります。`:'先生用コードを入れて「読みこむ」をおすと、いまの学級コードが出ます。';for(const b of $('login').querySelectorAll('[data-p]'))b.setAttribute('aria-pressed',b.dataset.p===per);if(!sure)$('tm').textContent='新しい学級コードにする';
 if(O.grades&&$('tg'))$('tg').value=TR&&TR.cg||O.gradeDef||'';
 $('ts').innerHTML=c?TR.cs.map(x=>`<option value="${esc(x.k)}"${x.k===TR.k?' selected':''}>${md(x.t*1000)}〜${md(x.u*1000)}（${esc(x.k)}）</option>`).join(''):'<option value="">--</option>';
 const l=sum();$('tt').innerHTML=l.length?`<tr>${TH.map(h=>`<th>${h}</th>`).join('')}</tr>`+l.map(r=>`<tr>${r.map(x=>`<td>${esc(x)}</td>`).join('')}</tr>`).join(''):'';$('tcsv').disabled=!l.length}

/** o：grades 先生用画面で選べる児童の学年 [[値,名前]]（なくてもよい）、gradeNote その説明、gradeDef 決まっていないときの値、pre 端末に保存する名前の頭、api 受け取り口、page 遊ぶページ、data ゲームの保存データの名前、used() もう遊んだ端末か、conf(学年と単元)、full() 全部そろったデータにする */
function init(o){O=o;LOG=get('log',[]);PT=get('pt',{});PTS=get('pts',{});PTQ=get('ptq',[]);
 document.head.insertAdjacentHTML('beforeend',`<style>.kr>div{text-align:center}.kr>.krw{width:min(100%,900px)!important}.kr h3{margin:0;font-size:18px}.kr p:empty{display:none}.kr .nt{font-size:14px;font-weight:400}.kr .hd{display:flex;justify-content:space-between;align-items:center;gap:10px;text-align:left}.kr .hd h2{font-size:clamp(22px,4.6vw,34px)!important}.kr .hd button{flex:none}
.kr .rw{display:flex;gap:8px;flex-wrap:wrap;align-items:center;justify-content:center}.kr input{font:inherit;min-height:48px;border-radius:10px;border:3px solid #fff;background:#fff;color:#17131f;padding:4px 12px;font-size:22px;text-align:center}.kr .rw>*{flex:none;max-width:100%}.kr .rw label{display:flex;align-items:center;gap:6px}#tk{width:9em}.kr select{background:#fff;color:#17131f}#krk{width:7em;letter-spacing:.15em}#mki{width:100%;font-size:26px;letter-spacing:.12em}
.kr .st{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:8px}.kr .st div,.kr .krb{background:var(--dk);border-radius:12px;padding:10px;font-size:14px}.kr .st b{display:block;font-size:22px;line-height:1.4;color:var(--y)}.kr .krb{display:grid;gap:8px;justify-items:center}.kr .bg{width:100%;min-height:56px;font-size:20px}
#mkv{font-size:clamp(34px,8vw,54px);line-height:1.2;color:var(--y);-webkit-user-select:text;user-select:text}#tc{font-size:clamp(48px,11vw,90px);line-height:1.1;color:var(--y);letter-spacing:.06em}.kr .te{justify-self:end;min-height:36px;border-width:2px;font-size:14px}.kr .sc{overflow-x:auto}.kr table{border-collapse:collapse;background:#fff;color:#17131f;font-size:15px;width:100%;border-radius:8px}.kr th,.kr td{padding:6px 8px;border-bottom:1px solid #d9d5e2;text-align:left;white-space:nowrap}#qr svg{width:min(60vw,38vh,300px)!important}#net.in{background:#2a9d4e}</style>`);
 for(const t of['pointerdown','keydown'])addEventListener(t,touch,true);$('net').onclick=()=>cls();$('qb').onclick=move;$('qb').hidden=!O.page||typeof qrcode!=='function';
 const go=()=>{if(location.hash==='#sensei'&&O.api)tea()};go();addEventListener('hashchange',go)}
return{init,tick,touch,add,mark,rec,timeText}})();
