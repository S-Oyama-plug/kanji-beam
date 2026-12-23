/**
 * 漢字ビーム　受け取り口（Google Apps Script）
 *
 * スプレッドシートの「拡張機能 → Apps Script」に貼りつけて使います。
 * 貼りつけたら、関数「setup」を一度実行し、ウェブアプリとしてデプロイします。
 *
 * すること
 *   ・記録とプレイ時間（児童が学級コードの画面で「まとめて先生に送る」を押したときだけ残す。名前は受け取らない）
 *   ・引っこし（児童が「パスキーを作る」を押したときだけ、ゲームのデータを7日間あずかる）
 *
 * シート
 *   設定 … 先生用コード（B1）、学級コードの期間（B3）、児童の学年（B4。メダルの数と、はじめに出す学年に使う）、単元（B5）
 *   学級コード … 学級コードと、その期限
 *   記録 … 届いた記録（1回遊ぶごとに1行）
 *   プレイ時間 … 届いたプレイ時間（1日ごとの秒数）
 *   漢字別 … メニュー「漢字ビーム → 漢字ごとの集計を更新」で作る
 *   引っこし … パスキーと、あずかっているデータ。手で書きかえないでください
 * 前の版の「設定」「記録」シートは、「（前の版）」を付けた名前に変えて残します。
 */

/** この受け取り口の版。変えたら数を上げて、新しいバージョンでデプロイし直す */
const VERSION = 7;

const SH_CONF = '設定', SH_CODE = '学級コード', SH_REC = '記録';
const C_HEAD = ['学級コード', '作成日時', 'メモ', '期限'];
const R_HEAD = ['記録ID', '学級コード', '番号', '日時', '遊び方', '学年と単元', '結果', '問題', '一回で正解', 'まちがい・パス', 'まちがえた漢字', '漢字ごと（さわらない）', '受信日時'];
const GRADES = { '小1': '1', '小2': '2', '小3': '3', '小4': '4', '小5': '5', '小6': '6', '中学': 'jh', '難読': 'hd' };

function setup() {
  conf_(); sheet_(SH_CODE, C_HEAD); sheet_(SH_REC, R_HEAD).hideColumns(12); sheet_(SH_TIME, T_HEAD);
  Logger.log('準備ができました。「設定」シートのB1が先生用コードです。');
}
/** 前の版のシートがあれば、名前を変えて残す */
function keepOld_(s) {
  const ss = SpreadsheetApp.getActiveSpreadsheet(), n = s.getName() + '（前の版';
  let i = 1;
  while (ss.getSheetByName(n + (i > 1 ? i : '') + '）')) i++;
  s.setName(n + (i > 1 ? i : '') + '）');
}
const ready_ = {};
function sheet_(name, head) {
  if (ready_[name]) return ready_[name];
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let s = ss.getSheetByName(name);
  if (s && s.getLastRow() && s.getRange(1, 1, 1, head.length).getValues()[0].join() !== head.join()) { keepOld_(s); s = null; }
  if (!s) s = ss.insertSheet(name);
  if (!s.getLastRow()) { s.appendRow(head); s.setFrozenRows(1); }
  return ready_[name] = s;
}
/** 設定シート。まだなければ、先生用コードを決めて作る */
function conf_() {
  if (ready_.conf) return ready_.conf;
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let s = ss.getSheetByName(SH_CONF);
  if (s && String(s.getRange('A1').getValue()) !== '先生用コード') { keepOld_(s); s = null; }
  if (!s) {
    const ch = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let key = '';
    for (let i = 0; i < 10; i++) key += ch[Math.floor(Math.random() * ch.length)];
    s = ss.insertSheet(SH_CONF);
    s.getRange('A1:B1').setValues([['先生用コード', key]]);
    s.getRange('A2').setValue('ゲームの先生用画面で入れるコードです。児童には教えないでください。変えるときはB1を書きかえます。');
  }
  if (!String(s.getRange('A4').getValue())) {
    s.getRange('A3:B3').setValues([['学級コードの期間', '1か月']]);
    s.getRange('A4').setValue(A4_);
    s.getRange('A5').setValue('単元の番号（ここまで出す。空なら全部）');
  }
  return ready_.conf = s;
}
/** 先生が決めた学年と単元。児童が学級コードを入れたとき、送ったときに伝える */
function grade_() {
  const s = conf_();
  return { gr: GRADES[String(s.getRange('B4').getValue()).trim()] || '', unit: Math.max(0, parseInt(s.getRange('B5').getValue(), 10) || 0) };
}

