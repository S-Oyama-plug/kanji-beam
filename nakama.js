// なかまモンスター：絵の読みこみ、レベルと進化、描きかた（art.js のあとに読む）
const NK=Object.fromEntries(NAKAMA.map(c=>[c.id,c]));
// 進化するレベル（ポケモンにならう）。経験値のなかま＝御三家と同じLv.16。レアとSRは遅い（ミニリュウ系のLv.30・Lv.55）
const NK_FORM_LV={x:[1,16],n:[1],r:[1,30],s:[1,30,55]},RARE={x:'経験値のなかま',n:'ノーマル',r:'レア',s:'SR'};
const nkKey=(id,f)=>NK[id].n.length>1?`${id}-${f+1}`:id;
const nkArt=(id,f=0)=>!!NK_POS[nkKey(id,f)];
const NK_ALL=NAKAMA.filter(c=>nkArt(c.id)),NK_GACHA=NK_ALL.filter(c=>c.r!=='x');
const NK_MAX=65,nkLv=x=>Math.min(NK_MAX,Math.floor(Math.sqrt((x||0)/8))+1),nkXpFor=l=>8*(l-1)**2;
// いまの姿（0から）。レベルが足りて、絵ができている段階まで
function nkForm(id){const c=NK[id],l=nkLv(PR.cx[id]);let f=0;for(let k=1;k<c.n.length;k++)if(l>=NK_FORM_LV[c.r][k]&&nkArt(id,k))f=k;return f}
// メダル集めのボーナス。レア度のもとの割合＋1レベルにつき1.5%（Lv.65でSRは+156%）
const NK_BONUS={x:.1,n:.2,r:.4,s:.6},nkBonus=id=>NK[id]?NK_BONUS[NK[id].r]+.015*(nkLv(PR.cx[id])-1):0;
const nkName=id=>NK[id].n[nkForm(id)];
// 見た目に選んだ姿（進化前の姿も選べる）。強さ・ボーナス・ビームの派手さは nkForm（進化後）のまま
const nkLook=id=>{const f=nkForm(id),l=PR.look&&PR.look[id];return Number.isInteger(l)&&l>=0&&l<f&&nkArt(id,l)?l:f},nkLookName=id=>NK[id].n[nkLook(id)];
const nkHave=id=>{const c=NK[id];return c&&nkArt(id)&&(c.r==='x'?lvOf(PR.xp)>=c.lv:(PR.nk[id]||0)>0)};
// 次の進化のレベル（ないときは0）
const nkNext=id=>{const f=nkForm(id),c=NK[id];return f+1<c.n.length&&nkArt(id,f+1)?NK_FORM_LV[c.r][f+1]:0};
const IMG={};
function nkPic(key){let im=IMG[key];if(!im){im=IMG[key]=new Image();im.onload=()=>{try{const c=document.createElement('canvas'),w=c.width=im.naturalWidth,h=c.height=im.naturalHeight,x=c.getContext('2d');x.drawImage(im,0,0);const d=x.getImageData(0,0,w,h).data,p=NK_POS[key],y0=Math.round(p[2]*h),y1=Math.min(h,y0+Math.round(h*.1));let s=0,n=0;for(let y=y0;y<y1;y++)for(let i=0;i<w;i++)if(d[(y*w+i)*4+3]>128){s+=i;n++}im.hx=n?s/n/w:.5}catch{im.hx=.5}if(window.nkLoaded)nkLoaded()};im.src='img/'+key+'.webp'}return im}
// 絵の置き場所。x,y は真ん中、s は大きさの目安（絵の高さは s の3倍）
function nkBox(x,y,s,id,still){const f=nkForm(id),key=nkKey(id,nkLook(id)),p=NK_POS[key],bob=calm||still?0:Math.sin(T*3)*s*.06;
 let h=s*3,w=h*p[3]/p[4];if(w>s*3.4){w=s*3.4;h=w*p[4]/p[3]}
 const L=x-w/2,Tp=y+s*1.15-h+bob;return{f,key,p,L,Tp,w,h,bob,mx:L+p[0]*w,my:Tp+p[1]*h}}
