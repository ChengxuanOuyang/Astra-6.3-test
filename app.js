"use strict";
const $ = (s) => document.querySelector(s),
  icon = (n) =>
    `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[n]}</svg>`;
const esc = (s) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => "&#" + c.charCodeAt(0) + ";");
const pad = (n) => String(n).padStart(2, "0");
function day(offset = 0, d = new Date()) {
  d.setDate(d.getDate() + offset);
  return [d.getFullYear(), pad(d.getMonth() + 1), pad(d.getDate())].join("-");
}
const categories = ["科研", "求职", "生活", "学习"],
  stages = ["意向", "已投递", "笔试", "面试", "Offer", "结束"];
const nav = [
  "驾驶舱",
  "任务中心",
  "求职追踪",
  "研究笔记",
  "每周复盘",
  "系统终端",
  "系统设置",
];
const glyph = [
  "layout-dashboard",
  "list-checks",
  "briefcase-business",
  "notebook-pen",
  "chart-no-axes-column",
  "square-terminal",
  "settings",
];
const logo =
  '<svg viewBox="0 0 44 40" fill="#f43a32"><path d="M0 37 22 1l5 9L11 37zm15 0 14-24 14 24H32l-4-8-4 8z"/></svg>';
const key = "astra.cockpit.v1",
  modal = $("dialog");
let page = 0,
  filter = 0,
  query = "",
  today = day(),
  toastTimer,
  bootFrame;
function seed() {
  const tasks = [
    "完成毕业论文第三章初稿",
    "更新产品经理岗位简历",
    "精读 2 篇核心文献",
    "跑步 5 公里",
    "整理组会会议纪要",
  ].map((title, i) => ({
    title,
    id: i + 1,
    date: today,
    time: ["10:00", "14:00", "16:30", "19:00", "09:00"][i],
    cat: [0, 1, 0, 2, 0][i],
    done: i === 4 ? today : "",
    demo: true,
  }));
  const jobs = [
    "星河科技 · 产品经理",
    "云图智能 · 研究员",
    "光合设计 · 用户研究",
    "远山数据 · 分析师",
  ].map((title, i) => ({
    title,
    id: 10 + i,
    stage: [3, 1, 0, 1][i],
    date: day(i + 1),
    time: "11:00",
    cat: 1,
    job: true,
    demo: true,
  }));
  const notes = [
    {
      title: "组会记录 · 研究设计",
      body: "下次组会前核对样本筛选条件，补充一张对照表。",
      date: today,
      id: 20,
      demo: true,
    },
  ];
  return {
    tasks,
    jobs,
    notes,
    logs: [],
    name: "驾驶员",
    minutes: 25,
    timer: null,
    skip: false,
  };
}
let db,
  storageOK = true;
try {
  db = JSON.parse(localStorage.getItem(key)) || seed();
} catch {
  storageOK = false;
  db = seed();
}
function save() {
  if (!storageOK) return;
  try {
    localStorage.setItem(key, JSON.stringify(db));
  } catch {
    storageOK = false;
    alert("浏览器无法保存，请在系统设置中导出备份。");
  }
}
function toast(s) {
  clearTimeout(toastTimer);
  $("#toast").textContent = s;
  toastTimer = setTimeout(() => ($("#toast").textContent = ""), 2800);
}
const all = () =>
  [...db.tasks, ...db.jobs.filter((t) => t.stage < 4 && t.date)].sort(
    (a, b) =>
      Number(!!a.done) - Number(!!b.done) ||
      (a.date + a.time).localeCompare(b.date + b.time),
  );
const daily = () =>
  all().filter((t) => (t.done ? t.done === today : t.date <= today));
const pending = () => daily().filter((t) => !t.done);
const button = (text, action, cls = "plain", symbol = "") =>
  `<button class="${cls}" ${!text ? 'aria-label="' + (symbol === "rotate-ccw" ? "重置" : "调整时长") + '"' : ""} onclick="${action}">${symbol ? icon(symbol) : ""}${text}</button>`;
