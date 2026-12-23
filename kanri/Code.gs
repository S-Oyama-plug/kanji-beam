/**
 * ゲームのアナリティクス　受け取り口（Google Apps Script）
 *
 * 漢字ビーム・漢字パンチ・あんざんファイターズが、ゲームを始めるたびに「遊ばれた記録」を送ってきます。
 * 新しいスプレッドシートを作り、「拡張機能 → Apps Script」にこのファイルを貼りつけて使います。
 * 貼りつけたら、関数「setup」を一度実行し、ウェブアプリとしてデプロイします（実行するユーザー：自分、アクセスできるユーザー：全員）。
 *
 * 受け取るもの：日時、ゲーム、遊び方、内容（学年・単元・ステージなど）、端末ごとのでたらめな記号
 * 受け取らないもの：名前、出席番号、答え。端末の記号から、だれの端末かはわからない
 *
 * シート
 *   設定 … 管理者ページの合いことば（B1）。変えたいときは B1 を書きかえる
 *   記録 … 届いた記録（1回遊ぶごとに1行）
 */
const VERSION = 1;
const SH_CONF = '設定', SH_REC = '記録';
const R_HEAD = ['記録ID', '日時', 'ゲーム', '遊び方', '内容', '端末', '受信日時'];
const APPS = { 'kanji-beam': '漢字ビーム', 'kanji-punch': '漢字パンチ', 'anzan-fighters': 'あんざんファイターズ' };

function setup() {
  const s = conf_();
  sheet_(SH_REC, R_HEAD);
  Logger.log('準備ができました。「設定」シートのB1が、管理者ページの合いことばです。');
  return s;
}
function conf_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let s = ss.getSheetByName(SH_CONF);
  if (!s) {
    s = ss.insertSheet(SH_CONF, 0);
    s.getRange('A1:A2').setValues([['管理者ページの合いことば'], ['（B1を書きかえると、合いことばが変わります）']]);
    let k = '';
    const c = 'abcdefghjkmnpqrstuvwxyz23456789';
    for (let i = 0; i < 12; i++) k += c.charAt(Math.floor(Math.random() * c.length));
    s.getRange('B1').setValue(k);
    s.setColumnWidth(1, 260);
  }
  return s;
}
function sheet_(name, head) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let s = ss.getSheetByName(name);
  if (!s) { s = ss.insertSheet(name); s.getRange(1, 1, 1, head.length).setValues([head]); s.setFrozenRows(1); }
  return s;
}

function doGet() { return out_({ ok: true, app: 'game-analytics', v: VERSION }); }
function doPost(e) {
  let q;
  try { q = JSON.parse(e.postData.contents); } catch (_) { return out_({ ok: false, err: 'bad' }); }
  try {
    switch (q && q.a) {
      case 'log': return out_(log_(q));
      case 'stats': return out_(stats_(q));
      default: return out_({ ok: false, err: 'bad', v: VERSION });
    }
  } catch (err) { console.error(err); return out_({ ok: false, err: 'server' }); }
}
function out_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function cache_() { return CacheService.getScriptCache(); }
function locked_(f) { const l = LockService.getScriptLock(); l.waitLock(25000); try { return f(); } finally { l.releaseLock(); } }
function int_(v, a, b) { return typeof v === 'number' && Math.floor(v) === v && v >= a && v <= b; }
/** 文字の言葉だけ。シートで数式と読まれないよう、先頭の = + - @ は受けつけない */
function text_(v, n) { return typeof v === 'string' && v.length <= n && !/[<>"'&=\u0000-\u001f]/.test(v) && !/^[+\-@]/.test(v); }

function valid_(r) {
  return r && typeof r === 'object' && /^[0-9a-z]{6,24}$/.test(r.i) && int_(r.t, 1.5e9, 4e9) && APPS[r.app] &&
    text_(r.m, 20) && r.m.length > 0 && text_(r.c, 60) && /^[0-9a-z]{6,24}$/.test(r.dv);
}
function log_(q) {
  const list = (Array.isArray(q.r) ? q.r : []).slice(0, 50), good = list.filter(valid_);
  const n = Number(cache_().get('logs') || 0);
  if (n >= 3000) return { ok: false, err: 'crowd' }; // いたずらで大量に送られないようにする（10分で3000件まで）
  if (good.length) locked_(function () {
    cache_().put('logs', String(n + good.length), 600);
    const sh = sheet_(SH_REC, R_HEAD), last = sh.getLastRow(), now = new Date();
    const have = new Set(last > 1 ? sh.getRange(2, 1, last - 1, 1).getValues().map(function (x) { return String(x[0]); }) : []), rows = [];
    good.forEach(function (r) { if (!have.has(r.i)) { have.add(r.i); rows.push([r.i, new Date(r.t * 1000), APPS[r.app], r.m, r.c, r.dv, now]); } });
    if (rows.length) sh.getRange(last + 1, 1, rows.length, R_HEAD.length).setValues(rows);
  });
  return { ok: true, ids: list.map(function (r) { return r && r.i; }) };
}
/** 管理者ページ用：d日前から今までの記録（d が 0 なら全部）。[日時（秒）, ゲーム, 遊び方, 内容, 端末] */
function stats_(q) {
  if (Number(cache_().get('miss') || 0) >= 10) return { ok: false, err: 'locked' };
  const key = String(conf_().getRange('B1').getValue()).trim();
  if (!key || String(q.k || '').trim() !== key) {
    cache_().put('miss', String(Number(cache_().get('miss') || 0) + 1), 600);
    Utilities.sleep(800);
    return { ok: false, err: 'key' };
  }
  const d = [1, 7, 30, 90, 0].indexOf(q.d) >= 0 ? q.d : 7, from = d ? Date.now() - d * 864e5 : 0;
  const rows = sheet_(SH_REC, R_HEAD).getDataRange().getValues().slice(1)
    .filter(function (x) { return x[1] instanceof Date && x[1].getTime() >= from; })
    .map(function (x) { return [Math.round(x[1].getTime() / 1000), String(x[2]), String(x[3]), String(x[4]), String(x[5])]; });
  return { ok: true, d: d, r: rows.slice(-30000) };
}
