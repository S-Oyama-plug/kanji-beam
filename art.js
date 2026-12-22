// 絵：背景・妖怪・飛行機・飾り。すべてキャンバスに描く
const cv=document.getElementById('cv');let g=cv.getContext('2d'),W=1,H=1,T=0,parts=[];
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const rnd=n=>Math.random()*n,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const fit=()=>{const d=Math.min(2,devicePixelRatio||1);W=innerWidth;H=innerHeight;cv.width=W*d;cv.height=H*d;g.setTransform(d,0,0,d,0,0)};
addEventListener('resize',fit);fit();
const INK='#34123d';
const P=(c,...p)=>{g.beginPath();p.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();if(c){g.fillStyle=c;g.fill()}};
const O=(c,...p)=>{P(c,...p);g.lineWidth=.05;g.lineJoin='round';g.strokeStyle=INK;g.stroke()};
const E=(c,x,y,a,b=a,line)=>{g.beginPath();g.ellipse(x,y,a,b,0,0,7);if(c){g.fillStyle=c;g.fill()}if(line){g.lineWidth=line;g.strokeStyle=INK;g.stroke()}};
const Q=(c,w,...p)=>{g.beginPath();g.moveTo(p[0],p[1]);g.quadraticCurveTo(p[2],p[3],p[4],p[5]);g.lineWidth=w;g.strokeStyle=c;g.lineCap='round';g.stroke()};
const R2=(c,x,y,w,h,r,line=.05)=>{g.beginPath();g.roundRect(x,y,w,h,r);if(c){g.fillStyle=c;g.fill()}if(line){g.lineWidth=line;g.strokeStyle=INK;g.stroke()}};
const star=(c,x,y,r,line=.04)=>{g.beginPath();for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,q=i%2?r*.45:r;g.lineTo(x+Math.cos(a)*q,y+Math.sin(a)*q)}g.closePath();g.fillStyle=c;g.fill();if(line){g.lineWidth=line;g.strokeStyle=INK;g.lineJoin='round';g.stroke()}};
const heart=(c,x,y,r,line=.04)=>{g.beginPath();g.moveTo(x,y+r*.9);g.bezierCurveTo(x-r*1.4,y,x-r*.7,y-r*1.1,x,y-r*.35);g.bezierCurveTo(x+r*.7,y-r*1.1,x+r*1.4,y,x,y+r*.9);g.fillStyle=c;g.fill();if(line){g.lineWidth=line;g.strokeStyle=INK;g.stroke()}};
const flower=(c,x,y,r,line=.03)=>{for(let i=0;i<5;i++){const a=i*Math.PI*2/5-Math.PI/2;E(c,x+Math.cos(a)*r*.55,y+Math.sin(a)*r*.55,r*.42,r*.42,line)}E('#ffd83d',x,y,r*.3,r*.3,line)};
const eye=(x,y,r,px=0)=>{const bl=(T%3.4)<.12;if(bl){Q(INK,.06,x-r,y,x,y+.05,x+r,y);return}E('#fff',x,y,r,r,.05);E(INK,x+px,y+r*.15,r*.45);E('#fff',x+px-r*.15,y-r*.05,r*.15)};