const head = (name, symbol, extra = "") =>
  `<div class="row"><h2>${icon(symbol)}${name}</h2>${extra}</div>`;
const editBtn = (type) =>
  button(
    "新建" + ["任务", "投递", "笔记"][type],
    "edit(" + type + ")",
    "btn push",
    "plus",
  );
function go(n) {
  page = n;
  filter = 0;
  query = "";
  modal.close();
  $("aside").classList.remove("open");
  render();
  window.scrollTo(0, 0);
}
function toggleMenu() {
  if (innerWidth <= 940) $("aside").classList.toggle("open");
  else document.body.classList.toggle("collapsed");
}
document.addEventListener("click", (e) => {
  if (!e.target.closest("aside,#menu")) $("aside").classList.remove("open");
});
function render() {
  $("aside").innerHTML =
    `<div class="logo">${logo}ASTRA<sup>00</sup></div>` +
    nav
      .map(
        (s, i) =>
          (i === 0
            ? "<small>WORKSPACE</small>"
            : i === 5
              ? "<small>SYSTEM</small>"
              : "") +
          button(s, "go(" + i + ")", page === i ? "active" : "", glyph[i]),
      )
      .join("") +
    `<div class="signal"><small><i class="dot"></i>${storageOK ? "SYSTEM ONLINE" : "未保存"}</small><svg viewBox="0 0 150 42"><path stroke="#5095ff" fill="none" d="M0 22H30l3 -4 4 9 4 -15 5 18 4 -8H62l5 -9 4 15 4 -25 4 36 5 -26 4 11 4 -4 4 2H150"/></svg></div>
 <button class="profile" onclick="go(6)"><i class="avatar"></i><span>${esc(db.name)}<small>PILOT · 00</small></span>${icon("chevron-down")}</button>`;
  let d = new Date();
  $("header").innerHTML =
    `<button id="menu" aria-label="菜单" onclick="toggleMenu()">${icon("panel-left")}</button><i class="sep"></i><b>${nav[page]}</b><span class="push muted">${d.toLocaleDateString("zh-CN", { year: "numeric", month: "long", day: "numeric", weekday: "long" })}</span><time></time><button aria-label="查找" onclick="searchAll()">${icon("search")}</button><button aria-label="提醒" style="position:relative" onclick="reminders()">${icon("bell")}${pending().length ? '<i style="position:absolute;top:0;right:0;background:red;width:7px;height:7px;border-radius:50%"></i>' : ""}</button>${button("新建", "createMenu()", "btn", "plus")}`;
  $("#view").innerHTML = [
    home,
    listPage,
    jobsPage,
    notesPage,
    report,
    terminal,
    settings,
  ][page]();
  tick();
}
function home() {
  const h = new Date().getHours(),
    g =
      h < 5
        ? "夜深了"
        : h < 11
          ? "早上好"
          : h < 14
            ? "中午好"
            : h < 18
              ? "下午好"
              : "晚上好";
  const left = pending().length;
  return `<section class="hero"><small><i class="slash"></i>EVA SYSTEM　/　UNIT-00</small><h1>${g}，${esc(db.name)}<span class="red">.</span></h1><p>同步完成。${left ? '今天还有 <b style="color:var(--blue)">' + left + "</b> 项任务等待执行。" : "当前没有待办，准备好下一次出发。"}</p>
 ${button("系统简报　" + icon("arrow-right"), "brief()", "btn", "audio-lines")}
 <div class="serial"><strong>00</strong>${document.documentElement.className ? "ASTRA" : "REI AYANAMI"}　//</div></section>
 <div class="grid"><section class="card">${head("今日任务", "list-checks", '<span class="count">' + (daily().length - left) + " / " + daily().length + "</span>" + button("全部任务 " + icon("chevron-right"), "go(1)", "link push"))}${taskList()}</section>
 ${focusPanel()}
 <section class="card">${head("求职进度", "briefcase-business", button("查看追踪 " + icon("chevron-right"), "go(2)", "link push"))}${stats()}</section>
 <section class="card">${head("近七日专注", "activity", button("复盘 " + icon("chevron-right"), "go(4)", "link push"))}${bars()}</section></div>
 ${hasDemo() ? '<p style="margin-top:18px" class="muted">含演示数据　' + button("清除示例", "clearDemo()", "link") + "</p>" : ""}`;
}
const tabs = (arr) =>
  '<div class="tabs">' +
  arr
    .map((s, i) =>
      button(s, "filter=" + i + ";render()", filter === i ? "on" : ""),
    )
    .join("") +
  "</div>";
