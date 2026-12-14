# 工作台制作与验收记录

2026-12-14 · 伦敦时间

[制作实录](Build-log.mp4)　[逐次修改时间线](timeline.txt)　[短片](Camelot.mp4)　[分镜](STORYBOARD.md)　[字幕](Camelot.srt)　[经营指南](GUIDE.md)

## 记录范围

01:53:50 至 02:24:45，每秒一帧，1,856 帧。使用单独的本机浏览器预览面板，轮换显示本项目的文件变动、最近代码片段和公开工作台画面。无音轨。初期界面未完成，部分画面为空白。未拍摄桌面、微信、私人账本、登录或无关窗口。起始环境探测与末尾编码、推送在采集窗口外。每次保存的阶段可用时间线和 Git 提交交叉核对。

| 实录位置 | 工作内容 | 可核对的产物 |
|---|---|---|
| 00:00 | 整理试算参数，拆开计划和真实交易 | finance.js |
| 03:42 | 建立库存、结款与获客逻辑 | tests/finance.test.cjs |
| 04:02 | 设计经营视图、角色图鉴与历史样本 | app.js、data.js、assets |
| 09:28 | 表单、凭证、备份与恢复 | app.js |
| 10:52 | 星轨、滚动推演与减少动效开关 | style.css |
| 13:59 | 桌面和手机预览，逐笔测试 | tools/browser-check.cjs |
| 16:22 | 分镜实拍、配音与剪辑 | tools/capture.cjs、tools/film.cjs |
| 19:29 | 行情复查，核采购上限和压力情景 | docs/PLAYBOOK.md |
| 21:56 | 单卡与原币核算、独立部署 | cards.js |
| 26:09 | 大额门槛与唯一编号标记 | cards.js |
| 27:38 | 七页验收、手册排版、短片更新 | docs、tools |

## 设计取舍

- 抖音参考图只借鉴了“概览、细分、复盘”的层次。未读取其他创作平台。珠宝参考用用户所给截图中的滚动比例与平滑追踪；飞书正文未获授权读取。
- 英灵立绘为静态生成插图。独立推演视图将滚动百分比映射到四段预算说明、城堡景深、星盘角度及进度条，支持反向拖动。减少动效可在头像里切换。短片采用不展示角色的城堡视图。
- 七页共享同一份经校验的数据。IndexedDB 以版本号冲突检查保存，导入前触发本机备份。无服务器、无云同步、无平台账号绑定。手工行情按同类证据比较。
- 主仓库与副本分支保留相同提交历史。私有种子和凭证从未写进项目目录。公开版只有假设预算、公开市场参考与单独的演示数据。

## 构建与复核

应用本身不需要第三方包。Node 运行 `node build.cjs` 重新打包，`node --test tests/*.cjs` 跑 10 项财务测试。前端工具使用 Playwright 与已安装的 Chrome，手册生成另需 marked。以下在仓库的上一级目录运行，子目录须名为 F1_workshop。

1. 创建临时目录 work、work/shots、work/capture。运行 `node F1_workshop/tools/browser-check.cjs`，模拟采购、小票、发货、结算、备份、恢复、演示和移动端七个页面。公开版与私有种子另外用同一浏览器上下文确认隔离。
2. `node F1_workshop/tools/report.cjs` 从公开 Markdown 打印 A4 PDF。复查分页和中文渲染。正式交付公开版共 10 页。
3. 录制使用 `node F1_workshop/tools/record.cjs`，在 work/status 写入阶段名，创建 work/stop-capture 停止。脚本仅供隔离开发目录使用，录制前先确认不含私密文件。以 ffmpeg 的 1 fps 图像序列输入导出 H.264。
4. `node F1_workshop/tools/capture.cjs` 采集实拍演示页。原始工程镜头位于实录第 224、444 秒，可用 FFmpeg 分别抽为 work/capture/000224.jpg 和 000444.jpg。运行 `node F1_workshop/tools/film.cjs`，需要 macOS say、Tingting、afinfo 和带 libass 的 FFmpeg。自动合成旁白、原创合成伴奏、镜头运动和字幕。输出 1600 × 900、24 fps、约 73 秒，另有 SRT。
5. 检查金额样本、公开目录、视频音轨、下载文件和远端提交哈希。演示交易不是经营成绩。
