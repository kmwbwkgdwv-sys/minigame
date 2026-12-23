/* ============================================================
 *  Firebase の設定（入力ずみ。このままで大丈夫です）
 *
 *  このゲームは apiKey と databaseURL の2つで動きます。
 *  別のFirebaseプロジェクトに変えるときだけ、
 *  Firebaseコンソール → 歯車 →「プロジェクトの設定」→「マイアプリ」
 *  に出てくる firebaseConfig の中身で、下の { } の中を丸ごと置きかえてください。
 * ============================================================ */
const firebaseConfig = {
  apiKey: "AIzaSyCTQ99BB1xornAUBcF_At2xgzf5o-6BFQA",
  databaseURL: "https://minigame-bad43-default-rtdb.asia-southeast1.firebasedatabase.app"
};

/* ---- ここから下は基本さわらなくてOK ---- */
window.FIREBASE_CONFIG = firebaseConfig;
/* true: つながる相手とは端末どうしで直接通信してラグを減らす(つながらない相手とは自動でFirebase経由)
 * false: いつもFirebase経由 */
window.USE_P2P = true;