function taskList() {
  const data = page === 0 ? daily() : all();
  const items = data.filter(
    (t) =>
      [
        true,
        !t.done,
        !!t.done,
        t.cat === 0,
        t.cat === 1,
        t.cat === 2,
        t.cat === 3,
      ][filter] && matches(t),
  );
  return (
    tabs(["全部", "待完成", "已完成", ...(page ? categories : [])]) +
    rows(page ? items : items.slice(0, 5)) +
    (page === 0 && items.length > 5
      ? button("还有 " + (items.length - 5) + " 项", "go(1)", "link")
      : "")
  );
}
function rows(items) {
  return (
    items
      .map(
        (t) =>
          `<div class="item ${t.done ? "done" : ""}"><button aria-label="切换完成" class="box" onclick="toggle(${t.id})">${t.done ? icon("check") : ""}</button><button class="name" title="${esc(t.title)}" onclick="edit(${+!!t.job},${t.id})">${t.job ? "跟进 · " : ""}${esc(t.title)}</button><span class="tag t${t.cat}">${categories[t.cat]}</span><span class="deadline ${!t.done && t.date < today ? "red" : ""}">${t.date !== today ? t.date.slice(5).replace("-", "/") + " " : ""}${t.time || "全天"}</span></div>`,
      )
      .join("") || '<p class="empty">暂无匹配任务</p>'
  );
}
function toggle(id) {
  const t = all().find((x) => x.id === id);
  t.done = t.done ? "" : today;
  delete t.demo;
  save();
  modal.close();
  render();
  toast(t.done ? "任务完成，记录已保存" : "任务已恢复");
}
const matches = (t) =>
  [t.title, t.body].join(" ").toLowerCase().includes(query.toLowerCase());
const searchField = () =>
  `<input type="search" aria-label="筛选" placeholder="输入标题或笔记内容，按回车查找" value="${esc(query)}" onkeydown="if(event.key==='Enter'){query=this.value;render()}" onsearch="query=this.value;render()">`;
