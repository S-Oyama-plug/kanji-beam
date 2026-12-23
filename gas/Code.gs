/**
 * 漢字ビーム　記録の受け取り口（Google Apps Script）
 * 漢字パンチと同じしくみです。
 *
 * スプレッドシートの「拡張機能 → Apps Script」に貼りつけて使います。
 * 貼りつけたら、関数「setup」を一度だけ実行してください。
 *
 * シート
 *   設定   … 学級コードと、その学級で出す学年・単元
 *   記録   … 児童1人につき1行。出席番号だけで区別し、名前は受け取らない
 *   漢字別 … メニュー「漢字ビーム → 漢字ごとの集計を更新」で作る
 * 前の版の「記録」「設定」シートがあれば、setup のときに「（前の版）」を付けた名前に変えて残します。
 */
const VERSION = 5;
const HEAD = ['学級コード', '出席番号', 'あいことば', '最後に遊んだ日時', '遊んだ回数', '正解した数', 'クリア1', 'クリア2', 'たおした妖怪', 'チャレンジ最高', '今のメダル', '集めたメダル', '飛行機', '飾り', '苦手な言葉', 'データ（さわらない）'];
const GRADES = { '小1': '1', '小2': '2', '小3': '3', '小4': '4', '小5': '5', '小6': '6', '中学': 'jh', '難読': 'hd' };

function setup() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  // 前の版のシート（1回ごとの記録・先生用コード）は、名前を変えて残す
  const old = (name, first) => { const o = ss.getSheetByName(name); if (o && String(o.getRange('A1').getValue()) === first) o.setName(name + '（前の版）'); };
  old('記録', '記録ID'); old('設定', '先生用コード');
  let s = ss.getSheetByName('設定');
  if (!s) {
    s = ss.insertSheet('設定', 0);
    s.getRange('A1:D1').setValues([['学級コード', '学年（小1〜小6、中学、難読。空なら児童が選ぶ）', '単元の番号（ここまで出す。空なら全部）', 'メモ']]);
    s.getRange('A:C').setNumberFormat('@');
    s.getRange('A2:D2').setValues([[newCode_(6), '', '', '学級ごとに1行ずつ足せます。コードは自由に決められます']]);
  }
  let r = ss.getSheetByName('記録');
  if (!r) {
    r = ss.insertSheet('記録', 1);
    r.getRange(1, 1, 1, HEAD.length).setValues([HEAD]);
    r.getRange('A:C').setNumberFormat('@');
    r.setFrozenRows(1);
    r.hideColumns(HEAD.length);
  }
  const blank = ss.getSheetByName('シート1') || ss.getSheetByName('Sheet1');
  if (blank && blank.getLastRow() === 0 && ss.getSheets().length > 1) ss.deleteSheet(blank);
  Logger.log('準備ができました。「設定」シートのA2が学級コードです。');
}

function onOpen() {
  SpreadsheetApp.getUi().createMenu('漢字ビーム')
    .addItem('漢字ごとの集計を更新', 'summary')
    .addItem('選んだ行のあいことばを消す', 'clearPass').addToUi();
}

/** あいことばを忘れた児童の行を選んで実行する。次に入るとき、決め直せる */
function clearPass() {
  const s = SpreadsheetApp.getActiveSheet();
  if (s.getName() !== '記録') { SpreadsheetApp.getUi().alert('「記録」シートで、児童の行を選んでください。'); return; }
  const r = s.getActiveRange();
  for (let i = r.getRow(); i <= r.getLastRow(); i++) if (i > 1) s.getRange(i, 3).setValue('');
  SpreadsheetApp.getUi().alert('あいことばを消しました。');
}

/** 記録シートから、言葉ごとの正解とまちがいを数える */
function summary() {
  const ss = SpreadsheetApp.getActiveSpreadsheet(), r = ss.getSheetByName('記録'), n = r.getLastRow() - 1, m = {};
  if (n > 0) r.getRange(2, 1, n, HEAD.length).getValues().forEach(v => {
    let d; try { d = JSON.parse(v[HEAD.length - 1]); } catch (_) { return; }
    Object.keys(d.tm || {}).forEach(k => {
      const key = v[0] + '\t' + k, a = m[key] = m[key] || { ok: 0, ng: 0, who: [] };
      a.ok += d.tm[k][0]; a.ng += d.tm[k][1];
      if (d.tm[k][1] > 0) a.who.push([Number(v[1]), d.tm[k][1]]);
    });
  });
  const rows = Object.keys(m).map(key => {
    const p = key.split('\t'), a = m[key];
    return [p[0], p[1], a.ok, a.ng, Math.round(a.ng / (a.ok + a.ng) * 100) / 100, a.who.sort((x, y) => y[1] - x[1]).map(w => w[0]).join('、')];
  }).sort((x, y) => String(x[0]).localeCompare(String(y[0])) || y[3] - x[3]);
  const s = ss.getSheetByName('漢字別') || ss.insertSheet('漢字別');
  s.clear();
  s.getRange('A:B').setNumberFormat('@'); s.getRange('F:F').setNumberFormat('@');
  s.getRange(1, 1, 1, 6).setValues([['学級コード', '言葉', '正解', 'まちがい・パス', 'まちがいの割合', 'まちがえた児童（出席番号、多い順）']]);
  if (rows.length) { s.getRange(2, 1, rows.length, 6).setValues(rows); s.getRange(2, 5, rows.length, 1).setNumberFormat('0%'); }
  s.setFrozenRows(1);
}

