const { chromium } = require("playwright-core"),
  assert = require("node:assert/strict");
(async () => {
  const b = await chromium.launch({ channel: "chrome" }),
    p = await b.newPage({
      viewport: { width: 1440, height: 900 },
      reducedMotion: "reduce",
    });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("dialog", (d) => d.accept());
  p.setDefaultTimeout(3500);
  const click = (s) => p.locator(s).first().click(),
    fill = (s, v) => p.locator(s).fill(v),
    check = async (expr) => assert.ok(await p.evaluate(expr), expr);
  try {
    await p.goto("file://" + __dirname + "/../index.html");
    await click("text=清除示例");
    await check("all().length===0");
    await click("header .btn");
    await click("dialog .btn");
    await fill("[name=title]", "测试 <script>");
    await click("text=保存");
    await p.reload();
    await check(
      'all().length===1&&document.querySelector(".name").textContent==="测试 <script>"',
    );
    await click(".box");
    await check("pending().length===0");
    await click("text=求职追踪");
    await click("text=新建投递");
    await fill("[name=title]", "面试");
    await p.selectOption("[name=status]", "3");
    await click("text=保存");
    await check("pending().length===1");
    await click("text=驾驶舱");
    await click("text=跟进 · 面试");
    await fill("[name=date]", await p.evaluate("day(2)"));
    await click("text=保存");
    await check("pending().length===0");
    await click("text=开始专注");
    await p.reload();
    await click("text=暂停专注");
    await check("db.timer.left>0&&!db.timer.end");
    await click("text=继续专注");
    await p.evaluate("db.timer.end=Date.now()-100;tick()");
    await check("minutes(today)===25");
    await click("text=系统终端");
    await fill("#view input", "记录 测试笔记");
    await click("text=发送");
    await click("text=保存");
    await check('db.notes[0].title==="测试笔记"');
    await click("text=系统设置");
    const dl = p.waitForEvent("download");
    await click("text=导出备份");
    const f = await (await dl).path();
    await p.evaluate("db=seed()");
    await p.setInputFiles("#import", f);
    await p.waitForSelector(".hero");
    await check('db.notes[0].title==="测试笔记"&&minutes(today)===25');
    for (const width of [1440, 1024, 390, 360]) {
      await p.setViewportSize({ width, height: 810 });
      for (let n = 0; n <= 6; n++) {
        await p.evaluate((n) => go(n), n);
        await check("document.documentElement.scrollWidth<=innerWidth");
      }
    }
    assert.deepEqual(errors, []);
    console.log("All checks passed");
  } finally {
    console.log(errors);
    await b.close();
  }
})();