function listPage() {
  return (
    '<section class="card">' +
    head("任务清单", "list-checks", editBtn(0)) +
    searchField() +
    taskList() +
    "</section>"
  );
}
function stats() {
  return (
    '<div class="row" style="justify-content:space-around">' +
    stages
      .slice(0, 5)
      .map(
        (s, i) =>
          '<div class="muted"><div class="stat" style="color:' +
          (i === 3 ? "var(--blue)" : "var(--ink)") +
          '">' +
          db.jobs.filter((t) => t.stage === i).length +
          "</div>" +
          s +
          "</div>",
      )
      .join("") +
    "</div>"
  );
}
function jobsPage() {
  return (
    '<section class="card">' +
    head("岗位与下一次跟进", glyph[2], editBtn(1)) +
    stats() +
    tabs(["全部", ...stages]) +
    (db.jobs
      .filter((t) => !filter || t.stage === filter - 1)
      .sort((a, b) => a.date.localeCompare(b.date))
      .map(
        (t) =>
          `<div class="item"><span class="tag t${t.stage % 4}">${stages[t.stage]}</span><button class="name" onclick="edit(1,${t.id})">${esc(t.title)}</button><span class="muted">${t.stage >= 4 ? "已归档" : t.done ? "已跟进" : t.date || "未安排"}</span></div>`,
      )
      .join("") || '<p class="empty">还没有这个阶段的岗位</p>') +
    "</section>"
  );
}
function notesPage() {
  return (
    '<section class="card">' +
    head("研究笔记", glyph[3], editBtn(2)) +
    searchField() +
    (db.notes
      .filter(matches)
      .map(
        (t) =>
          `<div class="item"><button class="name" onclick="edit(2,${t.id})">${esc(t.title)}<div class="muted" style="overflow:hidden;text-overflow:ellipsis">${esc(t.body)}</div></button><small>${t.date}</small></div>`,
      )
      .join("") || '<p class="empty">暂无笔记</p>') +
    "</section>"
  );
}
function pop(title, html, symbol = "radio") {
  modal.innerHTML =
    head(
      title,
      symbol,
      '<button class="push" aria-label="关闭" onclick="modal.close()">' +
        icon("x") +
        "</button>",
    ) +
    '<div style="margin-top:20px">' +
    html +
    "</div>";
  modal.showModal();
}
function createMenu() {
  pop(
    "新建记录",
    '<div class="row" style="flex-wrap:wrap">' +
      [0, 1, 2].map(editBtn).join("") +
      "</div>",
    "plus",
  );
}
function edit(type, id) {
  const arr = [db.tasks, db.jobs, db.notes][type],
    t = arr.find((x) => x.id === id) || {
      date: today,
      time: "",
      cat: type === 1 ? 1 : 0,
      stage: 0,
    };
  const opts = (a, k) =>
    a
      .map(
        (s, i) =>
          `<option value="${i}" ${i === k ? "selected" : ""}>${s}</option>`,
      )
      .join("");
  pop(
    (id ? "编辑" : "新建") + ["任务", "岗位", "笔记"][type],
    `<form><label>${type === 1 ? "公司与岗位" : "标题"}<input name="title" autofocus required maxlength="120" value="${esc(t.title)}" pattern=".*[^ ].*"></label>
 ${
   type === 2
     ? ""
     : `<label>${type ? "当前阶段" : "任务分类"}<select name="status">${type ? opts(stages, t.stage) : opts(categories, t.cat)}</select></label>
 <div class="row"><label>${type ? "下次跟进" : "截止日期"}<input type="date" name="date" ${type ? "" : "required"} value="${t.date}"></label><label>时间<input type="time" name="time" value="${t.time}"></label></div>`
 }
 <label>${type === 2 ? "正文" : "备注"}<textarea name="body">${esc(t.body)}</textarea></label>
 <div class="row">${id ? '<button type="button" class="red" id="del">' + icon("trash-2") + " 删除</button>" : ""}<button class="btn push">保存</button></div></form>`,
    glyph[type + 1],
  );
  const finish = () => {
    save();
    modal.close();
    render();
  };
  if (id)
    $("#del").onclick = () => {
      if (confirm("确认删除这条记录？")) {
        arr.splice(arr.indexOf(t), 1);
        finish();
      }
    };
  $("dialog form").onsubmit = (e) => {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.target));
    if (!f.title.trim()) return;
    if (!id) {
      t.id = Date.now();
      arr.unshift(t);
    }
    if (type === 1) {
      if (t.date !== f.date || t.time !== f.time || t.stage !== +f.status)
        t.done = "";
      t.job = true;
      t.stage = +f.status;
    }
    if (type === 0) t.cat = +f.status;
    delete t.demo;
    delete f.status;
    Object.assign(t, f);
    if (type === 2) t.date = today;
    finish();
    toast("记录已保存");
  };
}
function searchAll() {
  pop(
    "全局查找",
    '<input autofocus placeholder="查找任务、岗位和笔记"><div id="results"></div>',
    "search",
  );
  $("dialog input").oninput = (e) => {
    const v = e.target.value.toLowerCase();
    $("#results").innerHTML =
      [db.tasks, db.jobs, db.notes]
        .map((a, i) =>
          a
            .filter((t) =>
              (t.title + " " + (t.body || "")).toLowerCase().includes(v),
            )
            .map(
              (t) =>
                `<div class="item"><span class="tag">${["任务", "求职", "笔记"][i]}</span><button class="name" onclick="edit(${i},${t.id})">${esc(t.title)}</button></div>`,
            )
            .join(""),
        )
        .join("") || "没有找到记录";
  };
  $("dialog input").oninput({ target: $("dialog input") });
}
function reminders() {
  pop(
    "到期与明日提醒",
    rows(all().filter((t) => !t.done && t.date <= day(1))),
    "bell",
  );
}
function brief() {
  const a = pending(),
    next = all().find((t) => !t.done);
  pop(
    "EVA 系统简报",
    `<small>MAGI　/　LOCAL ANALYSIS</small><p style="margin:16px 0">驾驶员，${a.length ? "还有 " + a.length + " 项待办，其中 " + a.filter((t) => t.date < today).length + " 项已逾期。按截止时间，建议先处理" : "今日清单已清空。"}${next ? (a.length ? "" : "下次任务") + "「" + esc(next.title) + "」" + (next.body ? "。" + esc(next.body) : "") : "可以记录一下今天的收获。"}</p><div class="row">${button("系统终端", "go(5)")}${next ? button("查看详情", "edit(" + Number(!!next.job) + "," + next.id + ")", "btn push") : editBtn(2)}</div>`,
  );
}
function focusPanel() {
  const t = db.timer;
  return `<section class="card focus">${head("同步专注", "timer", button("今日 " + minutes(today) + " 分钟", "go(4)", "link push"))}
 <div class="presets">${[15, 25, 45].map((n) => button(n + " 分钟", "preset(" + n + ")", db.minutes === n ? "on" : "")).join("")}</div>
 <div class="dial"><b id="counter"></b><small>${t ? (t.end ? "同步中" : "已暂停") : "FOCUS TIME"}</small></div>
 <div class="row controls">${button("", "durationMenu()", "square", "sliders-horizontal")}${button(t ? (t.end ? "暂停专注" : "继续专注") : "开始专注", "focusToggle()", "btn", t && t.end ? "pause" : "play")}${button("", "resetClock()", "square", "rotate-ccw")}</div></section>`;
}
function preset(n) {
  if (db.timer && !confirm("重置当前计时？")) return;
  db.minutes = n;
  resetClock();
}
function durationMenu() {
  pop(
    "专注时长",
    `<form><label>分钟（1 到 180）<input type="number" min="1" max="180" required value="${db.minutes}"></label><button class="btn">设置并重置</button></form>`,
    "timer",
  );
  $("dialog form").onsubmit = (e) => {
    e.preventDefault();
    db.minutes = +$("dialog input").value;
    modal.close();
    resetClock();
  };
}
function resetClock() {
  db.timer = null;
  save();
  render();
}
function remaining() {
  return db.timer?.end
    ? Math.max(0, Math.ceil((db.timer.end - Date.now()) / 1000))
    : (db.timer?.left ?? db.minutes * 60);
}
function focusToggle() {
  const left = remaining();
  db.timer = { left, end: db.timer?.end ? 0 : Date.now() + left * 1000 };
  save();
  render();
}
function tick() {
  if (day() !== today) {
    today = day();
    render();
    return;
  }
  const sec = remaining();
  if (db.timer?.end && !sec) {
    db.logs.push({ date: day(0, new Date(db.timer.end)), min: db.minutes });
    resetClock();
    toast("同步完成，休息一下吧。");
    return;
  }
  const clock = pad(Math.floor(sec / 60)) + ":" + pad(sec % 60);
  $("time").textContent =
    db.timer && page !== 0
      ? "专注 " + clock
      : new Date().toTimeString().slice(0, 8);
  if ($("#counter")) {
    $("#counter").textContent = clock;
    $(".dial").style.setProperty(
      "--arc",
      (100 * sec) / (db.minutes * 60) + "%",
    );
  }
}
const minutes = (d) =>
  db.logs.filter((t) => t.date === d).reduce((s, t) => s + t.min, 0);