function onOpen() { SpreadsheetApp.getUi().createMenu('漢字ビーム').addItem('漢字ごとの集計を更新', 'summary').addToUi(); }
/** 記録シートから、漢字ごとの正解とまちがいを数える */
function summary() {
  const m = {};
  sheet_(SH_REC, R_HEAD).getDataRange().getValues().slice(1).forEach(function (x) {
    const d = words_(x[11]), c = code_(x[1]);
    Object.keys(d).forEach(function (w) {
      const key = c + '\t' + w, a = m[key] = m[key] || { ok: 0, ng: 0, who: {} };
      a.ok += d[w][0]; a.ng += d[w][1];
      if (d[w][1]) a.who[x[2]] = (a.who[x[2]] || 0) + d[w][1];
    });
  });
  const rows = Object.keys(m).map(function (key) {
    const p = key.split('\t'), a = m[key];
    return ["'" + p[0], p[1], a.ok, a.ng, Math.round(a.ng / (a.ok + a.ng) * 100) / 100, Object.keys(a.who).sort(function (x, y) { return a.who[y] - a.who[x]; }).join('、')];
  }).sort(function (x, y) { return x[0] < y[0] ? 1 : x[0] > y[0] ? -1 : y[3] - x[3]; });
  const ss = SpreadsheetApp.getActiveSpreadsheet(), s = ss.getSheetByName('漢字別') || ss.insertSheet('漢字別');
  s.clear();
  s.getRange('F:F').setNumberFormat('@');
  s.getRange(1, 1, 1, 6).setValues([['学級コード', '漢字', '一回で正解', 'まちがい・パス', 'まちがいの割合', 'まちがえた児童（出席番号、多い順）']]);
  if (rows.length) { s.getRange(2, 1, rows.length, 6).setValues(rows); s.getRange(2, 5, rows.length, 1).setNumberFormat('0%'); }
  s.setFrozenRows(1);
}

function doGet() { return out_({ ok: true, app: 'kanji-beam', v: VERSION }); }
function doPost(e) {
  let q;
  try { q = JSON.parse(e.postData.contents); } catch (_) { return out_({ ok: false, err: 'bad' }); }
  try {
    switch (q && q.a) {
      case 'send': return out_(send_(q));
      case 'chk': { const u = codeOk_(q.k); return out_(u ? { ok: true, u: u, conf: grade_() } : badCode_()); }
      case 'pkc': return out_(pkc_(q));
      case 'pkg': return out_(pkg_(q));
      case 'cmk': return out_(teacher_(q, cmk_));
      case 'cgr': return out_(teacher_(q, cgr_));
      case 'list': return out_(teacher_(q, list_));
      default: return out_({ ok: false, err: 'bad', v: VERSION });
    }
  } catch (err) { console.error(err); return out_({ ok: false, err: 'server' }); }
}
function out_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function int_(v, a, b) { return typeof v === 'number' && Math.floor(v) === v && v >= a && v <= b; }
function cache_() { return CacheService.getScriptCache(); }
function locked_(f) {
  const lock = LockService.getScriptLock();
  lock.waitLock(25000);
  try { return f(); } finally { lock.releaseLock(); }
}

/* ---------- 先生用コード・学級コード ---------- */

function tooMany_(kind) { return Number(cache_().get('miss_' + kind) || 0) >= (kind === 't' ? 10 : 300); }
function miss_(kind) { const k = 'miss_' + kind; cache_().put(k, String(Number(cache_().get(k) || 0) + 1), 600); }
function teacher_(q, f) {
  if (tooMany_('t')) return { ok: false, err: 'locked' };
  const key = String(conf_().getRange('B1').getValue()).trim();
  if (!key || String(q.t || '').trim() !== key) { miss_('t'); Utilities.sleep(800); return { ok: false, err: 'key' }; }
  return f(q);
}
function day_(d) { return Utilities.formatDate(d, 'Asia/Tokyo', 'yyyy-MM-dd'); }
/** n日後の終わり（日本時間 23:59:59） */
function endOfDay_(d) { return new Date(day_(d) + 'T23:59:59+09:00'); }

