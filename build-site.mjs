// GitHub Pages 版（site-dist/）を作る。先に gas-dist/ を作っておく：
//   python3 gas-src/make-app.py && node build-gas.mjs && node petit/build-gas.mjs && node build-site.mjs
// 画面はGoogleの外（GitHub Pages）に置き、保存・ログインは今の Apps Script に fetch で頼む。
// これで、ブラウザが複数のGoogleアカウントにログインしていても開ける。
import fs from "node:fs";
const SITE = "https://yui-kaika.github.io"; // 公開URL
const API = "https://script.google.com/macros/s/AKfycbyLRZ5cN50C0lkVyacuwhmJTEtvFZe-J3NRmrOUKj0t27bICuFuDJdNHtiex_7Uc4FDJA/exec";
const rd = f => fs.readFileSync(new URL(f, import.meta.url), "utf8");
// google.script.run / google.script.url の代わり（画面のコードはそのまま使える）
const shim = `<script>
(() => {
  const API = ${JSON.stringify(API)};
  const call = (req, ok, ng) => fetch(API, { method: "POST", body: JSON.stringify(req || {}), headers: { "Content-Type": "text/plain;charset=utf-8" } })
    .then(r => { if (!r.ok) throw new Error("通信に失敗しました（" + r.status + "）"); return r.json(); })
    .then(d => ok && ok(d)).catch(e => ng ? ng(e) : console.error(e));
  const runner = (ok, ng) => ({ withSuccessHandler: h => runner(h, ng), withFailureHandler: h => runner(ok, h), api: req => call(req, ok, ng) });
  window.google = { script: { run: runner(null, null), url: { getLocation: cb => { const p = {}; new URLSearchParams(location.search).forEach((v, k) => p[k] = v); cb({ parameter: p, hash: location.hash.slice(1) }); } } } };
})();
</script>`;
const fix = h => h.replace("<head>", "<head>\n" + shim)
  .split("__EXEC_URL__?p=guest").join("guest.html")
  .split("__EXEC_URL__?p=mini").join(SITE + "/")
  .split("__EXEC_URL__").join(SITE + "/kantei.html");
fs.mkdirSync(new URL("./site-dist/", import.meta.url), { recursive: true });
const out = (name, html) => { fs.writeFileSync(new URL("./site-dist/" + name, import.meta.url), html); console.log("site-dist/" + name, Buffer.byteLength(html), "bytes"); };
out("index.html", fix(rd("./gas-dist/mini.html")));    // 開花鑑定ミニ（SNSで配る入口）
out("kantei.html", fix(rd("./gas-dist/app.html")));    // 鑑定士用
out("guest.html", fix(rd("./gas-dist/guest.html")));   // 相手に見せる画面
out(".nojekyll", "");
// 申込用の短いURL（https://yui-kaika.github.io/apply）：開くと申込文の入った公式LINEに切り替わる
const APPLY = "https://line.me/R/oaMessage/@643bhamh/?" + encodeURIComponent("開花鑑定申込\n①お名前：\n②生年月日：\n③性別：\n④ご希望の日時（2〜3つ）：");
fs.mkdirSync(new URL("./site-dist/apply/", import.meta.url), { recursive: true });
out("apply/index.html", `<!DOCTYPE html><html lang="ja"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>開花鑑定のお申し込み</title><meta name="description" content="タップすると、申込文の入った公式LINEが開きます。">
<meta property="og:title" content="開花鑑定のお申し込み"><meta property="og:description" content="申込文が入るので、書き込んで送るだけ🌸"><meta property="og:type" content="website"><meta property="og:url" content="${SITE}/apply/"><meta name="robots" content="noindex">
<meta http-equiv="refresh" content="0;url=${APPLY}">
<style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#f6f0e5;color:#28231f;font-family:sans-serif;text-align:center}a{display:inline-block;margin-top:16px;padding:14px 28px;border-radius:999px;background:#06c755;color:#fff;font-weight:700;text-decoration:none}</style>
<script>location.replace(${JSON.stringify(APPLY)});</script></head>
<body><div><p>公式LINEを開いています…</p><a href="${APPLY}">開かないときはこちら</a></div></body></html>`);
if (/__EXEC_URL__/.test(fs.readdirSync(new URL("./site-dist/", import.meta.url)).filter(f => f.endsWith(".html")).map(f => rd("./site-dist/" + f)).join(""))) throw new Error("__EXEC_URL__ が残っています");