const week = () => Array.from({ length: 7 }, (_, i) => day(i - 6));
function bars() {
  const a = week().map(minutes);
  return (
    '<div class="bars">' +
    a
      .map(
        (v, i) =>
          `<div>${v}<i style="height:${4 + (55 * v) / Math.max(...a, 1)}px"></i>${week()[i].slice(5).replace("-", "/")}</div>`,
      )
      .join("") +
    "</div>"
  );
}
function report() {
  const a = week(),
    done = [...db.tasks, ...db.jobs].filter((t) => a.includes(t.done));
  const group = (title, arr) =>
    title +
    "（" +
    arr.length +
    "）\n" +
    arr.map((t) => "• " + t.title).join("\n");
  const out = [
    a[0] +
      " 至 " +
      today +
      "　专注 " +
      a.reduce((s, d) => s + minutes(d), 0) +
      " 分钟",
    group("已完成", done),
    group(
      "研究记录",
      db.notes.filter((t) => a.includes(t.date)),
    ),
    group(
      "下一步",
      all().filter((t) => !t.done && t.date <= day(7)),
    ),
  ].join("\n\n");
  return (
    '<section class="card">' +
    head(
      "近七日复盘",
      glyph[4],
      button("复制周报", "copyReport()", "btn push", "copy"),
    ) +
    bars() +
    '<textarea readonly style="height:320px;margin-top:28px">' +
    esc(out) +
    "</textarea></section>"
  );
}
async function copyReport() {
  let el = $("textarea");
  el.select();
  try {
    await navigator.clipboard.writeText(el.value);
    toast("周报已复制");
  } catch {
    toast(document.execCommand("copy") ? "周报已复制" : "请按复制快捷键");
  }
}
function terminal() {
  return (
    '<section class="card">' +
    head("EVA 指令终端", glyph[5]) +
    '<p style="margin:20px 0">驾驶员，连接正常。本地系统支持以下指令。</p><div class="row" style="flex-wrap:wrap">' +
    ["今日简报", "到期提醒", "开始专注", "新建任务", "每周复盘"]
      .map((s, i) => button(s, "execute(" + i + ")"))
      .join("") +
    '</div><form onsubmit="command(event)" class="row" style="margin-top:24px"><input placeholder="输入指令，或输入「记录 空格 内容」" required><button class="btn">发送</button></form></section>'
  );
}
function execute(i) {
  [
    brief,
    reminders,
    () => {
      go(0);
      if (!db.timer?.end) focusToggle();
    },
    () => edit(0),
    () => go(4),
  ][i]();
}
function command(e) {
  e.preventDefault();
  const s = $("#view input").value.trim(),
    i = ["今日简报", "到期提醒", "开始专注", "新建任务", "每周复盘"].indexOf(s);
  if (i >= 0) execute(i);
  else if (/^记录\s+./.test(s)) {
    edit(2);
    $("dialog input").value = s.slice(3).trim().slice(0, 60);
    $("dialog textarea").value = s.slice(3).trim();
  } else toast("无法识别，请使用上方列出的指令");
}
const hasDemo = () =>
  [...db.jobs, ...db.tasks, ...db.notes].some((t) => t.demo);
