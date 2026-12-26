#!/usr/bin/env python3
"""漢字ビームの動作確認。画面を1つずつ開いて調べる。

  python3 tools/check.py              全部の画面を開き、開くか、エラー、横のはみ出しを調べる
  python3 tools/check.py game-stage gacha-n    名前を書いた画面だけ（名前は SCR）
  python3 tools/check.py --shot game-stage  その画面の写真も tools/out/ に残す
  --pc  パソコンの幅（はじめはスマホの幅）

外へは何も送らない（Google の受け取り口への通信は止める）。児童のデータにもさわらない。"""
import sys,re,threading,functools,http.server,pathlib,time
from playwright.sync_api import sync_playwright
ROOT=pathlib.Path(__file__).resolve().parent.parent;OUT=ROOT/'tools'/'out'
# 始まったと見なす条件と、はじめに用意するデータ
READY="typeof KR!=='undefined'&&typeof start==='function'&&!document.getElementById('home').hidden"
SETUP=''
WAIT=0  # 始まってから、おせるようになるまで（ミリ秒）
# 画面の名前：（開く命令, 開いたら見えるもの）。画面をふやしたら、ここに足す
SCR={
 'home':('', '#home:not([hidden])'),
 'pick':('pickStage(S.gr,S.unit)', '#pick:not([hidden])'),
 'csel':('chalSel()', '#csel:not([hidden])'),
 'sset':("$('setb').click()", '#sset:not([hidden])'),
 'gacha-k':("gacha('k')", '#gacha:not([hidden])'),
 'gacha-n':("gacha('n')", '#gacha:not([hidden])'),
 'net':("$('net').click()", '#login:not([hidden])'),
 'qr':("$('qb').click()", '#qr:not([hidden])'),
 'sensei':("location.hash='#sensei'", '#login:not([hidden])'),
 'medal':("$('mdhB').click()", '#mdh:not([hidden])'),
 'game-stage':("start('stage',{gr:S.gr,unit:S.unit,stage:0})", '#game:not([hidden])'),
 'game-5':("start('chal',{})", '#game:not([hidden])'),
 'game-50':("start('chal',{ta:1})", '#game:not([hidden])'),
 'game-prac':("start('prac',{})", '#game:not([hidden])'),
 'gr-1':("S.gr='1';S.unit=0;start('stage',{gr:'1',unit:0,stage:0})", '#game:not([hidden])'),
 'gr-2':("S.gr='2';S.unit=0;start('stage',{gr:'2',unit:0,stage:0})", '#game:not([hidden])'),
 'gr-3':("S.gr='3';S.unit=0;start('stage',{gr:'3',unit:0,stage:0})", '#game:not([hidden])'),
 'gr-4':("S.gr='4';S.unit=0;start('stage',{gr:'4',unit:0,stage:0})", '#game:not([hidden])'),
 'gr-5':("S.gr='5';S.unit=0;start('stage',{gr:'5',unit:0,stage:0})", '#game:not([hidden])'),
 'gr-6':("S.gr='6';S.unit=0;start('stage',{gr:'6',unit:0,stage:0})", '#game:not([hidden])'),
 'gr-jh':("S.gr='jh';S.unit=0;start('stage',{gr:'jh',unit:0,stage:0})", '#game:not([hidden])'),
 'gr-hd':("S.gr='hd';S.unit=0;start('stage',{gr:'hd',unit:0,stage:0})", '#game:not([hidden])'),
}
def main():
    a=sys.argv[1:];shot='--shot' in a;pc='--pc' in a;want=[x for x in a if not x.startswith('--')]
    miss=[w for w in want if w not in SCR]
    if miss:sys.exit(f'その名前の画面はない：{" ".join(miss)}\n使える名前：{" ".join(SCR)}')
    class H(http.server.SimpleHTTPRequestHandler):
        def log_message(self,*_):pass
        def copyfile(self,s,o):
            try:super().copyfile(s,o)
            except (BrokenPipeError,ConnectionResetError):pass
    srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(H,directory=str(ROOT)));threading.Thread(target=srv.serve_forever,daemon=True).start()
    url=f'http://127.0.0.1:{srv.server_port}/';bad=[];t0=time.time()
    with sync_playwright() as p:
        try:br=p.chromium.launch()
        except Exception:br=p.chromium.launch(executable_path='/usr/bin/google-chrome')
        c=br.new_context(viewport={'width':1100,'height':800} if pc else {'width':390,'height':780},has_touch=not pc,is_mobile=not pc,timezone_id='Asia/Tokyo',locale='ja-JP')
        c.route(re.compile(r'^https?://(?!127\.0\.0\.1)'),lambda r:r.abort())
        g=c.new_page();err=[];g.on('pageerror',lambda e:err.append(str(e)));g.on('response',lambda r:err.append(f'{r.status} {r.url}') if r.status>=400 and 'favicon' not in r.url else None)
        g.goto(url);g.wait_for_function(READY)
        if SETUP:g.evaluate('async()=>{'+SETUP+'}');g.wait_for_timeout(300)
        keep=g.evaluate('JSON.stringify(localStorage)')
        for n in want or SCR:
            js,sel=SCR[n]
            try:
                g.goto(url+'config.js');g.evaluate("k=>{localStorage.clear();Object.assign(localStorage,JSON.parse(k))}",keep);g.goto(url);g.wait_for_function(READY);g.wait_for_timeout(WAIT);g.evaluate('()=>{'+js+'}');g.wait_for_selector(sel,state='visible',timeout=4000)
            except Exception as e:bad.append(f'{n}：開かない（{str(e).splitlines()[0]}）')
            g.wait_for_timeout(2000 if n.startswith(('game','battle')) else 350);w=g.evaluate('document.documentElement.scrollWidth-innerWidth')
            if w>1:bad.append(f'{n}：横に{w}pxはみ出している')
            while err:bad.append(f'{n}：{err.pop(0)}')
            if shot:OUT.mkdir(exist_ok=True);g.screenshot(path=str(OUT/f'{n}.png'))
        br.close()
    srv.shutdown();print(f'{len(want or SCR)}画面を確認（{time.time()-t0:.0f}秒）')
    if bad:print('問題あり');[print(' -',b) for b in dict.fromkeys(bad)];sys.exit(1)
    print('問題なし')
main()
