/**
 * 漢字ビーム　記録の受け取り口（Google Apps Script）
 *
 * このファイルは、記録を保存するスプレッドシートの
 * 「拡張機能 → Apps Script」に貼りつけて使います。
 * 最初に一度だけ、関数「setup」を実行してください。
 *
 * シート
 *   今日のコード … 先生が先生用の画面で出した参加コード（6けたの数字）。その日だけ使える
 *   記録 … 児童から届いた記録（1回遊ぶごとに1行）
 *   設定 … 先生用コード（B1）。先生用の画面を開くときに入れる
 *   学級 … 前の版で使っていた固定の学級コード。いまは使わない（残っていてもかまわない）
 *
 * Code.gs を書きかえたら「デプロイ」→「デプロイを管理」で、今のデプロイを新しいバージョンに更新する。
 */

const SH_CLASS = '学級', SH_REC = '記録', SH_CONF = '設定', SH_DAY = '今日のコード';
const VERSION = 4; // 4：参加コードを1日ごとに先生が出す方式
const HEAD = ['記録ID', '学級コード', '組', '番号', '日時', '問題', '速さ', '得点', '正答数', '問題数', '最高連続', 'やり直し', '間違えた漢字', '受信日時'];
const LV = { g1: '1年', g2: '2年', g3: '3年', g4: '4年', g5: '5年', g6: '6年', mix: '全学年', jh: '中学', hd: '難読', own: '自作' };
const SP = { 0: '練習', 20: 'ゆっくり', 12: 'ふつう', 7: 'はやい' };

/** 最初に一度だけ実行する。シートと先生用コードを作る */
function setup() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  daySheet_();
  let r = ss.getSheetByName(SH_REC);
  if (!r) {
    r = ss.insertSheet(SH_REC);
    r.appendRow(HEAD);
    r.setFrozenRows(1);
  }
  let s = ss.getSheetByName(SH_CONF);
  if (!s) {
    s = ss.insertSheet(SH_CONF);
    s.getRange('A1:B1').setValues([['先生用コード', newCode_(10)]]);
    s.getRange('A2').setValue('先生用の画面を開くときに入れるコードです。児童には教えないでください。変えるときはB1を書きかえます。');
  }
  Logger.log('準備ができました。「今日のコード」「記録」「設定」のシートを確かめてください。');
}

function newCode_(n) {
  const ch = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // 見まちがえやすい I O 0 1 は使わない
  let s = '';
  for (let i = 0; i < n; i++) s += ch[Math.floor(Math.random() * ch.length)];
  return s;
}

/* ---------- 受け取り ---------- */

function doGet() {
  return out_({ ok: true, app: 'kanji-beam', v: VERSION });
}

function doPost(e) {
  let q;
  try { q = JSON.parse(e.postData.contents); } catch (_) { return out_({ ok: false, err: 'bad' }); }
  try {
    switch (q && q.a) {
      case 'check': return out_(check_(q));
      case 'send': return out_(send_(q));
      case 'list': return out_(teacher_(q, list_));
      case 'add': return out_(teacher_(q, add_));
      case 'del': return out_(teacher_(q, del_));
      case 'codes': return out_(teacher_(q, codes_));
      case 'issue': return out_(teacher_(q, issue_));
      default: return out_({ ok: false, err: 'bad' });
    }
  } catch (err) {
    console.error(err);
    return out_({ ok: false, err: 'server' });
  }
}

function out_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

/* ---------- 今日の参加コード ---------- */

/** 日本時間の今日の日付（例 2026-12-23） */
function today_() { return Utilities.formatDate(new Date(), 'Asia/Tokyo', 'yyyy-MM-dd'); }

function daySheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let d = ss.getSheetByName(SH_DAY);
  if (!d) {
    d = ss.insertSheet(SH_DAY);
    d.appendRow(['日付', '組', '参加コード', '出した時刻']);
    d.setFrozenRows(1);
  }
  return d;
}