function clearDemo() {
  if (!confirm("删除所有未编辑的示例？个人新增和编辑过的条目会保留。")) return;
  for (const k of ["tasks", "jobs", "notes"])
    db[k] = db[k].filter((t) => !t.demo);
  save();
  render();
}
function settings() {
  return `<section class="card">${head("驾驶员设置", "settings")}
 <label>称呼<input maxlength="8" value="${esc(db.name)}" onchange="db.name=this.value.trim()||'驾驶员';save();render()"></label>
 <label><input style="display:inline;width:auto" type="checkbox" ${db.skip ? "checked" : ""} onchange="db.skip=this.checked;save()"> 跳过启动动画</label>
 <div class="row" style="margin:22px 0;flex-wrap:wrap">${button("重播注入", "startBoot()")}${hasDemo() ? button("清除示例", "clearDemo()", "plain red") : ""}</div>
 <h3>数据与备份</h3><p style="margin:12px 0 20px">数据仅保存在当前浏览器。更换电脑、移动文件或清理浏览器前，请导出 JSON。导入将替换本机记录。</p>
 <div class="row">${button("导出备份", "backup()", "btn", "download")}${button("导入备份", "document.getElementById('import').click()", "plain", "upload")}<input type="file" id="import" hidden accept=".json" onchange="restore(this.files[0]);this.value=''"></div></section>`;
}
function backup() {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([JSON.stringify(db)], { type: "application/json" }),
  );
  a.download = "astra-" + today + ".json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
