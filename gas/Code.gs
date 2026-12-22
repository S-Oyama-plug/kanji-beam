/**
 * 漢字ビーム　記録の受け取り口（Google Apps Script）
 *
 * このファイルは、記録を保存するスプレッドシートの
 * 「拡張機能 → Apps Script」に貼りつけて使います。
 * 最初に一度だけ、関数「setup」を実行してください。
 *
 * シート
 *   学級 … 学級コードと組の対応。先生が行を足して使う
 *   記録 … 児童から届いた記録（1回遊ぶごとに1行）
 *   設定 … 先生用コード（B1）。先生用の画面を開くときに入れる
 *   算数 … あんざんファイターズの授業モードの記録（最初の記録が届いたときに自動で作られる）
 */

const SH_CLASS = '学級', SH_REC = '記録', SH_CONF = '設定';
const HEAD = ['記録ID', '学級コード', '組', '番号', '日時', '問題', '速さ', '得点', '正答数', '問題数', '最高連続', 'やり直し', '間違えた漢字', '受信日時'];
const LV = { g1: '1年', g2: '2年', g3: '3年', g4: '4年', g5: '5年', g6: '6年', mix: '全学年', jh: '中学', hd: '難読', own: '自作' };
const SP = { 0: '練習', 20: 'ゆっくり', 12: 'ふつう', 7: 'はやい' };

/** 最初に一度だけ実行する。シートを作り、学級コードと先生用コードを1つずつ作る */
function setup() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let c = ss.getSheetByName(SH_CLASS);
  if (!c) {
    c = ss.insertSheet(SH_CLASS);
    c.appendRow(['学級コード', '組', 'メモ']);
    c.appendRow([newCode_(6), 1, '例：1組（組は1〜9の数字）']);
    c.appendRow([newCode_(6), 2, '例：2組']);
    c.setFrozenRows(1);
  }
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
  Logger.log('準備ができました。「学級」と「設定」のシートを確かめてください。');
}

/** 新しい学級コードを1つ作って「学級」シートに足す（組はあとで書きかえる） */
function addClassCode() {
  const c = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SH_CLASS);
  const code = newCode_(6);
  c.appendRow([code, '', '組の数字を書いてください']);
  Logger.log('学級コード ' + code + ' を足しました。');
}

function newCode_(n) {
  const ch = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // 見まちがえやすい I O 0 1 は使わない
  let s = '';
  for (let i = 0; i < n; i++) s += ch[Math.floor(Math.random() * ch.length)];
  return s;
}

/* ---------- 受け取り ---------- */

function doGet() {
  return out_({ ok: true, app: 'kanji-beam' });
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
      case 'asend': return out_(asend_(q));
      case 'alist': return out_(teacher_(q, alist_));
      case 'adel': return out_(teacher_(q, adel_));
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

/** 学級コード → 組。見つからなければ null */
function findClass_(code) {
  code = String(code || '').trim().toUpperCase();
  if (!/^[A-Z0-9]{4,12}$/.test(code)) return null;
  const v = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SH_CLASS).getDataRange().getValues();
  for (let i = 1; i < v.length; i++) {
    if (String(v[i][0]).trim().toUpperCase() === code) {
      const c = Number(v[i][1]);
      return Number.isInteger(c) && c >= 1 && c <= 9 ? { k: code, c: c } : null;
    }
  }
  return null;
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

/* ---------- あんざんファイターズ（授業モード） ---------- */

const SH_ANZAN = '算数';
const A_HEAD = ['記録ID', '授業コード', '番号', '日時', 'CPUレベル', '勝敗', '正解', 'まちがい', '最高連続', 'タイム（秒）', '平均の答える時間（秒）', 'ファイター', '受信日時'];

function anzanSheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let s = ss.getSheetByName(SH_ANZAN);
  if (!s) { s = ss.insertSheet(SH_ANZAN); s.appendRow(A_HEAD); s.setFrozenRows(1); }
  return s;
}