/* いま使えるコードは1つ。期限が来ると、先生が先生用画面を開いたときに新しいコードが自動でできる */
const PERIOD = { w: '1週間', m: '1か月', q: '3か月' };
function period_() {
  const v = String(conf_().getRange('B3').getValue());
  return Object.keys(PERIOD).find(function (p) { return PERIOD[p] === v; }) || 'm';
}
function until_(now, p) {
  const e = endOfDay_(now);
  if (p === 'w') return new Date(e.getTime() + 6 * 864e5);
  const a = day_(now).split('-').map(Number), n = p === 'q' ? 3 : 1;
  // 来月（3か月後）の同じ日の前の日まで。同じ日がない月は、その月の終わりまで
  const y = a[0] + Math.floor((a[1] - 1 + n) / 12), m = (a[1] - 1 + n) % 12, last = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
  const d = new Date(Date.UTC(y, m, a[2] > last ? last : a[2] - 1));
  return new Date(d.toISOString().slice(0, 10) + 'T23:59:59+09:00');
}
function codes_() {
  return sheet_(SH_CODE, C_HEAD).getDataRange().getValues().slice(1).map(function (x, i) {
    const d = x[1] instanceof Date ? x[1] : new Date(0);
    return { row: i + 2, k: String(x[0]).replace(/^'/, '').padStart(5, '0'), d: d, u: x[3] instanceof Date ? x[3] : endOfDay_(d), cur: x[3] instanceof Date };
  });
}
/** 使えるコードなら期限（ミリ秒）、使えなければ0 */
function codeOk_(k) {
  k = String(k || '');
  if (!/^\d{5}$/.test(k) || tooMany_('c')) return 0;
  const hit = Number(cache_().get('U' + k) || 0);
  if (hit) return hit > Date.now() ? hit : 0;
  const c = codes_().find(function (c) { return c.k === k && c.u.getTime() > Date.now(); });
  if (!c) return 0;
  cache_().put('U' + k, String(c.u.getTime()), 600);
  return c.u.getTime();
}
function badCode_() { miss_('c'); return { ok: false, err: 'code' }; }
function newest_(cs) { return cs.filter(function (c) { return c.cur && c.u.getTime() > Date.now(); }).pop(); }
/** いまの学級コード。期限が切れていれば作る。fresh のときは、いまのコードを終わらせて作り直す */
function current_(fresh) {
  if (!fresh) { const c = newest_(codes_()); if (c) return c; }
  return locked_(function () {
    const cs = codes_(), c = newest_(cs), now = new Date(), sh = sheet_(SH_CODE, C_HEAD);
    if (c && !fresh) return c;
    if (sh.getRange('D1').getValue() !== C_HEAD[3]) sh.getRange('D1').setValue(C_HEAD[3]);
    cs.forEach(function (x) { if (x.u.getTime() > now.getTime()) { sh.getRange('D' + x.row).setValue(now); cache_().remove('U' + x.k); } });
    const have = new Set(cs.map(function (x) { return x.k; }));
    let k = '';
    do { k = String(Math.floor(Math.random() * 100000)).padStart(5, '0'); } while (have.has(k));
    const u = until_(now, period_());
    sh.appendRow(["'" + k, now, '', u]);
    return { k: k, d: now, u: u };
  });
}
/** 先生：児童の学年を決める（gr は 1〜6、jh、hd、空なら決めない）。下の学年の問題ではメダルが少なくなる */
const A4_ = '児童の学年（小1〜小6、中学。メダルの数と、はじめに出す学年に使う。空なら決めない）';
function cgr_(q) {
  const name = Object.keys(GRADES).filter(function (n) { return GRADES[n] === q.gr; })[0] || '';
  if (name || q.gr === '') conf_().getRange('A4:B4').setValues([[A4_, name]]);
  return list_({ k: q.k });
}
/** 先生：期間を決めて、新しい学級コードにする */
function cmk_(q) {
  if (PERIOD[q.per]) conf_().getRange('A3:B3').setValues([['学級コードの期間', PERIOD[q.per]]]);
  current_(true);
  return list_({});
}

/* ---------- 記録 ---------- */

const PLAY = { s: 'ステージ', c: 'チャレンジ', p: '練習' }, WIN = ['', 'クリア1', 'クリア2', 'クリアならず'];
function code_(v) { return String(v).replace(/^'/, '').padStart(5, '0'); }
function words_(v) { try { return JSON.parse(v) || {}; } catch (_) { return {}; } }
function validK_(k) {
  const l = k && typeof k === 'object' && !Array.isArray(k) ? Object.keys(k) : null;
  return l && l.length <= 200 && l.every(function (w) { return /^[ぁ-んァ-ヶー一-龠々〆]{1,12}$/.test(w) && Array.isArray(k[w]) && k[w].length === 2 && int_(k[w][0], 0, 500) && int_(k[w][1], 0, 500); });
}
function valid_(r) {
  return r && typeof r === 'object' && /^[0-9a-z]{6,24}$/.test(r.i) && int_(r.b, 1, 45) && int_(r.t, 1.5e9, 4e9) && PLAY[r.m] &&
    typeof r.u === 'string' && /^([1-6]年|中[12学]|難読)[^<>"'&=]{0,60}$/.test(r.u) && int_(r.w, 0, 3) && int_(r.n, 1, 500) && int_(r.o, 0, 500) && int_(r.x, 0, 500) && validK_(r.k);
}
function ng_(k) { return Object.keys(k).filter(function (w) { return k[w][1]; }).sort(function (a, b) { return k[b][1] - k[a][1]; }); }
function send_(q) {
  if (!codeOk_(q.k)) return badCode_();
  const recs = (Array.isArray(q.r) ? q.r : []).slice(0, 200), good = recs.filter(valid_);
  const times = (Array.isArray(q.p) ? q.p : []).slice(0, 200), okT = times.filter(validT_), now = new Date();
  if (good.length || okT.length) locked_(function () {
    if (good.length) add_(sheet_(SH_REC, R_HEAD), R_HEAD.length, good, function (r) {
      return [r.i, "'" + q.k, r.b, new Date(r.t * 1000), PLAY[r.m], r.u, WIN[r.w], r.n, r.o, r.x, ng_(r.k).join('、'), JSON.stringify(r.k), now];
    });
    if (okT.length) add_(sheet_(SH_TIME, T_HEAD), T_HEAD.length, okT, function (p) { return [p.i, "'" + q.k, p.b, "'" + p.d, p.s, now]; });
  });
  return { ok: true, ids: recs.map(function (r) { return r && r.i; }), n: good.length, pids: times.map(function (p) { return p && p.i; }), conf: grade_() };
}
/** 先生：いまの学級コードと、選んだコードの期間に届いた記録（児童ごとの合計） */
function list_(q) {
  const c = current_(false), sec = function (d) { return Math.round(d.getTime() / 1000); }, m = {};
  const cs = codes_().slice(-40).reverse().map(function (x) { return { k: x.k, t: sec(x.d), u: sec(x.u) }; });
  const k = /^\d{5}$/.test(q.k) ? q.k : c.k;
  sheet_(SH_REC, R_HEAD).getDataRange().getValues().slice(1).forEach(function (x) {
    if (code_(x[1]) !== k) return;
    const b = Number(x[2]), a = m[b] = m[b] || { b: b, c: 0, n: 0, o: 0, x: 0, cl: 0, at: 0, u: [], w: {} }, d = words_(x[11]);
    a.c++; a.n += Number(x[7]); a.o += Number(x[8]); a.x += Number(x[9]);
    if (x[6] === WIN[1] || x[6] === WIN[2]) a.cl++;
    if (x[12] instanceof Date) a.at = Math.max(a.at, sec(x[12]));
    if (a.u.indexOf(x[5]) < 0) a.u.push(x[5]);
    Object.keys(d).forEach(function (w) { const y = a.w[w] = a.w[w] || [0, 0]; y[0] += d[w][0]; y[1] += d[w][1]; });
  });
  const r = Object.keys(m).map(function (b) { const a = m[b]; a.w = ng_(a.w).slice(0, 10); return a; });
  return { ok: true, cur: { k: c.k, u: sec(c.u), per: period_() }, cs: cs, k: k, r: r, p: times_(k), cg: grade_().gr };
}

/* プレイ時間。端末は、まだ送っていない分を「日付ごとの秒数」で送る。IDで見分けるので、2回届いても増えない */
const SH_TIME = 'プレイ時間', T_HEAD = ['時間ID', '学級コード', '番号', '日付', 'プレイ時間（秒）', '受信日時'];
function validT_(p) {
  return p && typeof p === 'object' && /^[0-9a-z]{6,24}$/.test(p.i) && int_(p.b, 1, 45) && /^20\d\d-\d{1,2}-\d{1,2}$/.test(p.d) && int_(p.s, 1, 86400);
}
/** 新しいIDの行だけを足す（ロックの中で呼ぶ） */
function add_(sh, width, list, row) {
  const last = sh.getLastRow(), have = new Set(last > 1 ? sh.getRange(2, 1, last - 1, 1).getValues().map(function (x) { return String(x[0]); }) : []), rows = [];
  list.forEach(function (r) { if (!have.has(r.i)) { have.add(r.i); rows.push(row(r)); } });
  if (rows.length) sh.getRange(last + 1, 1, rows.length, width).setValues(rows);
}
function times_(k) {
  return sheet_(SH_TIME, T_HEAD).getDataRange().getValues().slice(1).filter(function (x) { return String(x[1]).replace(/^'/, '').padStart(5, '0') === k; })
    .map(function (x) { return { b: Number(x[2]), d: x[3] instanceof Date ? day_(x[3]) : String(x[3]).replace(/^'/, ''), s: Number(x[4]), at: x[5] instanceof Date ? Math.round(x[5].getTime() / 1000) : 0 }; });
}

/* ---------- 引っこし（ほかの端末で続きから遊ぶ） ----------
 * 児童が「パスキーを作る」をおしたときだけ、その時点のデータを「引っこし」シートに置く。7日たった分は、次にだれかが作るときに消える。
 * データにはゲームの進み具合と、まだ送っていない記録だけが入る。名前は入らない */
const SH_MOVE = '引っこし', M_HEAD = ['パスキー', '作成日時', '期限', 'データ（さわらない）'];
const MOVE_DAYS = 7, CUT = 45000, CUTS = 8;
function pkc_(q) {
  const d = typeof q.d === 'string' ? q.d : '';
  if (d.charAt(0) !== '{') return { ok: false, err: 'bad' };
  if (d.length > CUT * CUTS) return { ok: false, err: 'big' };
  const made = Number(cache_().get('moves') || 0);
  if (made >= 300) return { ok: false, err: 'crowd' }; // いたずらで作り続けられないようにする
  return locked_(function () {
    cache_().put('moves', String(made + 1), 600);
    const sh = sheet_(SH_MOVE, M_HEAD), now = new Date(), last = sh.getLastRow();
    const v = last > 1 ? sh.getRange(2, 1, last - 1, 3).getValues() : [];
    let old = 0;
    while (old < v.length && !(v[old][2] instanceof Date && v[old][2] > now)) old++;
    if (old) { if (sh.getMaxRows() - 1 <= old) sh.insertRowsAfter(sh.getMaxRows(), 1); sh.deleteRows(2, old); }
    const have = new Set(v.map(function (x) { return String(x[0]); }));
    let k = '';
    do { k = ''; for (let i = 0; i < 10; i++) k += Math.floor(Math.random() * 10); } while (have.has('K' + k));
    const u = new Date(now.getTime() + MOVE_DAYS * 864e5), row = ['K' + k, now, u];
    for (let i = 0; i < d.length; i += CUT) row.push('~' + d.slice(i, i + CUT)); // 先頭の ~ は、数式と読まれないようにするため
    sh.appendRow(row);
    return { ok: true, k: k, u: u.getTime() };
  });
}
function pkg_(q) {
  if (tooMany_('p')) return { ok: false, err: 'locked' };
  const sh = sheet_(SH_MOVE, M_HEAD), last = sh.getLastRow(), k = String(q.k || '');
  if (/^\d{10}$/.test(k) && last > 1) {
    const i = sh.getRange(2, 1, last - 1, 3).getValues().findIndex(function (x) { return x[0] === 'K' + k && x[2] instanceof Date && x[2] > new Date(); });
    if (i >= 0) return { ok: true, d: sh.getRange(i + 2, 4, 1, CUTS).getValues()[0].map(function (s) { return String(s).slice(1); }).join('') };
  }
  miss_('p');
  return { ok: false, err: 'pass' };
}