/* ---- 飛行機（うしろから見た形。上が前） h:頭の飾りの位置 w:つばさの先の位置 ---- */
const PLANES=[
{n:'おりづる',lv:1,c:'#ff5a7a',h:[0,-1.05],w:[1.3,-.6],d(c){const f=calm?0:Math.sin(T*5)*.12;
 for(const d of[-1,1]){O('#fff',[d*.1,-.3],[d*1.35,-.7-f],[d*.75,.12],[d*.1,.35]);P(d<0?'#e7dcec':'#d9c8e2',[d*.1,.02],[d*1.25,-.62-f],[d*.75,.1],[d*.1,.33])}
 O('#fff',[-.1,.3],[.1,.3],[0,.95]);O(c,[0,-.42],[.3,.08],[0,.5],[-.3,.08]);P('rgba(52,18,61,.2)',[0,-.42],[.3,.08],[0,.5]);O('#fff',[-.08,-.3],[.08,-.3],[.03,-1],[-.03,-1]);O(c,[-.05,-.98],[.07,-.98],[.2,-.74])}},
{n:'紙ひこうき',lv:2,c:'#2f8fff',h:[0,-.95],w:[1.25,.4],d(c){O('#fff',[0,-1],[1.3,.45],[.05,.2]);O('#e9f0ff',[0,-1],[-1.3,.45],[-.05,.2]);O(c,[0,-1],[.13,.55],[0,.78],[-.13,.55]);Q('#bcd0f5',.03,0,-.9,.5,-.1,1.1,.38)}},
{n:'プロペラ機',lv:3,c:'#ffb400',h:[0,-.55],w:[1.3,-.08],d(c){R2('#fff',-1.35,-.22,2.7,.3,.14);R2(c,-1.35,-.22,.4,.3,.12);R2(c,.95,-.22,.4,.3,.12);
 R2('#fff',-.5,.58,1,.18,.08);P(c,[-.06,.4],[.06,.4],[.04,.95],[-.04,.95]);g.lineWidth=.05;g.stroke();E(c,0,0,.25,.82,.05);E('#9fe3ff',0,-.32,.13,.2,.05);
 E(INK,0,-.84,.07);const s=calm?.6:Math.abs(Math.cos(T*31));g.save();g.globalAlpha=.75;E('#ccc6d6',0,-.86,.6*s+.08,.08);g.restore()}},
{n:'ジェット機',lv:5,c:'#e5285e',h:[0,-.75],w:[1.3,.3],d(c){const fl=calm?.5:Math.random();for(const s of[-1,1]){P('#ffb02e',[s*.28-.07,.75],[s*.28+.07,.75],[s*.28,1+fl*.35]);P('#fff3a0',[s*.28-.04,.75],[s*.28+.04,.75],[s*.28,.9+fl*.2])}
 O('#f4f2f8',[0,-.2],[1.35,.28],[1.35,.42],[0,.2],[-1.35,.42],[-1.35,.28]);O(c,[1.05,.22],[1.35,.28],[1.35,.42],[1.05,.36]);O(c,[-1.05,.22],[-1.35,.28],[-1.35,.42],[-1.05,.36]);
 O('#f4f2f8',[0,.45],[.5,.72],[.5,.82],[0,.7],[-.5,.82],[-.5,.72]);for(const s of[-1,1])E('#6d6a78',s*.28,.6,.1,.16,.05);
 E('#fff',0,0,.2,.9,.05);O(c,[-.12,.35],[.12,.35],[.03,.95],[-.03,.95]);E('#5cc8ff',0,-.5,.1,.22,.04)}},
{n:'ヘリコプター',lv:7,c:'#29b36b',h:[0,-.55],w:[1.2,-.1],d(c){P(c,[-.05,.3],[.05,.3],[.04,1.1],[-.04,1.1]);g.lineWidth=.05;g.strokeStyle=INK;g.stroke();R2(c,-.3,.98,.6,.12,.05);
 R2(INK,-.55,.35,.1,.12,.03,0);R2(INK,.45,.35,.1,.12,.03,0);R2('#c9c4d3',-.7,.45,1.4,.07,.03);E(c,0,0,.55,.5,.06);E('#9fe3ff',0,-.15,.38,.25,.05);
 E(INK,0,-.12,.06);const a=calm?.4:T*22;g.save();g.translate(0,-.12);for(const r of[a,a+Math.PI/2]){g.save();g.rotate(r);R2('#4a4458',-1.35,-.04,2.7,.08,.04,0);g.restore()}g.restore()}},
{n:'気球',lv:10,c:'#a45cff',h:[0,-1.25],w:[.8,-.45],d(c){const y=calm?0:Math.sin(T*2)*.04;g.save();g.translate(0,y);for(const s of[-1,1])Q(INK,.03,s*.42,.2,s*.3,.5,s*.2,.72);
 R2('#b87333',-.24,.7,.48,.3,.06);g.save();E(null,0,-.45,.82,.85);g.clip();E(c,0,-.45,.82,.85);for(const x of[-.55,0,.55])E('#ffd83d',x,-.45,.13,.9);g.restore();E(null,0,-.45,.82,.85,.06);P(c,[-.45,.25],[.45,.25],[.22,.48],[-.22,.48]);g.lineWidth=.05;g.stroke();g.restore()}},
{n:'UFO',lv:13,c:'#7ad0ff',h:[0,-.75],w:[1.25,.05],d(c){if(!calm){g.save();g.globalAlpha=.25+.15*Math.sin(T*6);P('#fff7a8',[-.4,.25],[.4,.25],[.8,1.2],[-.8,1.2]);g.restore()}
 E(c,0,-.2,.45,.5,.06);E('#fff',-.15,-.4,.1,.15);E('#b9bcc9',0,.05,1.3,.32,.06);E('#8c8fa0',0,.12,1.05,.16);for(let i=0;i<5;i++)E((0|T*4+i)%2?'#ffe14a':'#ff5a7a',-.8+i*.4,.05,.09,.07,.03)}},
{n:'ロケット',lv:16,c:'#ff7a1a',h:[0,-1.25],w:[.62,.62],d(c){const fl=calm?.5:Math.random();P('#ffb02e',[-.22,.75],[.22,.75],[0,1.25+fl*.4]);P('#fff3a0',[-.12,.75],[.12,.75],[0,1+fl*.2]);
 for(const s of[-1,1])O(c,[s*.25,.2],[s*.62,.62],[s*.62,.82],[s*.25,.68]);g.beginPath();g.moveTo(0,-1.2);g.bezierCurveTo(.5,-.7,.38,.5,.28,.75);g.lineTo(-.28,.75);g.bezierCurveTo(-.38,.5,-.5,-.7,0,-1.2);g.fillStyle='#fff';g.fill();g.lineWidth=.05;g.strokeStyle=INK;g.stroke();
 g.save();g.clip();g.fillStyle=c;g.fillRect(-1,-1.3,2,.42);g.restore();E('#5cc8ff',0,-.25,.17,.17,.05);E('#fff',-.05,-.3,.05)}}];