// なかまを描く。fire は口の光（0〜1）。口の位置を返す
function nkDraw(x,y,s,id,eq,o={}){if(!NK[id]||!nkArt(id))id='X01';const b=nkBox(x,y,s,id,o.still),im=nkPic(b.key);
 g.save();g.translate(x,y+b.bob);g.scale(s,s);
 const tz=eq&&eq.trail!=null&&KAZARI[eq.trail];
 if(tz){const n=7;for(let i=0;i<n;i++){const k=1-i/n,ph=calm?0:(T*2.2)%1,yy=.9+(i+ph)*.32;g.save();g.translate(Math.sin(i*1.7+T*3)*.12,yy);g.globalAlpha=k*.9;tz.p(i,k);g.restore()}}
 if(eq&&eq.aura!=null){g.save();g.globalAlpha=.35+.15*Math.sin(T*4);const gr=g.createRadialGradient(0,0,.2,0,0,1.6);gr.addColorStop(0,'#fff6a0');gr.addColorStop(1,'rgba(255,214,0,0)');g.fillStyle=gr;g.fillRect(-1.8,-1.8,3.6,3.6);g.restore();for(let i=0;i<6;i++){const a=T*1.5+i*Math.PI/3;star('#ffe14a',Math.cos(a)*1.4,Math.sin(a)*1.1,.1,0)}}
 g.restore();
 if(b.f&&!o.still){g.save();g.globalAlpha=.25+.1*Math.sin(T*5);const r=s*(1.2+.3*b.f),gr=g.createRadialGradient(x,b.Tp+b.h*.55,0,x,b.Tp+b.h*.55,r);gr.addColorStop(0,b.f>1?'#ffe9ff':'#e6fbff');gr.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gr;g.fillRect(x-r,b.Tp+b.h*.55-r,r*2,r*2);g.restore()}
 if(im.complete&&im.naturalWidth)g.drawImage(im,b.L,b.Tp,b.w,b.h);else E('#fff8',x,b.Tp+b.h*.6,b.w*.3,b.h*.35);
 const wz=eq&&eq.wing!=null&&KAZARI[eq.wing];if(wz)for(const sd of[-1,1]){g.save();g.translate(x+sd*b.w*.5,b.Tp+b.h*.45);g.scale(s,s);wz.d();g.restore()}
 const hz=eq&&eq.hat!=null&&KAZARI[eq.hat];if(hz){g.save();g.translate(b.L+(im.hx||.5)*b.w,b.Tp+b.p[2]*b.h+s*.12);g.scale(s,s);hz.d();g.restore()}
 if(o.fire>0){const[c1]=beamCol(eq),r=s*(.3+.12*b.f)*o.fire;g.save();g.globalAlpha=.8*o.fire;E(c1,b.mx,b.my,r,r);g.globalAlpha=o.fire;E('#fff',b.mx,b.my,r*.5,r*.5);g.restore()}
 return b}
