const fs = require("fs"),
  root = "../outputs/Astra/";
(async () => {
  const b = await require("playwright-core").chromium.launch({
      channel: "chrome",
    }),
    p = await b.newPage({ viewport: { width: 1440, height: 900 } }),
    q = await b.newPage({ viewport: { width: 1440, height: 900 } });
  let i = 0,
    last = "";
  while (!fs.existsSync("stop")) {
    let files = fs
      .readdirSync(root)
      .filter((x) => /\.(js|css|md|html)$/.test(x))
      .sort(
        (a, b) => fs.statSync(root + b).mtimeMs - fs.statSync(root + a).mtimeMs,
      );
    let src = fs.readFileSync(root + files[0], "utf8"),
      stamp = new Date().toISOString().slice(11, 19);
    if (src !== last) {
      last = src;
      await p.setContent(
        '<body style="background:#08142a;color:#aad9ff;margin:60px;font:22px monospace"><b style="color:#ff6049">▲ ASTRA　 /　00　　 DEVELOPMENT LOG　　 ' +
          stamp +
          "</b><p>" +
          files.join("　　 ") +
          '</p><pre style="line-height:1.55;overflow:hidden;white-space:pre-wrap"></pre>',
      );
      await p
        .locator("pre")
        .evaluate((e, v) => (e.textContent = v), src.slice(-1600));
      if (files.includes("index.html"))
        await q
          .goto("file://" + process.cwd() + "/" + root + "index.html?studio")
          .catch(() => {});
    }
    let page = files.includes("index.html") && i % 4 > 1 ? q : p;
    await page.screenshot({
      path: "frames/" + String(i++).padStart(5, "0") + ".jpg",
      quality: 80,
    });
    await new Promise((r) => setTimeout(r, 3000));
  }
  await b.close();
})();
