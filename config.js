// 受け取り口（Apps Script）のURLを "" の中に貼りつけます。空のままなら、記録コードをコピーする方式で動きます。
window.KB_ENDPOINT = "https://script.google.com/macros/s/AKfycbwgDkg2R23pvOUib-qk9i6NA4rtt0x9tczvxHywTIMgaxygQKkdb_F69k7ePv-QuD82/exec";

// ゲームのアナリティクス（遊ばれた日時・回数・内容）の受け取り口のURL。game-analytics リポジトリの gas/Code.gs を使います。空のままなら送りません。
window.STATS_API = "https://script.google.com/macros/s/AKfycbzTm3Qz2Rmq1CKkOWjUxk4EsWxUGatxOc5jJ9ZgWbSmL6kAjVzyFDY5ywJpuLIMMOlbaw/exec";

// 児童の学年（1〜6）。先生用画面で決めていないときに使います。下の学年の問題ではメダルが少なくなります。空なら調整しません。
window.KB_CLASS_GR = "5";