/** 今日出したコードの一覧 {組: コード} */
function todayCodes_() {
  const v = daySheet_().getDataRange().getDisplayValues(), t = today_(), m = {};
  for (let i = 1; i < v.length; i++) if (v[i][0] === t && /^\d{6}$/.test(v[i][2])) m[Number(v[i][1])] = v[i][2];
  return m;
}

/** 参加コード → 組。今日出したコードでなければ null */
function findClass_(code) {
  code = String(code || '').trim();
  if (!/^\d{6}$/.test(code)) return null;
  const m = todayCodes_();
  for (const c in m) if (m[c] === code) return { k: code, c: Number(c) };
  return null;
}

function codes_() { return { ok: true, day: today_(), codes: todayCodes_() }; }

/** 組の今日のコードを出す。もう出していればそれを返す。renew のときは作り直す */
function issue_(q) {
  const c = Number(q.c);
  if (!int_(c, 1, 9)) return { ok: false, err: 'bad' };
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const sh = daySheet_(), t = today_(), v = sh.getDataRange().getDisplayValues();
    let row = 0;
    const used = new Set();
    for (let i = 1; i < v.length; i++) {
      if (v[i][0] !== t) continue;
      if (Number(v[i][1]) === c) row = i + 1; else used.add(v[i][2]);
    }
    if (row && !q.renew) return { ok: true, day: t, c: c, code: v[row - 1][2] };
    let code;
    do { code = String(Math.floor(Math.random() * 1e6)).padStart(6, '0'); } while (used.has(code) || (row && code === v[row - 1][2]));
    const vals = [[t, c, code, new Date()]];
    // 日付とコードは文字のまま保存する（日付に変わったり、0で始まるコードの0が消えたりしないように）
    const rg = sh.getRange(row || sh.getLastRow() + 1, 1, 1, 4);
    rg.setNumberFormats([['@', '0', '@', 'yyyy/MM/dd HH:mm']]).setValues(vals);
    return { ok: true, day: t, c: c, code: code };
  } finally { lock.releaseLock(); }
}

function check_(q) {
  if (tooMany_('c')) return { ok: false, err: 'locked' };
  const cl = findClass_(q.k);
  if (!cl) { miss_('c'); return { ok: false, err: 'class' }; }
  return { ok: true, c: cl.c };
}

/** 児童の端末から届いた記録を保存する */
function send_(q) {
  if (tooMany_('c')) return { ok: false, err: 'locked' };
  const cl = findClass_(q.k);
  if (!cl) { miss_('c'); return { ok: false, err: 'class' }; }
  const recs = (Array.isArray(q.r) ? q.r : []).slice(0, 30).map(valid_).filter(Boolean);
  recs.forEach(function (r) { r.c = cl.c; }); // 組は学級コードから決める
  const n = write_(recs, cl.k);
  return { ok: true, saved: n, ids: recs.map(function (r) { return r.i; }) };
}

/* ---------- 先生用 ---------- */

function teacher_(q, f) {
  if (tooMany_('t')) return { ok: false, err: 'locked' };
  const key = String(SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SH_CONF).getRange('B1').getValue()).trim();
  if (!key || String(q.t || '').trim() !== key) { miss_('t'); Utilities.sleep(800); return { ok: false, err: 'key' }; }
  return f(q);
}

function list_() {
  const v = recSheet_().getDataRange().getValues();
  const r = [];
  for (let i = 1; i < v.length; i++) {
    const x = v[i];
    if (!x[0]) continue;
    const t = x[4] instanceof Date ? Math.round(x[4].getTime() / 1000) : 0;
    r.push({
      i: String(x[0]), c: Number(x[2]), b: Number(x[3]), t: t,
      l: keyOf_(LV, x[5]), s: Number(keyOf_(SP, x[6])),
      p: Number(x[7]), o: Number(x[8]), n: Number(x[9]), m: Number(x[10]),
      r: x[11] ? 1 : 0,
      x: String(x[12] || '').split('、').map(unesc_).filter(String),
    });
  }
  return { ok: true, r: r };
}