/* ---- 飾り（ガチャ）。s:つける場所 hat=頭 wing=つばさの先 trail=うしろの光 beam=ビームの色。最後はコンプリートのごほうび ---- */
const KAZARI=[
{n:'赤いリボン',s:'hat',d(){P('#ff4f6d',[0,0],[-.4,-.22],[-.4,.2]);g.lineWidth=.04;g.strokeStyle=INK;g.stroke();P('#ff4f6d',[0,0],[.4,-.22],[.4,.2]);g.stroke();E('#ff8fa3',0,0,.1,.12,.04)}},
{n:'王かん',s:'hat',d(){O('#ffd83d',[-.35,.1],[-.38,-.3],[-.18,-.08],[0,-.38],[.18,-.08],[.38,-.3],[.35,.1]);E('#ff3b6b',0,-.02,.06);E('#3fb6ff',-.2,0,.05);E('#3fb6ff',.2,0,.05)}},
{n:'シルクハット',s:'hat',d(){R2('#2b2740',-.22,-.5,.44,.5,.04);R2('#e8344a',-.22,-.14,.44,.1,0,0);E('#2b2740',0,0,.38,.08,.04)}},
{n:'麦わらぼうし',s:'hat',d(){E('#f2cf72',0,0,.45,.1,.04);g.beginPath();g.arc(0,0,.24,Math.PI,0);g.fillStyle='#f2cf72';g.fill();g.lineWidth=.04;g.stroke();R2('#e8344a',-.24,-.08,.48,.07,0,0)}},
{n:'天使のわ',s:'hat',d(){g.save();g.globalAlpha=.9;E(null,0,-.18,.34,.09);g.lineWidth=.09;g.strokeStyle='#ffe14a';g.stroke();g.lineWidth=.025;g.strokeStyle='#e8a400';g.stroke();g.restore()}},
{n:'ネコみみ',s:'hat',d(){for(const s of[-1,1]){O('#4a4458',[s*.1,.05],[s*.36,-.38],[s*.42,.05]);P('#ff9db4',[s*.18,.02],[s*.34,-.24],[s*.37,.02])}}},
{n:'花かざり',s:'hat',d(){flower('#ff8fc8',-.2,0,.18);flower('#fff',.05,-.08,.16);flower('#ffb02e',.27,.02,.15)}},
{n:'星のかざり',s:'wing',d(){star('#ffe14a',0,0,.24)}},
{n:'ハート',s:'wing',d(){heart('#ff5a7a',0,0,.22)}},
{n:'ライト',s:'wing',d(){const on=calm||(0|T*3)%2;if(on){g.save();g.globalAlpha=.35;E('#fff7a8',0,0,.32);g.restore()}E(on?'#fff27a':'#bba86a',0,0,.12,.12,.04)}},
{n:'はた',s:'wing',d(){g.fillStyle=INK;g.fillRect(-.02,-.42,.04,.46);const w=calm?0:Math.sin(T*8)*.05;P('#3fb6ff',[.02,-.42],[.38,-.32+w],[.02,-.2]);g.lineWidth=.03;g.strokeStyle=INK;g.stroke()}},
{n:'すず',s:'wing',d(){E('#ffd83d',0,0,.17,.17,.04);g.fillStyle=INK;g.fillRect(-.1,.02,.2,.03);E(INK,0,.08,.035);E('#e8344a',0,-.2,.07,.05,.03)}},
{n:'さくら',s:'wing',d(){flower('#ffc0d8',0,0,.24)}},
{n:'白いくも',s:'trail',p(i,k){E('#ffffff',0,0,.32*k+.08,.22*k+.06)}},
{n:'にじ',s:'trail',p(i,k){const C=['#ff4f6d','#ffb02e','#ffe14a','#2fd06b','#3fb6ff','#a45cff'];E(C[i%6],0,0,.22,.18)}},
{n:'星くず',s:'trail',p(i,k){star(i%2?'#ffe14a':'#fff',0,0,.16+.1*k,0)}},
{n:'ハートの道',s:'trail',p(i,k){heart(i%2?'#ff8fa8':'#ff5a7a',0,0,.12+.08*k,0)}},
{n:'音ぷ',s:'trail',p(i,k){g.fillStyle=['#a45cff','#3fb6ff','#2fd06b'][i%3];E(g.fillStyle,0,0,.1,.08);g.fillRect(.07,-.35,.035,.35);g.fillRect(.07,-.35,.15,.05)}},
{n:'ほのお',s:'trail',p(i,k){E(i%2?'#ffb02e':'#ff5a36',0,0,.12+.14*k,.15+.18*k)}},
{n:'赤いビーム',s:'beam',c:['#ff4040','#ffd0d0']},
{n:'青いビーム',s:'beam',c:['#3fa0ff','#e0f2ff']},
{n:'みどりのビーム',s:'beam',c:['#2fd06b','#e2ffe9']},
{n:'ピンクのビーム',s:'beam',c:['#ff6fb5','#ffe3f2']},
{n:'にじいろビーム',s:'beam',c:'rainbow'},
{n:'金のオーラ',s:'aura',sp:1}];
const LAST=KAZARI.length-1,SLOTS={hat:'あたま',wing:'つばさ',trail:'うしろの光',beam:'ビームの色',aura:'とくべつ'};
const beamCol=eq=>{const i=eq&&eq.beam;const z=i!=null&&KAZARI[i];if(!z)return['#ffd83d','#fff'];if(z.c==='rainbow'){const h=(T*300)%360;return[`hsl(${h},95%,60%)`,'#fff']}return z.c};
/* 飛行機を描く。x,y は画面の位置、s は大きさ、eq はつけている飾り */
const trail=[];
function plane(x,y,s,pi,eq,moving=true){const pl=PLANES[pi]||PLANES[0];g.save();g.translate(x,y+(calm?0:Math.sin(T*3)*s*.06));g.scale(s,s);
 const tz=eq&&eq.trail!=null&&KAZARI[eq.trail];
 if(tz){const n=7;for(let i=0;i<n;i++){const k=1-i/n,ph=calm?0:(T*2.2)%1,yy=.9+(i+ph)*.32;g.save();g.translate(Math.sin(i*1.7+T*3)*.12,yy);g.globalAlpha=k*.9;tz.p(i,k);g.restore()}}
 if(eq&&eq.aura!=null){g.save();g.globalAlpha=.35+.15*Math.sin(T*4);const gr=g.createRadialGradient(0,0,.2,0,0,1.6);gr.addColorStop(0,'#fff6a0');gr.addColorStop(1,'rgba(255,214,0,0)');g.fillStyle=gr;g.fillRect(-1.8,-1.8,3.6,3.6);g.restore();for(let i=0;i<6;i++){const a=T*1.5+i*Math.PI/3;star('#ffe14a',Math.cos(a)*1.4,Math.sin(a)*1.1,.1,0)}}
 pl.d(pl.c);
 const wz=eq&&eq.wing!=null&&KAZARI[eq.wing];if(wz)for(const sd of[-1,1]){g.save();g.translate(pl.w[0]*sd,pl.w[1]);wz.d();g.restore()}
 const hz=eq&&eq.hat!=null&&KAZARI[eq.hat];if(hz){g.save();g.translate(pl.h[0],pl.h[1]);hz.d();g.restore()}
 g.restore()}
