const { chromium } = require("playwright-core"),
  fs = require("fs");
(async () => {
  const b = await chromium.launch({ channel: "chrome" }),
    p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  p.on("pageerror", (e) => console.log(e));
  p.setDefaultTimeout(3000);
  const start = Date.now(),
    marks = {},
    frames = [];
  let run = true,
    xy = [0, 0],
    clickAt = 0;
  const wait = (ms) => p.waitForTimeout(ms),
    at = () => Date.now() - start;
  const click = async (s) => {
    const el = p.locator(s).first(),
      r = await el.boundingBox();
    if (!r) throw Error(s);
    xy = [r.x + r.width / 2, r.y + r.height / 2];
    await wait(240);
    clickAt = at();
    await el.click();
    await wait(450);
  };
  const mark = (i) => {
    marks[i] = at();
  };
  mark(0);
  await p.goto(
    "file://" + process.cwd() + "/../outputs/Astra/index.html?studio",
  );
  const capture = (async () => {
    while (run) {
      let t = at();
      frames.push([t, ...xy, clickAt]);
      await p.screenshot({
        path: "live/" + frames.length + ".jpg",
        quality: 90,
      });
    }
  })();
  try {
    await wait(3900);
    mark(2);
    await wait(600);
    await click("text=系统简报");
    await wait(2000);
    await click('[aria-label="关闭"]');
    mark(3);
    await click("text=15 分钟");
    await click("text=开始专注");
    await wait(900);
    await click(".box");
    await wait(600);
    mark(4);
    await click('aside button:has-text("求职追踪")');
    await click("text=星河科技");
    await wait(500);
    await p.locator("[name=date]").fill(await p.evaluate(() => today));
    await wait(600);
    await click("text=保存");
    mark(5);
    await click('aside button:has-text("驾驶舱")');
    await wait(1500);
    await click('[aria-label="提醒"]');
    await wait(1000);
    await click('[aria-label="关闭"]');
    mark(6);
    await click('aside button:has-text("系统终端")');
    await p
      .locator("#view input")
      .pressSequentially("记录 组会后补充样本对照表", { delay: 90 });
    await click("text=发送");
    await click("text=保存");
    await click('aside button:has-text("研究笔记")');
    await wait(700);
    mark(7);
    await click('aside button:has-text("每周复盘")');
    await wait(1300);
    await click("text=复制周报");
    await wait(1400);
    mark(8);
    await click('aside button:has-text("系统设置")');
    await wait(1100);
    await click("text=导出备份");
    await wait(800);
    mark(9);
    await click('aside button:has-text("驾驶舱")');
    await wait(1400);
  } finally {
    mark(10);
    run = false;
    await capture;
    fs.writeFileSync("takes.json", JSON.stringify({ frames, marks }));
    console.log(marks, frames.length);
    await b.close();
  }
})();