function newCode_(n) {
  const ch = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // 見まちがえやすい I O 0 1 は使わない
  let s = '';
  for (let i = 0; i < n; i++) s += ch[Math.floor(Math.random() * ch.length)];
  return s;
}

/* ---------- 受け取り ---------- */
function doGet() { return out_({ ok: true, app: 'kanji-beam', v: VERSION }); }

function doPost(e) {
  let q;
  try { q = JSON.parse(e.postData.contents); } catch (_) { return out_({ ok: false, err: 'bad' }); }
  try {
    const f = { login: login_, save: save_ }[q && q.a];
    return out_(f ? f(q) : { ok: false, err: 'bad' });
  } catch (err) {
    console.error(err);
    return out_({ ok: false, err: 'server' });
  }
}

function out_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
const cache_ = () => CacheService.getScriptCache();
const lock_ = f => { const l = LockService.getScriptLock(); l.waitLock(15000); try { return f(); } finally { l.releaseLock(); } };

/** 学級の設定。60秒だけ覚えておく */
function conf_(c) {
  const k = 'conf', hit = cache_().get(k);
  let m = hit && JSON.parse(hit);
  if (!m) {
    m = {};
    const s = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('設定'), n = s.getLastRow() - 1;
    if (n > 0) s.getRange(2, 1, n, 3).getValues().forEach(v => {
      const code = String(v[0]).trim().toUpperCase();
      if (code) m[code] = { gr: GRADES[String(v[1]).trim()] || '', unit: Math.max(0, parseInt(v[2], 10) || 0) };
    });
    cache_().put(k, JSON.stringify(m), 60);
  }
  return m[c];
}

/** 学級コード・出席番号・あいことばを確かめる */
function who_(q) {
  const c = String(q.c || '').trim().toUpperCase(), n = parseInt(q.n, 10), p = String(q.p || '');
  if (!/^[A-Z0-9]{3,12}$/.test(c) || !(n >= 1 && n <= 99) || (p && !/^\d{1,2}-\d{1,2}-\d{1,2}$/.test(p))) return { err: 'bad' };
  const miss = 'miss:' + c + n, m = Number(cache_().get(miss) || 0);
  if (m >= 8) return { err: 'locked' };
  const conf = conf_(c);
  if (!conf) return { err: 'code' };
  return { c: c, n: n, p: p, conf: conf, miss: () => cache_().put(miss, String(m + 1), 300) };
}

function rowOf_(s, c, n) {
  const k = 'row:' + c + ':' + n, hit = Number(cache_().get(k) || 0);
  if (hit) { const v = s.getRange(hit, 1, 1, 2).getValues()[0]; if (String(v[0]) === c && Number(v[1]) === n) return hit; }
  const m = s.getLastRow() - 1;
  if (m < 1) return 0;
  const a = s.getRange(2, 1, m, 2).getValues();
  for (let i = 0; i < m; i++) if (String(a[i][0]) === c && Number(a[i][1]) === n) { cache_().put(k, String(i + 2), 21600); return i + 2; }
  return 0;
}

function login_(q) {
  const w = who_(q);
  if (w.err) return { ok: false, err: w.err };
  const s = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('記録');
  let r = rowOf_(s, w.c, w.n), v = r ? s.getRange(r, 1, 1, HEAD.length).getValues()[0] : null;
  if (!v || !String(v[2])) {
    if (!q.nw || !w.p) return { ok: false, err: 'new' }; // まだあいことばがない。決めてもらう
    const res = lock_(() => {
      r = rowOf_(s, w.c, w.n);
      if (r) { if (String(s.getRange(r, 3).getValue())) return 'pw'; s.getRange(r, 3).setValue(w.p); }
      else { r = s.getLastRow() + 1; s.getRange(r, 1, 1, 3).setNumberFormat('@').setValues([[w.c, String(w.n), w.p]]); SpreadsheetApp.flush(); }
    });
    if (res) return { ok: false, err: res };
    v = s.getRange(r, 1, 1, HEAD.length).getValues()[0];
  }
  if (String(v[2]) !== w.p) { if (w.p) w.miss(); return { ok: false, err: 'pw' }; }
  return { ok: true, data: String(v[HEAD.length - 1] || ''), conf: w.conf };
}

function save_(q) {
  const w = who_(q);
  if (w.err) return { ok: false, err: w.err };
  const s = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('記録'), r = rowOf_(s, w.c, w.n);
  if (!r) return { ok: false, err: 'pw' };
  if (String(s.getRange(r, 3).getValue()) !== w.p) { w.miss(); return { ok: false, err: 'pw' }; }
  const data = JSON.stringify(q.data || {}), a = q.sum || {}, num = x => Math.max(0, Math.min(1e7, Number(x) || 0));
  if (data.length > 45000) return { ok: false, err: 'big' };
  const weak = String(a.weak || '').split('、').map(w => w.replace(/[^\u3041-\u30ff\u4e00-\u9fff々]/g, '').slice(0, 10)).filter(String).slice(0, 10).join('、');
  s.getRange(r, 4, 1, HEAD.length - 3).setValues([[new Date(), num(a.plays), num(a.ok), num(a.c1), num(a.c2), num(a.boss), num(a.best), num(a.medal), num(a.total), num(a.own), num(a.item), weak, data]]);
  return { ok: true, conf: w.conf };
}