/* 小さな絵（一覧用）を画像にする */
const ICON=new Map();
function icon(key,w,h,draw){const k=key+'|'+w+'x'+h;if(ICON.has(k))return ICON.get(k);const c=document.createElement('canvas');c.width=w*2;c.height=h*2;const old=g,oT=T;g=c.getContext('2d');T=0;g.scale(2,2);draw(w,h);g=old;T=oT;const u=c.toDataURL();ICON.set(k,u);return u}
const planeIcon=(pi,eq)=>icon('p'+pi+JSON.stringify(eq||{}),150,130,(w,h)=>plane(w/2,h*.52,h*.36,pi,eq,false));
function itemIcon(i){const z=KAZARI[i];return icon('k'+i,120,90,(w,h)=>{g.save();g.translate(w/2,h/2);
 if(z.s==='beam'){const rb=z.c==='rainbow';let col=rb?g.createLinearGradient(0,-35,0,30):z.c[0];if(rb)['#ff4f6d','#ffb02e','#ffe14a','#2fd06b','#3fb6ff'].forEach((c,j)=>col.addColorStop(j/4,c));P(col,[-10,30],[-4,-35],[4,-35],[10,30]);P(rb?'#fff':z.c[1],[-4,30],[-1.5,-35],[1.5,-35],[4,30]);E(rb?'#ffe14a':z.c[0],0,-35,9,9)}
 else if(z.s==='trail'){g.scale(30,30);for(let j=0;j<4;j++){g.save();g.translate(-1.1+j*.75,Math.sin(j)*.2);z.p(j,1-j/5);g.restore()}}
 else if(z.s==='aura'){g.scale(28,28);const gr=g.createRadialGradient(0,0,.2,0,0,1.4);gr.addColorStop(0,'#fff6a0');gr.addColorStop(1,'rgba(255,214,0,0)');g.fillStyle=gr;g.fillRect(-1.5,-1.5,3,3);star('#ffe14a',0,0,.6);for(let j=0;j<5;j++){const a=j*Math.PI*2/5;star('#ffe14a',Math.cos(a)*1.1,Math.sin(a)*.9,.15,0)}}
 else{g.scale(80,80);g.translate(0,.08);z.d()}g.restore()})}
