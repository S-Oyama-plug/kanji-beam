// 動物の絵。1匹 = {n:名前, c:体の色, m:口まわり・おなかの色, e:耳の形, ec:耳の内側の色, f:口の形, x:もよう, b:パンチの火花の色}
const DOUBUTSU=[
{n:'いぬ',c:'#d98b3f',m:'#fff3df',e:'flop',ec:'#8a4f1c',b:'#ffffff'},
{n:'ねこ',c:'#8d8f98',m:'#ffffff',e:'point',ec:'#f3a6a6',x:'whisk',b:'#ff9ec4'},
{n:'うさぎ',c:'#ffffff',m:'#ffe9ee',e:'long',ec:'#f6a5b5',b:'#ffd1dc'},
{n:'ひよこ',c:'#ffe45c',m:'#fff6c2',e:'tuft',f:'beak',b:'#fff27a'},
{n:'ぶた',c:'#f7a8b0',m:'#fbc9ce',e:'fold',ec:'#e77f8b',f:'snout',b:'#ff8fa3'},
{n:'かえる',c:'#5fb63c',m:'#dff3c4',e:'frog',f:'wide',b:'#a6e34d'},
{n:'ペンギン',c:'#2c3e66',m:'#ffffff',e:'none',f:'beak',x:'pface',b:'#8fd8ff'},
{n:'くま',c:'#8a5a34',m:'#e8c79a',e:'round',ec:'#5e3a1d',b:'#ffb347'},
{n:'きつね',c:'#ec7a22',m:'#ffffff',e:'point',ec:'#3a2418',b:'#ff7b3a'},
{n:'ねずみ',c:'#a9adb8',m:'#ffffff',e:'big',ec:'#f4b6bd',x:'whisk',b:'#d9d9e6'},
{n:'パンダ',c:'#ffffff',m:'#ffffff',e:'round',ec:'#1b1714',ed:1,x:'panda',b:'#9be08a'},
{n:'ひつじ',c:'#fff8ea',m:'#f1d3b0',e:'fold',ec:'#e0b48a',x:'wool',b:'#fff0c9'},
{n:'さる',c:'#8c5733',m:'#f3cfa4',e:'side',ec:'#f3cfa4',x:'mask',b:'#ffcf5c'},
{n:'たぬき',c:'#8b7560',m:'#f0e2cc',e:'round',ec:'#3e3126',x:'tanuki',b:'#d8b27a'},
{n:'うし',c:'#ffffff',m:'#f6bfb8',e:'fold',ec:'#f2a9a0',f:'snout',x:'cow',b:'#ffe1dd'},
{n:'コアラ',c:'#9aa3ad',m:'#dfe4e8',e:'big',ec:'#eef0f2',x:'knose',b:'#bfe3c0'},
{n:'ふくろう',c:'#9a6b3f',m:'#f2dcb3',e:'tuftp',f:'beak',x:'owl',b:'#e9c46a'},
{n:'ハムスター',c:'#f0b35a',m:'#ffffff',e:'round',ec:'#f6c1b8',x:'cheek',b:'#ffdf9e'},
{n:'しろくま',c:'#f5fbff',m:'#ffffff',e:'round',ec:'#b9d3e4',b:'#b8ecff'},
{n:'レッサーパンダ',c:'#b8481f',m:'#ffffff',e:'point',ec:'#ffffff',x:'red',b:'#ff9a52'},
{n:'ぞう',c:'#8fa9c4',m:'#b9cde0',e:'ele',ec:'#c9a6b6',f:'trunk',b:'#9cc9ff'},
{n:'きりん',c:'#f6c544',m:'#fff0c4',e:'horn',ec:'#8a5a22',x:'spots',b:'#ffd84d'},
{n:'とら',c:'#f59a1f',m:'#ffffff',e:'round',ec:'#1b1714',x:'tiger',b:'#ff6b2c'},
{n:'ライオン',c:'#f3b340',m:'#fff1d2',e:'round',ec:'#b5651d',x:'mane',b:'#ff3b1f'}];
function doubutsuE(i,eq=null){const fr=DOUBUTSU[i].e==='frog',kz=k=>{const o=kzOf(eq,k);return o&&o.d?`<g${fr&&k==='face'?' transform="translate(-1 -30)"':fr&&k==='head'?' transform="translate(0 -8)"':''}>${o.d}</g>`:''},GC=kzOf(eq,'hand')?.g||(kzOf(eq,'head')?.sp?'#ffc21a':'#e2341d'),aura=kzOf(eq,'head')?.a||'',d=DOUBUTSU[i],K='#1b1714',S=`stroke="${K}" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"`,ec=d.ec||d.c,
 el=(x,y,a,b,f,s=S)=>`<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${f}" ${s}/>`,p=(q,f,s=S)=>`<path d="${q}" fill="${f}" ${s}/>`,two=(x,f)=>f(60-x,-1)+f(60+x,1);
 const ear={none:'',flop:two(33,(x,s)=>p(`M${x-s*8} 20q${s*20} -4 ${s*20} 20t${s*-8} 22q${s*-14} -8 ${s*-12} -42z`,ec)),
  point:two(24,(x,s)=>p(`M${x-s*14} 20L${x+s*6} -4 ${x+s*12} 30z`,d.c)+p(`M${x-s*5} 18L${x+s*4} 5 ${x+s*7} 24z`,ec,'')),
  long:two(15,(x,s)=>`<g transform="rotate(${s*9} ${x} 20)">${el(x,-6,9,27,d.c)}${el(x,-5,4,18,ec,'')}</g>`),
  round:two(27,x=>el(x,13,12,12,d.ed?ec:d.c)+(d.ed?'':el(x,14,6,6,ec,''))),big:two(35,x=>el(x,15,18,18,d.c)+el(x,16,11,11,ec,'')),
  fold:two(30,(x,s)=>p(`M${x-s*10} 14Q${x+s*10} -2 ${x+s*18} 20Q${x+s*4} 32 ${x-s*4} 24z`,ec)),side:two(37,x=>el(x,40,11,12,d.c)+el(x,40,6,7,ec,'')),
  tuft:p('M56 10q-8 -16 2 -16q2 6 2 8q4 -12 10 -8q0 10 -6 16z',d.c),tuftp:two(22,(x,s)=>p(`M${x-s*12} 16L${x+s*10} -4 ${x+s*10} 28z`,d.c)),
  frog:two(18,x=>el(x,11,13,13,d.c)),ele:two(44,(x,s)=>el(x,40,22,27,d.c)+el(x,41,13,18,ec,'')),
  horn:two(13,x=>p(`M${x} 14V-6`,'none',`stroke="${ec}" stroke-width="7"`)+el(x,-9,6,6,ec))+two(34,(x,s)=>p(`M${x-s*6} 22L${x+s*16} 14 ${x+s*4} 34z`,d.c))}[d.e];
 const back=d.x==='mane'?`<g fill="#a8511a" ${S}>${Array.from({length:14},(_,j)=>`<circle cx="${60+41*Math.cos(j*Math.PI/7)}" cy="${41+38*Math.sin(j*Math.PI/7)}" r="13"/>`).join('')}</g>`:d.x==='wool'?`<g fill="#fff" ${S}>${Array.from({length:12},(_,j)=>`<circle cx="${60+34*Math.cos(j*Math.PI/6)}" cy="${36+31*Math.sin(j*Math.PI/6)}" r="13"/>`).join('')}</g>`:'';
 const mark={panda:el(46,42,10,12,K,'')+el(78,42,10,12,K,''),pface:p('M62 22q-26 -8 -26 22q0 26 26 28q28 -2 28 -28q0 -30 -28 -22z','#fff',''),mask:p('M62 24q-28 -8 -27 18q2 28 27 30q27 -2 28 -30q0 -26 -28 -18z',d.m,''),
  tanuki:p('M32 46q4 -16 24 -10q-2 18 -18 18zM92 46q-4 -16 -24 -10q2 18 18 18z','#3e3126',''),cow:p('M26 30q8 -22 26 -21q2 20 -12 26q-10 2 -14 -5zM86 58q12 -4 10 8q-8 6 -14 6z',K,''),
  owl:el(46,42,15,15,'#fff')+el(77,42,15,15,'#fff'),cheek:el(38,58,14,12,'#fff','')+el(86,58,14,12,'#fff','')+el(36,57,5,4,'#f59a9a','')+el(90,57,5,4,'#f59a9a',''),
  red:p('M36 36q8 -10 16 -2M72 34q8 -8 16 2','none','stroke="#fff" stroke-width="6" stroke-linecap="round"')+el(36,58,9,8,'#fff','')+el(88,58,9,8,'#fff',''),
  spots:el(42,20,6,5,'#b5762a','')+el(78,18,7,5,'#b5762a','')+el(30,46,4,6,'#b5762a','')+el(60,14,4,4,'#b5762a',''),
  tiger:p('M60 9v13M50 10l2 10M70 10l-2 10M24 40l12 3M24 52l12 0M96 40l-10 3M96 52l-10 0','none',`stroke="${K}" stroke-width="4" stroke-linecap="round"`),
  whisk:p('M34 54l-16 -4M34 60l-16 3M90 54l16 -4M90 60l16 3','none',`stroke="${K}" stroke-width="1.8"`)}[d.x]||'';
 const ey=d.e==='frog'?12:42,ex=d.e==='frog'?[43,79]:[47,77],eye=ex.map(x=>(d.x==='panda'||d.x==='tanuki'?el(x,ey,6.5,7,'#fff',''):'')+(d.e==='frog'?el(x,ey,8,8,'#fff',''):'')+el(x,ey,4.4,5.4,K,'')+el(x+1.5,ey-2,1.6,1.8,'#fff','')).join('');
 const face={beak:p('M52 52L74 52 63 66z','#f28c1d'),snout:el(63,58,15,11,d.m)+el(58,58,2.4,3.6,K,'')+el(68,58,2.4,3.6,K,''),wide:p('M36 50q26 24 52 0','none'),
  trunk:p('M54 50q-2 30 14 34q14 2 14 -10q-10 4 -12 -8l0 -16z',d.c)}[d.f]||((d.x==='mask'?'':el(63,58,16,12,d.m,''))+(d.x==='knose'?el(63,53,7,10,K,''):p('M57 51h12l-6 7z',K,''))+p('M63 58v4q-6 6 -10 1M63 62q6 6 10 1','none'));
 const glove=(x,y)=>`<g transform="translate(${x} ${y})"><rect x="-13" y="6" width="9" height="13" rx="3" fill="#fff" ${S} transform="rotate(40 -8 12)"/><path d="M-9 -10Q8 -18 16 -4Q18 14 2 15Q-14 14 -12 0z" fill="${GC}" ${S}/><path d="M-9 2q8 6 13 -2" fill="none" ${S}/></g>`;
 return `<svg viewBox="0 -36 128 160" role="img" aria-label="${d.n}">${aura}${kz('back')}${p('M38 118q-2 6 8 6h8l-2 -10zM88 118q2 6 -8 6h-8l2 -10z',d.c)}${el(60,96,27,25,d.c)}${el(63,99,17,18,d.m,'')}${kz('neck')}${glove(30,96)}${back}${ear}${el(60,42,37,34,d.c)}${mark}${face}${eye}${kz('face')}${kz('head')}<g class="fist">${glove(98,92)}</g></svg>`}