/** 授業コード（6けた）が正しい形かを調べる。作り方はゲーム側と同じ */
function lessonOk_(c) {
  c = String(c || '');
  if (!/^\d{6}$/.test(c)) return false;
  const body = c.slice(0, 5);
  let sum = 0;
  for (let i = 0; i < 5; i++) { let d = Number(body[4 - i]); if (i % 2 === 0) { d *= 2; if (d > 9) d -= 9; } sum += d; }
  if ((10 - sum % 10) % 10 !== Number(c[5])) return false;
  const p = ((Number(body) - 12345) % 100000 + 100000) % 100000 * 17679 % 100000;
  const set = p % 512;
  return Math.floor(p / 512) < 195 && (set & 7) > 0 && (set >> 3) > 0;
}

function avalid_(r) {
  if (!r || typeof r !== 'object') return null;
  if (!/^[0-9a-z]{6,20}$/.test(r.i) || !int_(r.b, 1, 45) || !int_(r.t, 1.5e9, 4e9) || !int_(r.lv, 1, 10) || !int_(r.w, 0, 1) ||
    !int_(r.o, 0, 300) || !int_(r.ng, 0, 300) || !int_(r.m, 0, 300) || !int_(r.tm, 0, 7200) ||
    typeof r.av !== 'number' || !(r.av >= 0 && r.av <= 120) || !int_(r.f, 0, 30)) return null;
  return { i: r.i, b: r.b, t: r.t, lv: r.lv, w: r.w, o: r.o, ng: r.ng, m: r.m, tm: r.tm, av: Math.round(r.av * 10) / 10, f: r.f };
}

function asend_(q) {
  if (tooMany_('c')) return { ok: false, err: 'locked' };
  if (!lessonOk_(q.k)) { miss_('c'); return { ok: false, err: 'code' }; }
  const recs = (Array.isArray(q.r) ? q.r : []).slice(0, 30).map(avalid_).filter(Boolean);
  if (recs.length) {
    const lock = LockService.getScriptLock();
    lock.waitLock(20000);
    try {
      const sh = anzanSheet_(), last = sh.getLastRow();
      const have = new Set(last > 1 ? sh.getRange(2, 1, last - 1, 1).getValues().map(function (x) { return String(x[0]); }) : []);
      const now = new Date(), rows = [];
      recs.forEach(function (r) {
        if (have.has(r.i)) return;
        have.add(r.i);
        rows.push([r.i, "'" + q.k, r.b, new Date(r.t * 1000), r.lv, r.w ? '勝ち' : '負け', r.o, r.ng, r.m, r.tm, r.av, r.f, now]);
      });
      if (rows.length) sh.getRange(last + 1, 1, rows.length, A_HEAD.length).setValues(rows);
    } finally { lock.releaseLock(); }
  }
  return { ok: true, ids: recs.map(function (r) { return r.i; }) };
}

function alist_() {
  const v = anzanSheet_().getDataRange().getValues(), r = [];
  for (let i = 1; i < v.length; i++) {
    const x = v[i];
    if (!x[0]) continue;
    r.push({ i: String(x[0]), k: String(x[1]).replace(/^'/, '').padStart(6, '0'), b: Number(x[2]),
      t: x[3] instanceof Date ? Math.round(x[3].getTime() / 1000) : 0, lv: Number(x[4]), w: x[5] === '勝ち' ? 1 : 0,
      o: Number(x[6]), ng: Number(x[7]), m: Number(x[8]), tm: Number(x[9]), av: Number(x[10]), f: Number(x[11]) });
  }
  return { ok: true, r: r };
}

function adel_(q) {
  const ids = new Set((Array.isArray(q.ids) ? q.ids : []).map(String));
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const sh = anzanSheet_(), v = sh.getDataRange().getValues();
    const keep = v.filter(function (x, i) { return i === 0 || !ids.has(String(x[0])); });
    const n = v.length - keep.length;
    if (n) { sh.getRange(1, 1, v.length, A_HEAD.length).clearContent(); sh.getRange(1, 1, keep.length, A_HEAD.length).setValues(keep); }
    return { ok: true, deleted: n };
  } finally { lock.releaseLock(); }
}