/* 爆発の粒 */
function burst(x,y,n,big,col=['#ffd83d','#fff','#ff5a36','#ff8fa8']){for(let i=0;i<n;i++){const a=rnd(7),v=(60+rnd(320))*big;parts.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-80,l:.5+rnd(.6),r:3+rnd(8)*big,c:col[i%col.length],a})}}
function drawParts(dt){parts=parts.filter(p=>(p.l-=dt)>0);for(const p of parts){p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=500*dt;g.save();g.translate(p.x,p.y);g.rotate(p.a+T*4);g.globalAlpha=Math.min(1,p.l*3);g.fillStyle=p.c;g.fillRect(-p.r/2,-p.r/2,p.r,p.r*.7);g.restore()}}

/* ---- 世界と妖怪 ---- */
const ST=[
 {n:'夕やけの村',a:'#e8432c',b:'#ffb56b',g:'#8c2f4b',g2:'#7a2443',h:'#5b1a45',sun:'#ffe27a',m:'lantern',y:'ちょうちんおばけ'},
 {n:'大波の海',a:'#0f8fb0',b:'#bfeee3',g:'#0b5f8f',g2:'#0a5280',h:'#0c7396',sun:'#ffffff',m:'umi',y:'うみぼうず'},
 {n:'たぬきの竹林',a:'#8fc93a',b:'#f3f3a4',g:'#3f7d3a',g2:'#367033',h:'#2f6b45',sun:'#fffbd1',m:'tanuki',y:'化けだぬき'},
 {n:'ふぶきの雪山',a:'#7d8fd6',b:'#f7dfee',g:'#ffffff',g2:'#e6e4f5',h:'#a9b2e3',sun:'#ffc2cf',m:'yuki',y:'雪んこ'},
 {n:'おにの城',a:'#3a0f45',b:'#e0325a',g:'#4b1230',g2:'#3c0d28',h:'#240a2e',sun:'#ffd83d',m:'oni',y:'赤おに'}];