// 一覧用の小さな絵。絵がまだ読めていなければ絵のファイルをそのまま使う
function nkIcon(id,eq){const k=nkKey(id,nkLook(id)),im=nkPic(k);if(!im.complete||!im.naturalWidth)return'img/'+k+'.webp';return icon('n'+k+JSON.stringify(eq||{}),150,130,(w,h)=>nkDraw(w/2,h*.55,h*.26,id,eq,{still:1}))}
// 敵の妖怪の絵（E01〜E05）。絵が読めるまでは、今までのキャンバスの絵を使う
const EN={lantern:'E01',umi:'E02',tanuki:'E03',yuki:'E04',oni:'E05'};
const enBox=id=>{const p=NK_POS[id];let h=2.4,w=h*p[3]/p[4];if(w>2.4){w=2.4;h=w*p[4]/p[3]}return[w,h]};
for(const[k,id]of Object.entries(EN)){if(!NK_POS[id])continue;const old=MON[k];nkPic(id);MON[k]=()=>{const im=nkPic(id);if(!im.complete||!im.naturalWidth)return old();const[w,h]=enBox(id);g.drawImage(im,-w/2,-h/2,w,h)}}
// 妖怪の口の位置（妖怪の大きさに対する割合）。問題のビームはここから出る
const yMouth=k=>{const id=EN[k],p=id&&NK_POS[id],im=id&&IMG[id];if(!p||!im||!im.naturalWidth)return[0,.45];const[w,h]=enBox(id);return[(p[0]-.5)*w,(p[1]-.5)*h]};
// ステージの背景の絵（BG1〜BG5）。画面いっぱいにひろげ、はみ出した所は切る。絵が読めるまでは今までの背景
const BGI=[1,2,3,4,5].map(i=>{const im=new Image();im.src=`img/BG${i}.webp`;return im});
{const old=bg;bg=(s,dt)=>{const im=BGI[s];if(!im||!im.complete||!im.naturalWidth)return old(s,dt);const k=Math.max(W/im.naturalWidth,H/im.naturalHeight),w=im.naturalWidth*k,h=im.naturalHeight*k;const ox=(W-w)/2,oy=(H-h)*.6;g.drawImage(im,ox,oy,w,h);if(!calm)fx(s,dt||0,ox,oy,w,h)}}

