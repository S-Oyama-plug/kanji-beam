/* 遊ばれた記録（アナリティクス）。漢字ビーム・漢字パンチ・あんざんファイターズで同じファイルを使う
 * ゲームを始めるたびに、日時・ゲーム・遊び方・内容（学年や単元など）だけを、config.js の STATS_API へ送る。
 * 名前・出席番号・答えは送らない。端末は、端末ごとのでたらめな記号で見分ける（だれの端末かはわからない）。
 * 届かなかった分は端末にためておき、次に送る。STATS_API が空なら何もしない */
const ALOG=(()=>{const QK='alog-q',api=()=>String(window.STATS_API||'').trim(),rid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,8);
 const get=()=>{try{return JSON.parse(localStorage.getItem(QK)||'[]')}catch{return[]}},put=q=>{try{localStorage.setItem(QK,JSON.stringify(q.slice(-300)))}catch{}};
 let dv='';try{dv=localStorage.getItem('alog-dv')||''}catch{}if(!/^[0-9a-z]{6,24}$/.test(dv)){dv=rid();try{localStorage.setItem('alog-dv',dv)}catch{}}
 const clean=(s,n)=>String(s??'').replace(/[<>"'&=\u0000-\u001f]/g,'').replace(/^[+\-@\s]+/,'').slice(0,n);
 let busy=false;
 async function send(){const u=api();if(!u||busy||navigator.onLine===false)return;const q=get();if(!q.length)return;busy=true;
  try{const r=await(await fetch(u,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify({a:'log',r:q.slice(0,50)}),keepalive:true})).json();
   if(r&&r.ok){const got=new Set(r.ids);put(get().filter(x=>!got.has(x.i)))}}catch{}busy=false}
 /** app：ゲームの名前（kanji-beam など）、m：遊び方、c：内容 */
 function log(app,m,c){if(!api())return;const q=get();q.push({i:rid(),t:Math.round(Date.now()/1000),app,m:clean(m,20)||'?',c:clean(c,60),dv});put(q);send()}
 setTimeout(send,3000);addEventListener('online',send);return{log}})();