const MON={
lantern(){g.fillStyle=INK;g.fillRect(-.35,-1.12,.7,.2);g.fillRect(-.35,.82,.7,.2);E('#ff5a36',0,-.05,.88,.95,.07);
 g.save();E(null,0,-.05,.85,.92);g.clip();E('#ffc44d',0,.1,.55,.7);for(let i=-3;i<4;i++)Q('#b52a24',.03,-.9,i*.25,0,i*.25+.1,.9,i*.25);g.restore();
 eye(-.33,-.3,.22);eye(.33,-.3,.22);P(INK,[-.6,.15],[-.3,.25],[0,.18],[.3,.25],[.6,.15],[.4,.55],[-.4,.55]);const s=Math.sin(T*4)*.08;g.beginPath();g.moveTo(-.2,.4);g.quadraticCurveTo(-.2+s,1.1,.05+s,1.1);g.quadraticCurveTo(.3+s,1.05,.22,.4);g.fillStyle='#ff8fa8';g.fill()},
umi(){g.beginPath();g.moveTo(-1,.95);g.bezierCurveTo(-1,-.6,-.6,-1.1,0,-1.1);g.bezierCurveTo(.6,-1.1,1,-.6,1,.95);g.closePath();g.fillStyle='#23306f';g.fill();g.lineWidth=.07;g.strokeStyle=INK;g.stroke();
 Q('#5670c4',.07,-.62,-.35,-.5,-.78,-.15,-.9);eye(-.34,-.25,.27);eye(.34,-.25,.27);Q('#fff',.07,-.25,.32,0,.18+Math.sin(T*3)*.05,.25,.32);
 for(let i=-3;i<4;i++)E('#fff',i*.36,.95+Math.sin(T*3+i)*.05,.24,.17);for(let i=-3;i<3;i++)E('#8fe0e0',i*.36+.18,1.08,.22,.12)},
tanuki(){for(const s of[-1,1]){E('#7a4a26',s*.62,-.72,.27,.27,.06);E('#34123d',s*.62,-.7,.13)}E('#a86a35',0,0,1,.92,.07);E('#ffe9c4',0,.42,.62,.45);
 for(const s of[-1,1]){g.save();g.translate(s*.4,-.12);g.rotate(s*.5);E('#4a2a22',0,0,.34,.27);g.restore();eye(s*.36,-.12,.17)}E(INK,0,.16,.15,.11);Q(INK,.05,-.22,.4,-.08,.5,0,.32);Q(INK,.05,0,.32,.08,.5,.22,.4);
 g.save();g.translate(0,-.92);g.rotate(Math.sin(T*3)*.15);g.beginPath();g.moveTo(0,.05);g.quadraticCurveTo(-.4,-.25,0,-.65);g.quadraticCurveTo(.4,-.25,0,.05);g.fillStyle='#4fa83d';g.fill();g.lineWidth=.05;g.strokeStyle=INK;g.stroke();Q(INK,.03,0,0,0,-.3,0,-.5);g.restore()},
yuki(){E('#fff',0,.2,.95,.85,.07);g.save();E(null,0,.2,.92,.82);g.clip();E('#cfd6fb',.5,.75,1,.5);g.restore();
 P('#e2b04a',[0,-1.2],[1.1,-.3],[-1.1,-.3]);g.lineWidth=.07;g.lineJoin='round';g.stroke();for(let i=-2;i<3;i++)Q('#a87320',.035,0,-1.12,i*.2,-.7,i*.42,-.34);
 for(let i=-3;i<4;i++)P('#bfe6ff',[i*.27-.1,-.28],[i*.27+.1,-.28],[i*.27,-.02-(i&1)*.08]);
 eye(-.32,.16,.18);eye(.32,.16,.18);E('#ff9db4',-.58,.42,.14,.09);E('#ff9db4',.58,.42,.14,.09);E(INK,0,.48,.13,.1+Math.abs(Math.sin(T*3))*.06)},
oni(){for(const s of[-1,1]){P('#ffe27a',[s*.3,-.7],[s*.75,-1.45],[s*.8,-.5]);g.lineWidth=.06;g.strokeStyle=INK;g.stroke()}
 for(let i=0;i<11;i++){const a=Math.PI+i*Math.PI/10;E(INK,Math.cos(a)*.88,-.2+Math.sin(a)*.72,.24)}
 E('#e4263c',0,0,1,.92,.07);for(const s of[-1,1]){P(INK,[s*.08,-.32],[s*.72,-.68],[s*.78,-.46],[s*.12,-.18])}
 eye(-.38,-.12,.23,.04);eye(.38,-.12,.23,-.04);E('#ff7a72',0,.16,.2,.15,.05);P(INK,[-.62,.32],[.62,.32],[.42,.76],[-.42,.76]);
 for(const s of[-1,1])P('#fff',[s*.48,.34],[s*.24,.34],[s*.38,.02+.06]);for(let i=-1;i<2;i++)P('#fff',[i*.22-.1,.32],[i*.22+.1,.32],[i*.22,.46])}};