async function restore(file) {
  if (!file) return;
  try {
    const v = JSON.parse(await file.text());
    const date = (s) => typeof s === "string" && /^\d{4}-\d\d-\d\d$/.test(s);
    const str = (s) => typeof s === "string",
      num = (n, max) => Number.isInteger(n) && n >= 0 && n <= max;
    const ids = new Set();
    if (
      !str(v.name) ||
      !num(v.minutes, 180) ||
      !v.minutes ||
      !Array.isArray(v.logs) ||
      !v.logs.every((t) => date(t.date) && num(t.min, 180))
    )
      throw 0;
    for (const k of ["tasks", "jobs", "notes"]) {
      if (!Array.isArray(v[k])) throw 0;
      for (const t of v[k]) {
        if (
          !Number.isSafeInteger(t.id) ||
          ids.has(t.id) ||
          !str(t.title) ||
          !str(t.body ?? "") ||
          !(date(t.date) || (k === "jobs" && t.date === "")) ||
          (t.done && !date(t.done))
        )
          throw 0;
        ids.add(t.id);
        if (
          k !== "notes" &&
          (!num(t.cat, 3) ||
            !str(t.time) ||
            !/^([0-9]{2}:[0-9]{2})?$/.test(t.time))
        )
          throw 0;
        if (k === "jobs" && !num(t.stage, 5)) throw 0;
        t.job = k === "jobs";
      }
    }
    v.timer = null;
    if (confirm("确认覆盖本机数据并重置计时器？")) {
      db = v;
      save();
      go(0);
      toast("已恢复备份");
    }
  } catch {
    alert("无法导入，请选择 ASTRA 备份文件。");
  }
}
function exitBoot() {
  cancelAnimationFrame(bootFrame);
  $("#boot").hidden = true;
}
function startBoot() {
  const start = performance.now(),
    el = $("#boot");
  el.hidden = false;
  function pump(now) {
    const p = Math.min(100, Math.floor((now - start) / 29));
    el.style.setProperty("--fill", p + "%");
    $("#boot strong").textContent = String(p).padStart(3, "0") + "%";
    $("#boot h1").textContent = p < 85 ? "LCL 注入中" : "同步完成";
    $("#boot p").textContent =
      p < 45
        ? "驾驶员已就位　 /　建立神经连接"
        : p < 85
          ? "神经连接正常　 /　正在同步"
          : "欢迎回来，" + db.name;
    if (now - start > 3420) exitBoot();
    else bootFrame = requestAnimationFrame(pump);
  }
  pump(start);
}
document.addEventListener("keydown", (e) => {
  if (!$("#boot").hidden && ["Enter", "Escape"].includes(e.key)) {
    e.preventDefault();
    exitBoot();
  }
});
render();
save();
setInterval(tick, 500);
if (!db.skip && !matchMedia("(prefers-reduced-motion: reduce)").matches)
  startBoot();
if (!storageOK) alert("本地存储不可用，请导出备份。");