// 背景の動き。0:落ち葉 1:月の光のきらめきと波しぶき 2:竹の葉と光の筋 3:雪 4:かがり火のゆらぎと火の粉
const FX={};
function fx(s,dt,ox,oy,w,h){dt=Math.min(dt,.05);const X=u=>ox+u*w,Y=v=>oy+v*h,R=Math.random,L=FX[s]||(FX[s]=[]),sc=Math.min(W,H)/800;
 const add=(n,f)=>{while(L.length<n)L.push(f(true))};
 if(s===0){add(26,i=>({x:R()*W,y:i?R()*H:-20,vx:20+R()*30,vy:30+R()*40,r:R()*6,vr:(R()-.5)*4,c:['#d9822b','#c4552d','#e8b04a','#9c4a2a'][0|R()*4],z:.6+R()*.8}));
  for(const p of L){p.x+=(p.vx+Math.sin(T*1.3+p.r)*25)*dt*sc;p.y+=p.vy*dt*sc;p.r+=p.vr*dt;if(p.y>H+20||p.x>W+20)Object.assign(p,{x:R()*W*1.2-W*.3,y:-20});
   g.save();g.translate(p.x,p.y);g.rotate(p.r);g.scale(p.z*sc,p.z*sc*Math.abs(Math.cos(p.r*1.7))+.2);E(p.c,0,0,9,5);g.restore()}
  for(const[u,v]of[[.235,.505],[.43,.51],[.635,.515],[.81,.505]]){g.save();g.globalAlpha=.12+.1*Math.sin(T*3+u*20)+.05*R();E('#ffd27a',X(u),Y(v),w*.035,h*.03);g.restore()}}
 else if(s===1){add(40,()=>({u:.25+R()*.6,v:.6+R()*.17,t:R()*3}));
  for(const p of L){p.t+=dt;const a=Math.max(0,Math.sin(p.t*2.2));if(p.t>2.85){p.t=0;p.u=.3+R()*.5;p.v=.58+R()*.2}g.save();g.globalAlpha=a*.85;star('#fff',X(p.u),Y(p.v),3*sc+a*3*sc,0);g.restore()}
  g.save();g.globalAlpha=.1;for(let i=0;i<3;i++){const x=((T*12*(i+1)+i*W*.4)%(W*1.6))-W*.3;E('#dfeef2',x,Y(.55)+i*h*.02,w*.25,h*.03)}g.restore()}
 else if(s===2){add(18,i=>({x:R()*W,y:i?R()*H:-20,vx:(R()-.3)*20,vy:25+R()*25,r:R()*6,vr:(R()-.5)*3,z:.6+R()*.7}));
  g.save();g.globalAlpha=.08+.04*Math.sin(T*.7);for(const k of[-1,0,1]){P('#fffbe0',[X(.55+k*.04),Y(0)],[X(.57+k*.04),Y(0)],[X(.5+k*.25),Y(1)],[X(.42+k*.25),Y(1)])}g.restore();
  for(const p of L){p.x+=(p.vx+Math.sin(T+p.r)*15)*dt*sc;p.y+=p.vy*dt*sc;p.r+=p.vr*dt;if(p.y>H+20)Object.assign(p,{x:R()*W,y:-20});
   g.save();g.translate(p.x,p.y);g.rotate(p.r);g.scale(p.z*sc,p.z*sc);P('#8fbf4a',[-14,0],[0,-3],[14,0],[0,3]);g.restore()}}
 else if(s===3){add(90,i=>({x:R()*W,y:i?R()*H:-10,z:R(),ph:R()*6}));
  g.save();g.fillStyle='#fff';for(const p of L){const sp=(30+p.z*70)*sc;p.y+=sp*dt;p.x+=(Math.sin(T*.8+p.ph)*20-15)*p.z*dt*sc;if(p.y>H+10){p.y=-10;p.x=R()*W*1.1}if(p.x<-10)p.x=W+10;g.globalAlpha=.5+p.z*.5;g.beginPath();g.arc(p.x,p.y,(1.2+p.z*3)*sc,0,7);g.fill()}g.restore()}
 else if(s===4){for(const[u,v]of[[.163,.595],[.836,.595]]){g.save();g.globalCompositeOperation='lighter';g.globalAlpha=.22+.1*Math.sin(T*9+u*9)+.08*R();const r=w*.07,gr=g.createRadialGradient(X(u),Y(v),0,X(u),Y(v),r);gr.addColorStop(0,'#ffb347');gr.addColorStop(1,'rgba(255,120,0,0)');g.fillStyle=gr;g.fillRect(X(u)-r,Y(v)-r,r*2,r*2);g.restore()}
  add(30,()=>({u:R()<.5?.163:.836,x:0,y:0,t:R()*2,vx:(R()-.5)*20}));
  for(const p of L){p.t+=dt;if(p.t>2){p.t=0;p.u=R()<.5?.163:.836;p.vx=(R()-.5)*20}const x=X(p.u)+p.vx*p.t*sc+Math.sin(p.t*5+p.vx)*6*sc,y=Y(.57)-p.t*60*sc;g.save();g.globalAlpha=Math.max(0,1-p.t/2);E(p.t<.8?'#ffe08a':'#ff7a2e',x,y,2.2*sc,2.2*sc);g.restore()}}}
// コスチュームの絵（K01〜K13）。頭のもの（hat）は下のふちを頭にのせ、横のもの（wing）は真ん中に置く。絵が読めるまでは今までの絵
{const KZ=['赤いリボン','王かん','シルクハット','麦わらぼうし','天使のわ','ネコみみ','花かざり','星のかざり','ハート','ライト','はた','すず','さくら'];
 KZ.forEach((n,k)=>{const z=KAZARI.find(z=>z.n===n);if(!z)return;const im=new Image(),old=z.d;im.onload=()=>ICON.clear();im.src=`img/K${String(k+1).padStart(2,'0')}.webp`;
  z.d=function(){if(!im.complete||!im.naturalWidth)return old.call(this);const a=im.naturalHeight/im.naturalWidth;
   if(z.s==='hat'){let w=.95,h=w*a;if(h>.75){h=.75;w=h/a}g.drawImage(im,-w/2,(n==='天使のわ'?-.25:.15)-h,w,h)}
   else{let w=.7,h=w*a;if(h>.75){h=.75;w=h/a}g.drawImage(im,-w/2,-h/2,w,h)}}})}