const SIDE=[
 ()=>{P('#ffcf6b',[-.7,0],[-.7,-.7],[.7,-.7],[.7,0]);P('#4a1540',[-1,-.65],[0,-1.4],[1,-.65]);g.fillStyle='#4a1540';g.fillRect(-.06,-.7,.12,.7);g.fillRect(-.7,-.4,1.4,.07)},
 ()=>{g.beginPath();g.moveTo(-1.2,0);g.bezierCurveTo(-.8,-1.2,.3,-1.5,.8,-.8);g.bezierCurveTo(.3,-1,0,-.6,.5,0);g.closePath();g.fillStyle='#1b86ad';g.fill();for(let i=0;i<5;i++)E('#fff',.75-i*.24,-.82-Math.sin(i*.8)*.33,.2)},
 ()=>{for(const x of[-.5,0,.45]){g.fillStyle='#2c8a3f';g.fillRect(x-.09,-3.4,.18,3.4);g.fillStyle='#bfe36b';for(let i=1;i<6;i++)g.fillRect(x-.11,-i*.6,.22,.05);P('#1f6d35',[x,-2.6],[x+.8,-2.9],[x+.3,-2.4])}},
 ()=>{g.fillStyle='#5b4a7a';g.fillRect(-.1,-.4,.2,.4);for(let i=0;i<3;i++){P('#4b6fa8',[-.8+i*.18,-.3-i*.5],[.8-i*.18,-.3-i*.5],[0,-1.3-i*.45]);P('#fff',[-.36+i*.08,-.85-i*.48],[.36-i*.08,-.85-i*.48],[0,-1.3-i*.45])}},
 ()=>{g.fillStyle='#1c0722';g.fillRect(-.12,-1.5,.24,1.5);P('#1c0722',[-.4,-1.7],[.4,-1.7],[.2,-1.3],[-.2,-1.3]);const f=Math.sin(T*9)*.08;P('#ff7b2e',[-.35,-1.7],[f,-2.7],[.35,-1.7]);P('#ffd83d',[-.18,-1.7],[f,-2.2],[.18,-1.7])}];