/** 先生用の画面に貼りつけた記録コードの分を保存する */
function add_(q) {
  const recs = (Array.isArray(q.r) ? q.r : []).slice(0, 2000).map(valid_).filter(Boolean);
  return { ok: true, saved: write_(recs, '') };
}

function del_(q) {
  const ids = new Set((Array.isArray(q.ids) ? q.ids : []).map(String));
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const sh = recSheet_();
    const v = sh.getDataRange().getValues();
    const keep = v.filter(function (x, i) { return i === 0 || !ids.has(String(x[0])); });
    const n = v.length - keep.length;
    if (n) {
      sh.getRange(1, 1, v.length, HEAD.length).clearContent();
      sh.getRange(1, 1, keep.length, HEAD.length).setValues(keep);
    }
    return { ok: true, deleted: n };
  } finally { lock.releaseLock(); }
}

/* ---------- 共通 ---------- */

function recSheet_() { return SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SH_REC); }

/** 記録を行にして足す。同じ記録IDはもう一度書かない */
function write_(recs, code) {
  if (!recs.length) return 0;
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const sh = recSheet_();
    const last = sh.getLastRow();
    const have = new Set(last > 1 ? sh.getRange(2, 1, last - 1, 1).getValues().map(function (x) { return String(x[0]); }) : []);
    const now = new Date();
    const rows = [];
    recs.forEach(function (r) {
      if (have.has(r.i)) return;
      have.add(r.i);
      rows.push([r.i, code, r.c, r.b, new Date(r.t * 1000), LV[r.l], SP[r.s], r.p, r.o, r.n, r.m, r.r ? 'はい' : '',
        r.x.map(esc_).join('、'), now]);
    });
    if (rows.length) sh.getRange(last + 1, 1, rows.length, HEAD.length).setValues(rows);
    return rows.length;
  } finally { lock.releaseLock(); }
}

function int_(v, a, b) { return typeof v === 'number' && Math.floor(v) === v && v >= a && v <= b; }

function valid_(r) {
  if (!r || typeof r !== 'object') return null;
  if (!/^[0-9a-z]{6,20}$/.test(r.i) || !int_(r.c, 1, 9) || !int_(r.b, 1, 45) || !int_(r.t, 1.5e9, 4e9) ||
    !(r.l in LV) || !(r.s in SP) || !int_(r.p, 0, 1e6) || !int_(r.o, 0, 100) || !int_(r.n, 0, 100) || !int_(r.m, 0, 100) ||
    !Array.isArray(r.x)) return null;
  const x = r.x.filter(function (w) { return typeof w === 'string' && w.length >= 1 && w.length <= 10 && w.indexOf('、') < 0; }).slice(0, 30);
  return { i: r.i, c: r.c, b: r.b, t: r.t, l: r.l, s: r.s, p: r.p, o: r.o, n: r.n, m: r.m, x: x, r: r.r ? 1 : 0 };
}

/** = + - @ で始まる文字が数式として動かないようにする */
function esc_(w) { return /^[=+\-@]/.test(w) ? "'" + w : w; }
function unesc_(w) { return w.charAt(0) === "'" ? w.slice(1) : w; }
function keyOf_(o, v) { for (const k in o) if (o[k] === v) return k; return ''; }

/** まちがったコードが続いたら10分止める */
function tooMany_(kind) {
  return Number(CacheService.getScriptCache().get('miss_' + kind) || 0) >= (kind === 't' ? 10 : 300);
}
function miss_(kind) {
  const c = CacheService.getScriptCache(), k = 'miss_' + kind;
  c.put(k, String(Number(c.get(k) || 0) + 1), 600);
}