const props=Array.from({length:12},(_,i)=>({z:1+i*.75,s:i%2?1:-1,x:rnd(1.2)}));
function bg(s,dt){const c=ST[s],hz=H*.42,gr=g.createLinearGradient(0,0,0,hz);gr.addColorStop(0,c.a);gr.addColorStop(1,c.b);g.fillStyle=gr;g.fillRect(0,0,W,hz+2);
 const r=Math.min(W,H)*.2;E(c.sun,W*.76,hz*.62,r);
 g.fillStyle=c.h;g.beginPath();g.moveTo(0,hz+2);const pk=s===3||s===0;for(let i=0;i<=16;i++){const x=W*i/16,y=hz-H*(.03+.09*Math.abs(Math.sin(i*1.7+s*2)));pk?g.lineTo(x,y):g.quadraticCurveTo(x-W/32,y,x,hz-H*.03)}g.lineTo(W,hz+2);g.closePath();g.fill();
 if(s===4){g.fillStyle='#170519';const x=W*.5,u=H*.055;for(let i=0;i<3;i++){const w=u*(2.6-i*.7),y=hz-i*u*1.3;g.fillRect(x-w*.7,y-u,w*1.4,u);P('#170519',[x-w*1.15,y-u*.8],[x-w*.5,y-u*1.5],[x+w*.5,y-u*1.5],[x+w*1.15,y-u*.8])}}
 g.fillStyle=c.g;g.fillRect(0,hz,W,H-hz);const mv=calm?0:T*.9;g.fillStyle=c.g2;for(let i=0;i<14;i++){const z1=(i*1-(mv%1))+.55;if(z1<=0)continue;const y=hz+(H-hz)*.5/z1,y2=hz+(H-hz)*.5/(z1+.5);g.fillRect(0,y2,W,y-y2)}
 props.sort((a,b)=>b.z-a.z);for(const p of props){if(!calm)p.z-=dt*.9;if(p.z<.5){p.z+=9;p.x=rnd(1.2)}const y=hz+(H-hz)*.5/p.z,k=H*.13/p.z;g.save();g.translate(W/2+p.s*(W*.36+p.x*W*.12+H*.12)/p.z,y);g.scale(k*(s===1?1:p.s),k);SIDE[s]();g.restore()}
 if(s===3){g.fillStyle='#fff';for(let i=0;i<50;i++){const x=(i*137.5+(calm?0:T*40*(1+i%3)))%W,y=(i*71.3+(calm?0:T*60*(1+i%2)))%H;E('#fff',x,y,1.5+i%3)}}}
