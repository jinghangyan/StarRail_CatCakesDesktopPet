# 桌宠猫猫糕 · 项目交接文档

> 给新会话的 AI/开发者：读完这份文档即可无缝接手。最后更新：2026-12-22

## 项目是什么

桌面宠物应用「桌宠猫猫糕」：29 只猫猫糕（崩坏：星穹铁道官方模型，3D 渲染）住在电脑桌面上，可点击互动（动作/轮廓流光/猫叫/说台词）、Shift+拖动旋转视角；支持联机——朋友间互发消息和「戳一戳」，对方桌宠会做出反应（像微信一样）。四端：macOS、Windows、Android、iOS（PWA 网页版）。

- GitHub 仓库：https://github.com/jinghangyan/StarRail_CatCakesDesktopPet （Public，gh-pages 分支托管网页版）
- 作者：@渊源远愿（B站 space.bilibili.com/291097096），QQ 群 537022910

## 技术栈

- 桌面端：Electron 33（无构建工具，纯 HTML/CSS/JS + CDN 加载 supabase-js）+ **Three.js r0.185.1（renderer/vendor/three/ 本地化）3D 渲染官方猫糕模型**
- 手机端：Flutter 3.44（Android APK + Web PWA），**仍是 2D**（v3.0.0 只做了桌面端 3D）
- 后端：Supabase 免费版（用户自建的私有项目，配置不在代码库里，由每个使用者在 App 内自行填写）
- 托管：GitHub Releases（安装包）+ GitHub Pages / Cloudflare Pages（网页版）
- 解包工具链：AnimeStudio（上游 master + 自维护补丁，见下）+ FBX2glTF，打成一个 Windows GUI exe 由有 PC 版星铁的朋友执行

## 目录结构（项目根：~/Projects/software/cat-pet）

```
cat-pet/
├── README.md                  # 项目说明（含版本号规则）
├── HANDOFF.md                 # 本文件
├── supabase/                  # 建表脚本 + 三段修复 SQL（用户已执行）
├── desktop/                   # Electron 桌面端
│   ├── main.js / preload.js   # 主进程（含 cake:// 协议、win:shape 异形窗口 IPC、单实例锁）
│   ├── renderer/
│   │   ├── index.html(宠物窗) social.html(联机窗) settings/login/picker/phrases/meows/about/tutorial/anims.html
│   │   ├── pet3d.js           # ★ 3D 渲染引擎（官方 toon shader、动作、包络取景，详见下文架构）
│   │   ├── vendor/three/      # three.module.min.js + GLTFLoader/SkeletonUtils 等（r0.185.1）
│   │   ├── models/            # cake.glb（官方基础模型）+ skin01~29.png（2048 皮肤）+ skinparams.json（变体参数）
│   │   ├── cakes/             # 2D·正视渲染图 webp（cake01~29，capture-front.py 冻结动画正视重截；picker 2D·正视缩略图 + 2D 兜底渲染）
│   │   ├── cakes-art/         # 2D·官方侧视立绘 webp（cake01~27，用户提供的 2.x 资产；cake28/29 无立绘自动回退正视图）
│   │   ├── cakes3d/           # 3D 渲染缩略图 webp（cake01~29，picker 的 3D 模式缩略图）
│   │   ├── meows/ assets/ schema.sql phrases.js names.js
│   │   └── cake.js / interact.js / supabase-client.js
│   ├── build/                 # icon.png 修复安装.command 安装说明.txt（打进 dmg）
│   └── dist/
├── mobile/                    # Flutter 手机端（2D 不变）
└── tools/
    ├── capture-front.py       # 2D·正视图重截（CDP 驱动 + pet3d.setAnimFrozen 冻结动画，--write 写入 renderer/cakes/）
    ├── extract-catcakes/      # ★ 解包工具（GUI exe：app/dist/猫猫糕提取工具.exe；run.bat/ps1 备用）
    │   └── app/               # Electron GUI（管线：分片并行建索引→侦查→两条导出→FBX2glTF→tar 打包）
    ├── animestudio-build/     # ★ AnimeStudio 上游 master(02994d5c) + 桌宠补丁的源码副本（发布工具链用）
    ├── reference/             # roster.md（官方名册）图鉴图×2 skin-mapping.md official-rendering.md extraction-notes.md
    ├── assetmap-ios/          # 本机 iOS 数据侦查产物（shard XML、all-names.txt、all-containers.txt、材质 dump）
    ├── dotnet/                # 本地 .NET 9 SDK（构建 AnimeStudio 用，不进 git）
    └── .venv/                 # Python 环境（Pillow 等，拼贴图/处理用）
```

## 当前版本与状态

- **v3.3.1 眼部与眨眼修复版（2026-12-22）**：修正 `.anim` 科学计数法解析、64/32 眼部顶点拆分和完整 207 轨 Blink/Default/CloseEye；开闭曲线 3 倍时长，独立闭眼停留 0.65s，总周期 1.1s。29 只闭合效果及 5 轮混合动作通过；真实 macOS 发布应用验证闭合保持和恢复睁眼。桌面 tag `v3.3.1`，Android 预览 tag `v3.3.1-preview.1`（3.3.1+37）。发布文件：`CatCakes-3.3.1-macOS-arm64.dmg` SHA-256 `292cf9a2ea1d2b36f18d9a857c39fe0d2fd9dfe8aca0e60221e273a902a8afb6`；`CatCakes-Setup-3.3.1-Windows-x64.exe` 为 `fac689120dcecc4fd7253f51f04372de91b872d7aa37b3faf12988cf730779f7`；`CatCakes-3.3.1-preview.1-Android.apk` 为 `2770f812e317b52c08957b5bba7ba47bdeb07700a80e3a783fb39008f30998f2`。
- **当前源码基线（2026-12-21，v3.3.0）**：用户要求后由 `99c8ed4` 将全部源码恢复到 `043bd5b`（v3.1.0 官方配件修复稳定版），再重接新功能；v3.3.0 源码/tag 为 `e0821cf`。桌面/手机 `pet3d.js`、模型和诊断实现与 `043bd5b` 完全一致，不带回后续 Blink、眼部 TRS 或四元数补丁。新功能：猫叫音量 0~100%（`soundVolume`，预设/自定义实时生效）、气泡显示时长 2~12 秒（`bubbleDuration`，点击/联机统一）、启动自动检查正式版（`autoCheckUpdate` 默认开，系统通知点击打开下载页）；保留气泡开关/大小、叫声开关、手动检查更新和 Windows 拖动修复。已实测设置持久化、音量、2 秒气泡消失、启动通知和最终 DMG；`flutter analyze`/测试/release 构建及 Android 41 资产核验通过。
- **v3.3.0 发布资产**：桌面 https://github.com/jinghangyan/StarRail_CatCakesDesktopPet/releases/tag/v3.3.0 ，Android https://github.com/jinghangyan/StarRail_CatCakesDesktopPet/releases/tag/v3.3.0-preview.1 。`CatCakes-3.3.0-macOS-arm64.dmg` SHA-256 `af4f883665d3206f1426fe76043d242d1c808dce51b6698ed8ef2b5b0be422e6`；`CatCakes-Setup-3.3.0-Windows-x64.exe` 为 `7f040f478bebf8daab7ac7fcc11219f122978bb809fdc26950c34246d6fd1b38`；`CatCakes-3.3.0-preview.1-Android.apk` 为 `83cee56fe8c9476f51dd65cbd4a381447cee6c2e2df441bbc58ab6852a05d74c`。Android=3.3.0+36，macOS/Windows ASAR 均确认包含新功能；三者 API 大小/SHA-256 与本地一致，latest stable=v3.3.0。
- 版本号规则：X 大功能 / Y 小功能 / Z 修 bug；tag 为 vX.Y.Z。**例外：手机端 3D 化完成前，手机端（2D 线）单独走 2.x 编号，落地后回归同号**（README 已注明）
- **项目根目录已迁至 ~/Projects/software/cat-pet，且已在 git 管理下**（main=源码、gh-pages=网页版、release/mobile-2.1.0=手机 2.1.0 发版分支）。推送/GitHub API 用钥匙串里存的 token（40 字符，git push 和 Releases API 均验证可用，不用再问用户要）
- 当前 Release：桌面端 latest 为 **v3.3.1**，Android 3D 预览为 **v3.3.1-preview.1**；手机 2D 稳定版 v2.1.0、网页版 gh-pages v2.1.0。v3.1.1~v3.2.3 仅作历史版本保留，其后续眼部实验性改动未进入当前源码。
- **手机端 3D 化进行中（BlueStacks 模拟器验收已过，待真机复核）**：WebView（官方 webview_flutter）内嵌桌面 pet3d.js 全套渲染，2D 保留兜底；`mobile/assets/pet3d/`（pet_mobile.html + pet_mobile_glue.js + models(webp 皮肤)/vendor），同步脚本 `tools/sync-pet3d-mobile.sh`（改桌面渲染器后必跑）；预览包在 ~/Desktop/内测/桌宠猫猫糕-3D预览版.apk。**BlueStacks（Android 13, adb 开关需在模拟器设置里手动开）CDP 实测全绿**：3D 渲染观感与桌面端一致（官方卡通渲染+描边+影子）、点按动作+台词气泡、拖动旋转+视角持久化、picker 换猫即时生效、balanced 档 30fps 限帧、webview DevTools（adb forward localabstract:webview_devtools_remote_<pid>）可用。**注意：之前的预览包是坏的**（pet3d 资产没打进去，猫不显示只有影子——根因见坑 31），2026-10-20 已重打好包覆盖内测目录同名文件，群里若发过旧包需重发。PWA/iOS 网页版仍 2D；小组件（v2.1.0 原生代码未动）在 BlueStacks 桌面无法验证（定制桌面不支持），待真机/卓易通用户实测
  - **2026-11-25 发布前收尾**：Android WebView DevTools 已改为仅 `kDebugMode` 构建开启，release 显式关闭（`pet3d_debug_android.dart`）；`flutter analyze`、`flutter test`、`flutter build apk --release` 全过。新 release APK 已覆盖 `~/Desktop/内测/桌宠猫猫糕-3D预览版.apk`（3.0.0+30，SHA-256 `40c4910bbe353f30d1ed91d91b308338036b26db885a7469639483262ef32ab2`）；已核对 41 个 3D 资产全部逐字节入包、29 张 WebP 皮肤齐全、含 Android v2 签名块。BlueStacks 当前无在线设备，本轮未重做交互验收；真机复核仍是正式发版前唯一人工阻断。
  - **2026-11-30 眼镜/眼罩 + 纯白的孩子眼部修复**：逆向官方模型/材质确认 `COLOR_0.r` 是部件位掩码（身体 1、右眼 2、左眼 4），按官方 `_ShowPartID` 机制为蜂蜜骰子设 `showPartID=1`、薄荷提拉咪设 `3`，粉色镜片和眼罩金纹均与官方图鉴一致，正/左右侧视 CDP 截图通过；两套正视缩略图已重截。纯白的孩子偶发睁不开眼已复现并修复：`DefaultEye` 是空剪辑，旧复位链路会留下半闭姿势，不能用于复位，`clearExpression()` 改为停止表情层并交还 StandBy；10 轮打盹/打断压力测试后双眼正常睁开。诊断采样新增 cake/exprClip/exprTime/exprHold/standby/frozen 状态。桌面与手机渲染器已同步，`flutter analyze`/测试/release 构建全过，41 个手机 3D 资产逐字节核验；新内测 APK 已覆盖 `~/Desktop/内测/桌宠猫猫糕-3D预览版.apk`，SHA-256 `933639399d2035d5b4ac6ab9d9eadfb2787dafd75a5a9eeb5d8f8bc0183568ab`。本轮未发 GitHub Release。
  - **2026-11-30 闭眼穿模后续修复**：用户截图指出纯白的孩子闭眼仍有横向眼球穿插。进一步查明当前 `cake.glb` 左右各 96 个瞳孔/高光顶点错误绑到 `Eyelid_All`，官方 Blink/Close01 实际缩放的是 `Eyelid_pupil`；已纠正 192 个顶点绑定。表情层不再使用双 AnimationMixer（rotation/scale 会被 StandBy 抢写），改为主 mixer 后直接采样官方轨道；0 秒 Close01 可持续保持，结束恢复每猫首次加载时缓存的官方睁眼基准，复用模型缓存也先复位。真实打盹入口 10 轮打断后完整睁眼，闭眼 4 秒无穿出；蜂蜜骰子/薄荷提拉咪及重复缓存截图无回归。截图脚本每张前清除临时表情，避免冻结随机眨眼。手机端已同步，analyze/测试/release 构建及 41 个资产核验通过；最新内测 APK SHA-256 `118aaf35d1cc7f1a4cc38b291dbcb23c5003c71d60a3433b329b003b8cfc2671`，仍未发 GitHub Release。
  - **2026-11-30 桌面端全面诊断系统**：`diag.js` 升级为事件+采样双链路，记录模型/皮肤/动画加载与三角形统计、换猫缓存、动作开始/结束、表情开始/结束原因、视角、显示模式、WebGL、页面生命周期、网络状态、console/error/unhandledrejection；主进程补充配置脱敏变更、did-fail-load、render-process-gone、unresponsive、child-process-gone、uncaughtExceptionMonitor。每 15 秒记录 fps/JS 堆/GL/性能档/动作/表情/待机状态。`diag.log`/`debug-shape.log` 最多约 1MB，超量真正保留尾部（修复旧 truncate 实际保留开头的问题）。导出包含 CPU/内存/进程 uptime/多屏 DPI 与 workArea，config 递归剔除服务器、账号、聊天、自定义名称/台词/叫声，日志再脱敏 URL/email/token。已实测原生导出、伪造隐私零泄漏、尾部轮换和事件落盘，自检数据已清理。手机渲染器已同步并通过 analyze/测试/release 构建及 41 资产核验；最新内测 APK SHA-256 `292784d2ee235c97bd736ceb159677bfba9cdb283936e2eb0bb95574e12ef167`，未发 GitHub Release。
- **GitHub Issues 监听**：cron 任务每周一 9:57 检查（水位线 /tmp/cat-pet-issue-watch.txt），只在本会话存活时有效；新会话如需继续，按 HANDOFF 这段重挂即可
- 内测包统一在 ~/Desktop/内测/；**bug 反馈在新会话修**
- 桌面端 3D 化已完成的部分：
  - **官方模型+皮肤**：1 个基础模型 GLB（95 节点骨架）+ 29 只皮肤（cake01~27 官方名册 + cake28/29 两只新猫待用户命名）。皮肤编号映射在 `tools/reference/skin-mapping.md`（含用户实机修正的 4 处连环错位：蓝莓罐子→23、白桃布丁→24、蝶豆花慕斯→28、藤萝饼→05）
  - **官方动画**（models/anims/ + anims.json）：StandBy 常驻待机循环、Blink 自动眨眼（emo 剪辑转换）、点击动作映射 Roar01AS/BS/Loop/Talk01（交叉淡入淡出）；资产来自管线 v6（AnimationClip int16 修复）
  - **官方渲染复刻**（`tools/reference/official-rendering.md` 有完整规格）：NdotL 0.5 硬阶跃卡通阴影 + 暗部乘变体 shadowColor + 常时描边（inverted hull，变体 outlineColor）；全 gamma 管线；主光带角度 (0.55,0.75,0.5)；用户可调的调色（gradeSat 默认 1.25 / gradeGamma 默认 1.22）；**无 rim 无高光**（用户要求像游戏一样干净）
  - **窗口架构**：canvas 铺满窗口 + 相机 fit 世界坐标静态包络（computeEnvelope 角点法）+ 窗口=包络冻结（动作/旋转期间不变形不抖动）；别再走「DOM 偏移+CSS scale+setBounds」多层坐标链（血泪坑 16）
  - **交互**：点击动作 5 种 + 待机 4 种（程序化）、Shift+拖动旋转（viewYaw/viewPitch 持久化）、双击复位、轮廓流光（Fresnel 壳）、raycast 命中穿透
  - **设置页**（380×640）：显示模式三选一（renderMode：`3d` 官方模型实时渲染 / `2d` 正视渲染图 / `2d-art` 官方侧视立绘，可逆）、视角滑块小节、3D 显示调色滑块；右键菜单有视角操作提示灰字
  - **2D 双图源**（2026-09-11，内测反馈「2D 没用用户给的 webp」）：`cakes-art/` = 用户提供的官方侧视立绘 27 只（源自 mobile/assets/cakes，编号与 names.js 名册 1:1）；`cakes/` = `tools/capture-front.py` 重截的正视渲染图 29 只（viewYaw/Pitch=0 + `pet3d.setAnimFrozen(true)` 冻结 StandBy 第 0 帧，姿态统一不眨眼）。cake.js 按 renderMode 选目录、onerror 一次性回退（cake28/29 无立绘→正视图）、prefs 变化热切；picker 缩略图三模式各自主源+兜底
  - **picker**：数据驱动（从 skinparams.json 推导猫数）、缩略图按 renderMode 三套（cakes-art/ vs cakes/ vs cakes3d/，互兜底）
  - 主进程新增：cake:// 协议（fetch 模型/皮肤参数）、win:shape IPC、单实例锁
- 待办（按优先级）：
  1. ~~等同学跑最后一遍解包~~ ✅ **已完成（2026-09-10）**：第二包（tools/import5/）拿到全部 5 个官方动画（StandBy 2.77s / Roar01AS 1.10s / Roar01BS 0.23s / Roar01Loop 1.70s / Talk01 2.90s，全部驱动 68 个眼睑关节）+ emo .anim 剪辑组（含 Blink）。AnimationClip 解析 bug（int16 索引）已修复并打进管线 v6
  2. ✅ **官方动画已接入 pet3d.js 并 CDP 验收（2026-09-10）**：
     - 资产已就位：`models/anims/ruanmadecake-anims.glb`（5 剪辑动画库，源自主 art prefab）+ `models/anims/blink.json`（emo 眨眼剪辑）+ `models/anims.json` 清单（支持 `文件.glb#剪辑名` 和 `.json` 两种来源；.json 走 `THREE.AnimationClip.parse`）
     - StandBy 常驻打底循环、Blink 每 3~7 秒自动播（截图验收眼全闭/睁开正常）、点击动作映射 Roar/Talk（交叉淡入淡出）、hitTest/包络无回归
     - main.js 的 cake:// 协议已支持 models/ 子目录（原来 basename 会拍扁 anims/）
     - `tools/anim2clip.py`：.anim (Unity YAML) → THREE clip JSON 转换器。路径哈希 = zlib.crc32（**全部后缀变体**暴破：emo 剪辑相对 joint_face 扎根、动作剪辑相对 prefab 根；明文路径直接透传）。8 个剪辑已转完
     - 配件挂载骨架保留但预期用不上（配件纯贴图）；cake-full.glb 机制保留（art prefab 无网格，暂时用不到）
  3. ✅ **全部表情/动作剪辑接入完成（2026-09-10 晚，管线 v8 产物验收全绿）**：
     - ✅ 已实现并 CDP 验收：Roar 三段连播（act-wiggle = AS→Loop→BS）、Talk01（act-tilt + 收到文字消息）、**表情层**（独立 exprMixer 后 update 覆写眼睑：CloseEye 眯眼保持 / DefaultEye 复位 / Blink 挪到表情层）、idle-curl 打盹闭眼、程序化腾空叠加（spec.proc）、`pet3d.play()` 返回 bool + `hasClip()` 供接线方降级
     - ✅ **动作源互斥轮换（用户反馈「待机像海绵」后定的规则）**：同一时刻只用一个动作源——程序化动作（含待机/duang/spin）启动时 StandBy 淡出、播完淡回（startProc/resumeStandby/chainRunning 门控）；官方剪辑连播同理。不再骨架+程序双层叠加
     - ✅ **管线 v8 产物验收**：主 art prefab GLB（2.58MB）烘出 **26 个剪辑全齐**（5 主动画 + Jump/Landing/Hit/Falldown/Move/MoveAS + emo 组 Blink/Close01_Eye/Default_Eye 等），四元数零坏 key、全部轨道目标匹配 cake.glb、无 root motion 甩飞。anims.json 14 个 key 全部指向 GLB（.anim 转换的 .json 已全部删除弃用——AnimeStudio 的 YAML 路径 muscle 重建数据损坏不可救）；art prefab 网格靠依赖解析在 cakerace 副本里带上了 Body（主 prefab 那份还是 Animator 路径产物所以没网格，但桌宠什么都不缺——cake.glb 本来就有全骨架+Body）
     - ✅ 全部功能 CDP 截图验收：戳一戳（Hit 后仰+眯眼笑）、act-hop（Jump+Landing+hop-lift 纯升空叠加，腾空翻转明显）、拖动走路（MoveAS→Move 循环，松手回待机）；（Falldown 摔倒剪辑平视角度脸埋地里观感不对，用户实机否决，已从待机池/设置页/manifest 撤出）、GLB 版眨眼/眯眼/复位
     - 转换器 `tools/anim2clip.py` 已带：全后缀 CRC32 路径暴破、明文路径透传、坐标系转换（**position = (-x/100, y/100, z/100)，quaternion = (x,-y,-z,w) X 镜像共轭**——与 cake.glb bind 值实测校准）、坏四元数 key 过滤。只有数据干净的剪辑可用它
     - 📋 剪辑到齐后的接线（代码已就绪，manifest 加 key 即激活）：戳一戳 → Hit+眯眼笑 2.5s（supabase-client.js，已带 cakeAction 降级）；拖动窗口 → MoveAS→Move 循环（pet3d.dragStart/dragEnd，interact.js 已接）；待机池 idle-fall → Falldown（cake.js 已带 hasClip 门控）；act-hop → Jump+Landing+程序化腾空
     - ✅ **动作设置页 anims.html**（托盘菜单「动作设置」，560×500）：待机/点击两列，每动作小开关+预览按钮（点一下立即做一次）。开关存 config.enabledActions/enabledIdles，cake.js 随机池按池过滤（空池回全开）；预览走 `anim:preview` IPC 转发宠物窗。3D 专属的「摔一跤」带 3D 标（2D/剪辑缺失时自动不出现在池里）
  4. ~~**v3.0.0 发版**~~ ✅ **已发布（2026-10-15）**：
     - **桌面端 v3.0.0** Release 已上线（dmg+exe 已传）；**手机端 v2.1.0** 单独 Release（2D 线从此独立编号，3D 化落地后回归同号，README 已注明）；tag v3.0.0 @基线提交、v2.1.0 @release/mobile-2.1.0 分支
     - **git 基建已就绪**：~/Projects/software/cat-pet 已 init 并推 GitHub（main=源码，替换了原先误传的 web 构建产物；gh-pages 仍是网页版部署分支，已推 v2.1.0 网页版并实测 200）。推送凭证用钥匙串里存的（40 字符 token，git push 和 Releases API 都验证可用）
     - 手机端 v2.1.0 从 `release/mobile-2.1.0` 分支（基线提交+版本号 bump）构建，与主线 3D 开发隔离
     - 内测包仍在 ~/Desktop/内测/（含 网页版-cloudflare-2.1.0.zip，Cloudflare 部署由用户手动传）
     - **已修待验证清单（同学 Windows + 用户 Mac）**：① 缩放屏窗口坐标链（内容坐标系锚定+resize 钉回+主进程光标闭环）② 右键后拖别的窗猫跟着动（手势门禁+看门狗）③ 内存 2.5GB（校准风暴副产品，校准已拆）④ 转圈+吼叫叠播（chainGen 代际+isRunning 守卫；同学后来说看错但隐患真实）⑤ 长按拖静止后一直跳（dragPulse 350ms 超时停走路）⑥ 气泡盖脑袋（改静态包络顶部锚点）⑦ 连预览打盹不闭眼（setExpression 必须在 play 之后，否则被旧动作的 clearExpression 清掉）⑧ phrases 页选不出 cake28/29（改 skinparams 数据驱动）⑨ picker 3D 缩略图角度乱（cakes3d 已用 capture-front.py 重截）⑩ 动作全关回全开（空数组现在=全关，anims.html/cake.js 同步）⑪ **待诊断**：任务管理器聚焦时猫不可交互（日志已备，复现后发 debug-shape.log）⑫ about 页版本号忘升（已改 v3.0.0，2026-09-22）⑬ **i7-2700K 用户 CPU 占用高（2026-09-22 已修）**：老核显走 SwiftShader 软渲染是病根（见坑 28）——pet3d 新增 detectSoftGL 探测 + perfMode 五档（auto/saver/balanced/high/custom，auto 在软渲染机自动落 saver：SSAA 1.0+限 20fps，负载降约 6~7 倍；设置页每档写明清晰度倍率+帧率；custom 档给清晰度 0.5~2.0× + 帧率 15~60 两个滑块，存 perfCustomSSAA/perfCustomFPS；CDP 实测限帧 20.0/30.0/15.0 fps 整、prefs 实时切换生效、2D 模式下置灰）+ 设置页「强制 GPU 渲染（实验）」开关（forceGpu → 主进程启动时 ignore-gpu-blocklist，重启生效，独显被误伤时能救回硬渲；debugInfo() 带 glRenderer/softGL/effMode 让用户发截图即可确诊）⑭ **诊断日志开关+一键导出（2026-09-22）**：设置页「记录诊断数据」（config.diagLog，renderer/diag.js 采集：未捕获错误/unhandledrejection、GL 基线、每 15s 真实帧率+JS 堆内存采样，主进程写 userData/diag.log，开关热切换不用重启）+「导出诊断包」（diag:export IPC：环境信息+config 脱敏（supabaseUrl/anonKey/email 等键名正则剔除，已实测零泄漏）+diag.log+debug-shape.log 合成单个 txt，showSaveDialog 存桌面）。用户工作流：有 bug 开开关→复现→导出发作者→关开关。⑮ **昵称撞车提示张冠李戴（2026-09-24 已修）**：手机端 errors.dart 把所有 duplicate key 都翻成「已经添加过了」——改用户名撞到唯一约束时也这么说；已按约束名区分（username→「这个用户名已经被占用了，换一个吧」），桌面端 social.html 同款修复（原来直接显示英文 PG 错误原文）。⑯ **网页版服务器页提示「重启 App」（2026-09-24 已修，黎昼反馈）**：server_page/tutorial_page 的生效提示按 kIsWeb 分流（网页→「刷新页面后生效」）⑰ **托柄缩放随机位移 + 缩放屏边缘停靠失效（2026-10-15 已修，Windows 150% 缩放实测日志确诊，发 v3.0.1）**：病根是 DPI 取整不收拢——setContentSize(600,625) 在 150% 屏只能落 626/628（937.5 物理像素取整），渲染进程守卫（±2px）永远不过 → 每帧重发 shape 风暴；每次重锚定又读到异步 resize 的半落地值，底边锚点 +2/帧蠕变（随机位移）；且 win:shape 钳制（内容区全收进）与 drag-move 钳制（外框 40px 悬边）两套规则在屏幕边缘互拍（边缘停不下来/抖动）。修复三件套：win:shape 尺寸≈当前（±2）直接幂等短路（位置都不碰）；渲染进程采纳主进程 ack 的落地尺寸作收敛判据（shapeSettled）；drag-move 改与 win:shape 完全同一套「内容区收进 workArea」钳制（fdx/fdy 外框偏移换算）。本机 CDP 实测：resize 单次落地零风暴、重复 resize 幂等静默、拖动位移精确 +100,+60。⑱ **3D 拖动猫变大+位移 & 覆盖物不缩放（2026-10-17 已修，发 v3.0.2）**：Win11 高缩放下透明无边框窗被反复 SetWindowPos 会让 DWM 逐次累积隐形边距（诊断日志实锤：按住不动 4 秒窗口 +152x+138，402x282→442x320→594x458 连涨），窗口静默变大 → resize 事件 → fitCamera 把猫同步放大 + win:shape 重锚定把猫拍走。修复：drag-move 同位置去重不重复 setPosition（主因掐断）；3D 的 resize 监听在拖动中（draggingMove）完全不响应，dragEnd 统一 settle 一次（updateBuffer+fitCamera+layout 把窗口贴回包络）；气泡/提示/托柄按 `--ui-k = petSize/240` 跟随缩放（layout() 写 CSS 变量，2D 的 transform scale 体系不受影响）。2D 托柄缩放的瞬间小位移是底边锚定的固有滑动（锚点语义正确），用户已降级不处理。以上 Windows 专属表现待同学实机复核
  5. ~~手机端同步（名称/新猫）~~ ✅ **已完成（2026-09-24，见上）**；**安卓桌面小组件 ✅（2026-10-12）**：纯原生 Kotlin（CakeWidgetProvider），零插件零 Flutter 引擎参与——点猫挤压弹跳三段帧（Matrix scaleY 0.8→1.12→1.0，Handler 链 150/250ms）+ 随机台词 3 秒后回猫名；猫图直接读 APK 内 `flutter_assets/assets/cakes/`（webp，零重复打包）；数据走 FlutterSharedPreferences（flutter.cake / flutter.widgetName / flutter.widgetPhrases，由 lib/widget_sync.dart 在换猫/载入/改名时写入）；MainActivity 有 `catpet/widget` MethodChannel（refresh → 发 APPWIDGET_UPDATE）。**卓易通（华为纯血鸿蒙容器）大概率加不了小组件**（容器内 App 无法向鸿蒙桌面注册 AppWidget），等用户实测反馈。手机端 3D 化（已定路线：WebView 复用 pet3d.js）/ 安卓悬浮窗活猫——单独排期（v4.0.0 级）
  6. 白桃布丁等新猫名称由用户在 App 内自行命名
  7. **UI Liquid Glass 提上日程但暂不做**（用户 2026-12-21 明确）：先完成模型/动画与现存 bug 修复，之后再单独评估和实现 Liquid Glass，当前不改 UI。
  8. **动作自定义后续功能**：增加用户可调的动作速度（不只是 Blink）；进一步支持用户自定义动作/编排。先修完眼部错位和 Blink 节奏，再设计统一接口，避免各动作各自硬编码速度。

## 解包工具链（给新会话的完整上下文）

**为什么需要它**：官方模型/贴图/动画来自游戏资产解包（用户知情承担 DMCA 风险）。Mac 本机不能做 FBX 导出（AnimeStudio 的 FBX 库是 Windows 原生），所以打成一个 Windows exe 让有 PC 版星铁的朋友跑。

**当前版本**：管线 v7 = 上游 master + 7 个自维护补丁。源码在 `tools/animestudio-build/`（改完 `dotnet publish AnimeStudio.CLI -c Release -f net9.0-windows -r win-x64 --self-contained false`，产物拷进 `app/tools/animestudio/AnimeStudio-patched/`，native 库发布包自带），然后 `cd tools/extract-catcakes/app && electron-builder --win --x64`（镜像环境变量见构建命令节）。

**补丁清单**（移植/升级上游时必须重打）：
1. `AssetsHelper.cs` SanitizeXml：资产名非法字符会废掉整个 XML 索引（流式+内存路径全部写出点都包了）
2. `GameObject.cs` HasMesh visited-set 断环（猫糕 art prefab 子节点成环必栈溢出）
3. `Program.cs`：`--types` 带 GameObject 时不再压制 Animator 导出
4. `Exporter.cs`/`Studio.cs`：导出 GameObject/Animator 时显式注入匹配的 AnimationClip（猫糕 prefab 的 Animator 不引用 controller）
5. csproj 去 RuntimeIdentifier win-x64 硬编码（本机测试需要便携 dll）
6. `AnimationClip.cs`：SR/ZZZ 的 `ClipMuscleConstant.m_IndexArray` 恒按 int16 读（上游 typetree 哈希白名单漏了当前 SR 版本，按 int32 读全字段错位；另 `CLI/Studio.cs` 容器遍历越界防御）
7. `CLI/Program.cs`/`Studio.cs`/`Exporter.cs`：跨 block 剪辑预收集注入（补丁 4 原来只注入与 Animator 同 block 的剪辑，Jump/Hit/Move 等在 animation/*.fbx 所在 block 全漏；改为导出前先预收集全部候选 block 的剪辑累积去重，并加 `injected N clips, baked M animations` 验收日志）
8. `CLI/CommandLine.cs`/`Program.cs`/`Exporter.cs` + `AssetsHelper.cs`/`AssetsManager.cs`：跨 block 依赖解析进 CLI——新选项 `--build_cabmap <bin>`（一次性建 CAB 依赖索引，建完即退）和 `--resolve_dependencies <bin>`（导出时加载并启用 ResolveDependencies）。art prefab 的 Body 网格是跨 block 外部引用，不开就 "has no mesh, skipping"。bin 烙了建图目录（BaseFolder），导出输入目录必须相同；游戏大更新后删 bin 重建。附送诊断：丢网格时打 `unresolved mesh -> <CAB> externalLoaded=… headerPresent=…` 区分死因；CABMap 已加载时跳过 externals 扫盘兜底（原来每 block 递归扫盘分钟级白等）
9. `AnimatorController.cs`：补回上游构造时丢弃的 `m_Controller`，JSON 现在包含完整 StateMachine/Layer/Transition，不再只有 m_TOS 和剪辑列表。
10. `CLI/Program.cs` + `AssetsManager.cs` + `TypeFlags.cs` + `Shader.cs`：`--types` 先清空默认类型，未选对象不再实例化；`Raw/Dump` 可用 RawShader 按 PathID 导出原始字节，绕过 iOS SerializedShader EndOfStream。按 Source 导出可跳过 AssetBundle 全量解析；Dump 若无 TypeTree 仍可能跳过，Raw 已验证可用。

**管线知识**（都踩过真机）：建索引必须 `--map_type XML`（JSON 内存全量会 OOM）；导出 `--map_op Load,AssetMap`（单 Load 会全量重扫）；`--types` 会吞位置参数；分片并行建索引要把分片目录建在游戏所在卷（硬链接同卷）+ 每分片独立工具副本（CNKeys.json 启动写锁竞争）；`--names` 文件路径转正斜杠；zip 用 tar.exe（Compress-Archive 超 260 字符炸）；GUI exe 打包双目标 zip+portable（portable 自解压到 %TEMP% 有概率缺 ffmpeg.dll——杀软/残留锁争抢，zip 解压一次免此坑，优先发 zip）；导出 FBX 清单在转换前必须刷新；断点续跑用 PIPELINE_VERSION 指纹（改管线 +1 强制重导）；**两套索引**：AssetMap（XML，分片并行 ~1.4h）按资产名筛选，CAB map（`--build_cabmap`，几分钟，work\sr_cabs.bin）做跨 block 依赖解析——游戏更新后两个都要重建；依赖解析只给 pass 1（GameObject）开，pass 2（动画）开了纯拖慢；依赖闭包是传递的（prefab→model→材质→贴图），pass 1 会因此从 ~1 分钟涨到 10~30 分钟量级，属预期。

**资产命名**：猫糕 = `RuanMadeCake`（阮梅造物），容器 `assets/asbres/characters/npc/special/ruanmadecake/`。1 基础模型 + 40 材质变体（00~39）+ 皮肤贴图（00/01 双贴图调色系统，03+ 单贴图烘焙）+ Decal1~4 配件贴图 + 动画（StandBy/Roar01AS/BS/Loop/Talk01 + emo 表情剪辑在 `emotion*/` 容器）。干扰项 RuanMadeShaoMai（烧麦）勿导。4.2 活动代号 CakeCatch（UI 资产），1.6 老活动代号 CakeRace。配件（墨镜/帽子）纯画在身体贴图 UV 区域（无独立网格）；表情靠眼睑骨骼+emo 剪辑（无 Face 网格，09-10 已纠错）。**细节全在 `tools/reference/extraction-notes.md`**。

**iOS 数据（本机 `~/Library/Containers/com.miHoYo.hkrpg/`）**：只能做侦查（资产名/容器/材质参数），深度解析会 EndOfStream（上游 master 也救不了 iOS 封装差异）；正式导出走 PC 版。

## 构建/打包命令（重要：含国内镜像和 Java 版本坑）

```bash
# 桌面端（Electron）
export PATH="/opt/homebrew/bin:$PATH"
cd ~/Projects/software/cat-pet/desktop
npm start                    # 开发调试
ELECTRON_MIRROR="https://npmmirror.com/mirrors/electron/" \
ELECTRON_BUILDER_BINARIES_MIRROR="https://npmmirror.com/mirrors/electron-builder-binaries/" \
CSC_IDENTITY_AUTO_DISCOVERY=false npm run build:mac   # dmg+zip（见下方 dmg 重打包说明）
CSC_IDENTITY_AUTO_DISCOVERY=false npm run build:win   # 即 electron-builder --win --x64

# dmg 需要手动重打包以注入修复脚本（build:mac 完成后）：
STAGE=$(mktemp -d) && cp -R "dist/mac-arm64/桌宠猫猫糕.app" "$STAGE/" \
  && cp build/修复安装.command build/安装说明.txt "$STAGE/" \
  && ln -s /Applications "$STAGE/应用程序" \
  && hdiutil create -volname "桌宠猫猫糕 <版本>" -srcfolder "$STAGE" -ov -format UDZO "dist/桌宠猫猫糕-<版本>-arm64.dmg"

# 内测包统一放 ~/Desktop/内测/（2026-09-14 起，用户要求）：dmg + exe 构建完拷过去

# 手机端（Flutter）
export JAVA_HOME=/opt/homebrew/opt/openjdk@21   # 必须用 21，openjdk26 太新 Gradle 不认
cd ~/Projects/software/cat-pet/mobile
flutter build apk --release                                      # Android
flutter build web --release                                      # Cloudflare/根路径版 → build/web
flutter build web --release --base-href=/StarRail_CatCakesDesktopPet/   # GitHub Pages 子路径版
# 打 zip 时注意：cd build/web && zip -qr ../web-root.zip .（不要多包一层 web/ 目录！）

# 解包 GUI exe（Windows 交叉打包）
cd ~/Projects/software/cat-pet/tools/extract-catcakes/app
ELECTRON_MIRROR="https://npmmirror.com/mirrors/electron/" \
ELECTRON_BUILDER_BINARIES_MIRROR="https://npmmirror.com/mirrors/electron-builder-binaries/" \
CSC_IDENTITY_AUTO_DISCOVERY=false npx electron-builder --win --x64   # → dist/猫猫糕提取工具.exe

# AnimeStudio 工具链重建（改补丁后）
export DOTNET_ROOT=~/Projects/software/cat-pet/tools/dotnet PATH=~/Projects/software/cat-pet/tools/dotnet:$PATH
cd ~/Projects/software/cat-pet/tools/animestudio-build
dotnet build AnimeStudio.CLI -c Release -f net9.0        # 本机测试（便携 dll 可直接 dotnet 跑）
dotnet publish AnimeStudio.CLI -c Release -f net9.0-windows -r win-x64 --self-contained false -o /tmp/as-win
cp -R /tmp/as-win/* ~/Projects/software/cat-pet/tools/extract-catcakes/app/tools/animestudio/AnimeStudio-patched/
```

## 测试/调试手段（本机实测有效的姿势）

- **CDP 驱动 Electron**：`npm start -- --enable-logging --remote-debugging-port=9222`，websocket 连接带 `suppress_origin=True`（python websocket-client）；渲染进程 console 进 stderr；`pet3d.debugInfo()`/`pet3d.getViewAngle()`/`pet3d.setAnimFrozen(v)`（截图冻结动画）等调试接口可用
- **调试钩子**：`OPEN_ANIMS=1` / `OPEN_SETTINGS=1` 环境变量启动即开对应设置页（main.js whenReady 里）；子窗口 CDP 截图若超时，先 `osascript -e 'tell application "Electron" to activate'` 激活再 `Page.bringToFront`
- **真实帧率测量**：`debugInfo().frameCount` 两次采样差÷间隔 = 实际渲染 fps（验证限帧；rAF 本身永远满帧跑，空转不算）
- **真光标测试**：主进程跟光标的链路要用 `Quartz.CGWarpMouseCursorPosition` 挪真光标（pyobjc，tools/.venv 已装）配合 CDP 注事件；纯 CDP 合成事件不挪 OS 光标
- **坐标排障日志**：win:shape 全链路 + 拖动/拉伸光标 + 穿透切换 + mousedown 门禁 + hide/show 都写 `userData/debug-shape.log`（渲染进程走 `debug:log` IPC）；主进程还有 `debug:toggle-pet` 隐藏/显示钩子（preload `togglePet()`）
- **截图验收**：CDP `Page.captureScreenshot` + ReadMediaFile 自检；picker 等子窗口可 `Page.navigate` 直接导航到对应 html
- **性能/真实性**：真实鼠标链路用 CDP `Input.dispatchMouseEvent`（modifiers=8 是 Shift）；窗口 bounds 用主进程侧记录验证
- Python 环境：tools/.venv（Pillow、websocket-client）； pip 用清华镜像
- 本机网络：jsdelivr 被代理拦（SSL 自签）走 npmmirror；github raw/api 可直连但慢；nightly.link 只支持 GET 不支持 HEAD

## 踩过的坑（新会话别再踩）

1. **Android release 必须显式声明 INTERNET 权限**（已加在 main/AndroidManifest.xml）
2. **Supabase RLS 自引用递归**：必须用 `is_group_member()` security definer 函数（schema.sql 已是修复版）
3. **Supabase 新版项目默认开 Realtime Authorization**：客户端改为公共频道 + 轮询兜底（桌面宠物窗 5s、桌面聊天 3s、手机聊天 3s、手机全局通知 6s）
4. **Electron 不支持 window.prompt()**：改名/邀请用内嵌输入条（social.html inlinePrompt）
5. **Electron 透明窗口**：鼠标穿透 setIgnoreMouseEvents(true,{forward:true}) + 悬停命中检测；2D 模式缩放用容器 transform: scale（zoom 在 Windows 上有 bug）
6. **file:// 下 fetch 本地文件失败**：schema.sql 由主进程 IPC 提供（schema:get）
7. **file:// 跨目录播放音频被拦**：自定义叫声走 meow:// 自定义协议
8. **file_picker 要 compileSdk 36 + coreLibraryDesugaring**（flutter_local_notifications）
9. **Flutter Web 中文豆腐块**：已内置 AppFont.otf 精简字体。新增 UI 文案若用了新汉字，重新生成字体子集：
   `pyftsubset /tmp/NotoSansCJKsc-Regular.otf --text-file=<字符集> --output-file=assets/AppFont.otf --layout-features='*'`
10. **Gradle 只认 Java 21**：/opt/homebrew/opt/openjdk@21
11. **网页上传 GitHub 有总大小限制**：用 git 推送 gh-pages 分支
12. **macOS 未签名 App「已损坏」**：xattr -cr 解决，dmg 里带 修复安装.command
13. **Electron file:// 下 fetch 自定义协议要额外权限**：registerSchemesAsPrivileged 必须加 `standard:true, supportFetchAPI:true, stream:true`（meow:// 只喂 <audio> 不需要；GLTFLoader 走 fetch 需要）
14. **three.js 发光壳别在 traverse 回调里 add 子节点**：会壳套壳无限递归，先收集 mesh 再统一 add
15. **本机代理会拦 jsdelivr**（SSL 自签）：npm 包资源走 npmmirror tgz；**Steam++ 开启时 Apple Git 推 GitHub 会报 SSL self-signed（SecureTransport 不认它的证书链）——用 `GIT_SSL_BACKEND=openssl git push` 绕过（curl/openssl 路径是通的）**
16. **桌宠 3D 定位别用「DOM 偏移 + CSS scale + setBounds」多层坐标链**（连续 4 轮修不好的血泪）：正确架构是 **canvas 铺满窗口 + 相机 fit 世界坐标包络 + 窗口=包络尺寸冻结**（pet3d.js computeEnvelope 角点法/fitCamera/layout）。2D 兜底模式仍走旧 scale 体系，applyZoom 按 pet3dOn() 分流
17. **macOS setBounds 同改 y+height 会吞 y**：拆 setPosition + setSize；invoke 后立即 getBounds 返回 stale 值
18. **AnimeStudio 的坑一箩筐**：GameObject 导出要 HasModel()（无网格跳过）；`--types` 会吞位置参数；GameObject/Animator 同列时 Animator 被压制（已补丁解除）；剪辑要显式注入（已补丁）；FilterValidator 会把文件路径当正则（新版 System.CommandLine，上游 master 已修）；详见上方「补丁清单」
19. **iOS 端 .block 不能做深度解析**：侦查可以，完整解析 EndOfStream（iOS 专属封装差异，上游 master 也一样）。模型/动画/配件导出必须走 PC 版数据
20. **依赖混装会 TypeLoadException**：换工具链就整套换（同一次构建保证版本一致），别只换个别 DLL；CI nightly 产物有保留期会过期
21. **宠物窗 webPreferences 必须 backgroundThrottling:false**：设置/联机等其它窗口聚焦或盖住宠物窗时 Chromium 把它的 rAF 节流成慢动作（dt 钳制 0.1s 后动画变慢放，「卡住→抽搐」观感）。桌宠常驻必须关节流
22. **AnimationMixer 总权重 <1 时往绑定姿势填**：一次性剪辑播完直接 stop()，骨骼瞬间回落 bind pose 闪一下（「抽搐」）。收尾要 clampWhenFinished 定格末帧 + 与 StandBy 交叉淡出再 stop（playChain 已这么干）
23. **index.html 的 supabase-js 必须带 async**：jsdelivr 被代理拦时可能不是快速失败而是挂起，经典 script 会阻塞 defer 队列里的 pet3d.js 模块 → 整只猫不出现（supabase-client.js 连接时自检 window.supabase，async 安全）。同理别给宠物窗加任何会挂起的同步外链脚本
24. **窗口几何只走内容坐标系，别碰 getBounds 做相对叠加**（同学 Windows 150% 缩放实测：getBounds 混入 DWM 隐形边框且随焦点漂移 +2→+32/+30，任何基于它的校准/补偿都会把垃圾放大成失控，窗口两分钟走到右下角）：win:shape 只收目标内容尺寸 {w,h}（CSS px），主进程 getContentBounds/setContentSize 定尺寸 + setPosition 加内容位移差（同坐标系差值，边框项自动抵消），底边中心锚定幂等；拖动/拉伸只发信号，位移主进程 screen.getCursorScreenPoint 闭环；**别再造「单位自校准」机制**（两版校准都死在测量值本身不稳定上）；全链路日志在 `userData/debug-shape.log`（渲染进程走 `debug:log` IPC），Windows 排障让同学发这个文件
25. **win:shape 要幂等**：layout() 曾用 innerWidth/innerHeight（当前真实尺寸）算偏移，窗口未落地前连发把同一偏移叠加两遍（2d↔3d 每切一次下移一段）；现在的锚定语义天然幂等（同尺寸同锚点=同结果），别再回到「相对偏移」语义
26. **手势状态要防「丢 mouseup」**：右键菜单模态吞 mouseup、窗口从光标下滑走、其它窗叠盖，都会把 dragging/resizing 卡住（僵尸手势：猫跟光标满屏跑/反复触发 resize 风暴）——mousedown 门禁（必须命中猫本体才开拖）+ blur/contextmenu 复位 + **mousemove 看门狗（e.buttons===0 时强制 resetGesture）**；验收用 `window.__interactDebug()` 看手势状态
27. **CDP 合成事件不挪 OS 光标**：主进程跟光标的拖动/拉伸要用 `Quartz.CGWarpMouseCursorPosition`（pyobjc，tools/.venv 已装）同步挪真光标配合 CDP 注事件，否则测的是错的链路
28. **老核显（HD 3000 等）被 Chromium 拉黑走 SwiftShader 软渲染**：3D 常驻满帧渲染全靠 CPU 作画，占用直接爆炸（i7-2700K 用户实测）。兜底三件套：detectSoftGL() 探测（probe 上下文读 WEBGL_debug_renderer_info，匹配 swiftshader/llvmpipe/software/ANGLE (Google)）→ perfMode 性能模式（auto 软渲染自动落 saver：SSAA 1.0 + 限 20fps；**antialias 是 WebGL 上下文创建参数，只能 init 时按 softGL 决策，运行时改不了**）→ 「强制 GPU 渲染」实验开关（ignore-gpu-blocklist 必须 app ready 前 appendSwitch，所以改完要重启）。debugInfo().glRenderer 是远程确诊的关键证据
29. **Flutter asset 原生侧可读**：APK 里真实路径是 `flutter_assets/` + pubspec 声明路径（如 `flutter_assets/assets/cakes/cake01.webp`），Kotlin `context.assets.open` 直接读，webview 外复用图片不用重复打包进 res
30. **RemoteViews 小组件做不了真动画**：没有 rAF/属性动画，点击反应的极限是「帧替换」——Kotlin 侧 Matrix 缩放生成挤压/拉伸 Bitmap + Handler 链切帧；数据别走网络，读 FlutterSharedPreferences（Flutter 写入的键带 `flutter.` 前缀）
31. **Flutter 资产目录声明在该版本不递归子目录**：pubspec `assets/pet3d/` 只打包顶层文件（models/、vendor/ 全部漏掉，APK 里只有 3 个顶层文件，3D 页因此猫不显示只剩影子）。子目录必须逐级显式声明（`- assets/pet3d/models/` 等）。验收资产类 bug 先 `unzip -l` 数文件，别看构建成功就信
32. **Android WebView 的 file:// 按 CORS 拦 ES module**：pet3d.js 是 module，file:///android_asset 下直接不执行（window.pet3d 不存在、页面无报错框）。解法：dart:io 起回环 HTTP 服务（Pet3dServer，127.0.0.1 随机端口 + 路径白名单）喂资产；**回环 http 也会被 ERR_CLEARTEXT_NOT_PERMITTED 拦**，要 networkSecurityConfig 只对 127.0.0.1/localhost 放明文（别全局开 usesCleartextTraffic）。排障神器：AndroidWebViewController.enableDebugging(true) + `adb forward tcp:X localabstract:webview_devtools_remote_<pid>` 后 CDP 直连（2026-11-25 已改为仅 `kDebugMode` 开启，release 显式关闭）
33. **眼镜/眼罩别按骨骼猜着删**：官方 `COLOR_0.r` 已直接标出身体/右眼/左眼位 1/2/4，按 `_ShowPartID` 过滤才能同时去掉眼球所有叠层且不伤身体（2026-11-30 已修蜂蜜骰子/薄荷提拉咪）。眼部反馈要诊断包时，新版 diag 每 15 秒会记录 exprClip/exprTime/exprHold/standby 状态。
34. **眼部动画要拆分瞳孔与黄色眼部、查 0 秒剪辑和缓存基准**：cake.glb 每侧 96 个 Eyelid_All 顶点不是同一语义，UV 可拆为 64 个深色瞳孔/高光与 32 个黄色眼部；只把 64 个深色顶点改绑 pupil，别整组 96 个改绑，否则黄色半闭区域错位。Close01 是短静态剪辑；旧 GLB 的 DefaultEye 是 0 轨道转换结果，官方 Default YAML 有 207 轨。主 mixer 后直接采样表情轨道，并在每猫首次加载时保存睁眼基准；别把缓存模型的当前姿势当默认姿势。数值正则必须支持大写科学计数法。
35. **诊断日志要脱敏并保留尾部**：用户反馈先开「记录诊断数据」再复现，然后导出诊断包；别让对方直接发 config.json。主进程 `diagSanitize`/`sanitizeExport` 会剔除服务器/账号/聊天/自定义文本，事件层也不传消息内容。日志写文件用 `appendLogCapped` 读尾部重写，不能再用 `truncateSync(path, keep)`（那只会保留文件开头）。新版 `window.diagEvent(name, details)` 可接渲染事件，桌面端 `diagStatus()` 可看开关与事件序号。

## GitHub 操作（用户授权的工作方式）

- 用户给过 classic token（repo 权限）用于推送 gh-pages 和发 Release——**注意：该 token 曾贴在聊天里，已建议用户吊销重生成；新会话应先问用户要新 token**
- gh-pages 分支：网页版部署（根目录直接是 index.html，有 .nojekyll）
- 发 Release 流程：创建 release（body 写更新说明：新功能+修bug+下载说明）→ uploads.github.com 传资产（中文文件名需 URL 编码）
- GitHub 连不上时：用户的 Mac 装有 /Applications/Steam++.app（Watt Toolkit），`open -a Steam++` 唤起加速后重试

## Supabase 服务器（用户私有，已配好）

- 项目：dltujlrtzbafx zbrlapx（Desktop Cat），免费计划
- 已执行：schema.sql + 三段 fix SQL + pg_cron 7 天消息清理（用户确认启用过扩展；如未生效检查 Database→Extensions）
- Confirm email：建议用户关闭（注册免验证），不确定最终状态
- 所有 App 的服务器配置由使用者在应用内填写（「使用自己的服务器」），代码库不含任何真实配置
- 表：profiles / friendships / groups / group_members / messages（target_type: dm|group，kind: blink|text）

## 尚未完成/待验证（2.x 时代遗留）

- iOS 网页版 GitHub Pages 访问稳定性待用户实测；备选 Cloudflare Pages（build/web-root.zip 直接传）
- 端到端联测（互发消息、戳一戳、群聊）待用户最终确认
- iOS 原生 ipa：需要 Xcode + Apple 账号，未做（PWA 顶替）
- Android 真后台推送（FCM/厂商推送）未做
- Supabase Realtime 如想恢复实时性：可改回私有频道 + realtime.broadcast_changes 触发器方案（当前轮询已够用）

## 用户偏好与工作方式

- 中文交流；喜欢可爱的文案风格；对 UI 美观度有要求
- 重视服务器成本（免费计划极致优化）
- 发版说明要写清「修了哪些 bug、更新了哪些功能」
- Release 和 gh-pages 部署授权由我直接操作（需新 token）
- 3D 化的资产方针：**严格官方资产，不做手搓模型**（占位模型已被用户否决并删除）；用户会实机验收视觉细节（影调/描边/裁切都要过他的眼）
- 解包由用户的朋友（Windows + PC 版星铁）跑 GUI exe 执行，诊断包（一键导出 candidates/filters/run.log/app.log/崩溃 dump）是排障主力

## v4 官方渲染系统重建（2026-12-21 当前进展）

- 当前 iOS 原始资产已用硬链接保存到忽略目录 `tools/assetmap-ios/current-snapshot/`（3080 blocks + global/startup metadata），游戏更新不会清掉分析基线。当前包 REA 清单 Evidence：`ev_bb92f0ccdb28928a922866a7b431464d0110334ce5f6c7a0e10c012f8dccab59`。
- `global-metadata.dat` 实测头为 `MHY\0`，不是标准 IL2CPP 格式；但 UnityFramework 里仍有明文方法/参数签名。不要再说“iOS 一定未加密”，也不要因此停下全部静态分析。
- 官方材质、NPC/活动 AnimatorController、完整状态机和 Shader 原始对象均已导出到忽略目录 `tools/assetmap-ios/official-v4/`。状态机说明在 `tools/reference/official-animation.md`，最新渲染证据在 `tools/reference/official-rendering.md` 和 `official-shader-variants.md`。
- NPC 控制器：Base 5 状态 + EmotionFull 4 状态；活动控制器：Base 16 + Face 6。官方 Shader 原始对象 PathID `687829150442288869` 已拿到，含 `_ShowPartID` 和 Metal 数据。5 个 Pass/126 变体已完成精确索引映射：VS0+FS4 为基础独立网格、VS100+FS104 为描边；114 个已通过 LZ4/MTLB/AIR 校验（12 个有完全哈希证据的程序复用已写入提取器），最后 12 项仅有 6 个唯一 AIR 且真实解码来源未明，不能宣称完整 126 变体或整个 Unity 渲染管线已恢复。65 及其复用项的 `--emit-ll` 均失败，故 114 不代表全部生成 LLVM IR。原生序列化 xref 已定位（dict `0x10b4ee8c/0x10b56880`，blob `0x10b4f188/0x10b56a38`），但它们不是解压实现；LC_SYMTAB 无 LZ4 导出，相关名称字符串也没有直接 xref，后续加载路径仍未闭合。
- `ApplyToMaterial` 明文签名和注册区 xref 已定位，但注册区不是实现本体。定向反汇编进一步确认：注册调用在 `0xc03dbf4`，token `0x63`，类型来自注册结构偏移 `0x328`；调用参数是类型/命名空间/方法名/签名等，**没有实现函数指针**。函数指针仍需解密 metadata 表或运行时转储。公开工具兼容说明也指出 `MHY\0` 通常需从 RAM 读取解密后的 metadata；随后曾做一次受限运行时检查：Frida spawn 与 attach 均超时，spawn 留下的暂停进程已 `CONT` 恢复并最终正常终止，没有留下游戏进程或 metadata 文件。当前仍未取得运行时解密数据，不要把此进展写成“官方材质函数已完整反编译”。
- 下一阶段：完成 Shader 结构/Metal 转换；按官方 NPC 状态机整理 StandBy/Blink/FreeStyle 语义；继续从注册表定位 ApplyToMaterial 实现。不要在当前 v3.3.0 上凭感觉重改眼部轨道，官方统一渲染另走 v4 实验线。

### v4 实验实现与验收停点（2026-12-21 晚）

- `desktop/renderer/official-shader.js` 已按 FS4/VS100/FS104 的实际 IR 移植基础明暗、主贴图 G 遮罩、变体明暗色、Rim 公式和描边色。只有 `index.html?v4=1` 启用，正式版默认路径不变。游戏侧阴影图/环境渐变尚未接入，实验材质显式使用 `S=1`、环境 Rim 强度 0；这不是完整官方环境渲染。
- **区域 0 官方材质已接入（2026-12-22）**：40 套材质统一 `_CustomSkinLightColor=[0.9686275,0.92549026,0.8941177]`，`_CustomSkinDarkColor` 未覆盖、Shader 默认 `[1,1,1]`，`_BrightDiffuseColor` 也未覆盖。当前猫糕无 AlphaTex 时使用这组区域 0 明暗色，不再整只乘 `_ShadowDiffuseColor`。29 只 v3/v4 对照已重跑，配件正常；另修正实验描边 `(1-outlineColorIntensity)` 被误写成直接乘强度的问题。截图：`/tmp/cat-pet-v4-region0-contact.png`、`/tmp/cat-pet-v4-region0-comparison.png`。
- `tools/anim2clip.py` 已改为当前项目路径、按 `m_StopTime` 截齐并支持大写科学计数法。正常 3D 路径使用 `blink-official.json`、`close-eye-official.json` 和 `default-eye-official.json`（均完整 207 轨），无表情时持续写默认眼部层；旧 GLB Blink 的 0.133s/70 轨不再用于正式播放。
- 实机验证：shader 无编译错误；29 只正视均已截图，蜂蜜骰子眼镜与薄荷提拉咪眼罩正常；Blink/CloseEye 后恢复、跳跃后恢复可渲染。v3/v4 对照显示 v4 使用官方 0.03 描边和 G 遮罩后观感有差异，需用户最终视觉验收。
- **Blink 根因已定位并修复**：`anim2clip.py` 的数值正则原先只接受小写 `e`，把官方 `joint_face.position.x=-9.947106E-18` 截成 `-9.947106`，转换后形成约 40 个世界单位的眼部偏移。现所有数值正则支持大写 E，该值正确变为 `9.947106e-20`。完整 207 轨（含根节点）已恢复，不再过滤根节点；早期 204 轨过滤只是临时绕行，已移除。60fps 逐帧实测：0ms 睁眼、16.7~50ms 黄色半闭区域、66.7ms 闭合、150ms 完整睁眼；不再全段空白。29 只在半闭帧和闭合帧均已截图回归，蜂蜜骰子/薄荷提拉咪配件正常。官方源 Blink 是 0.15s；用户随后明确嫌闪烁过快，现按桌宠观感以 `BLINK_PLAYBACK_SCALE=3` 舒缓开闭，并在全闭姿势独立停留 `BLINK_CLOSED_HOLD=0.65s`，总周期 **1.1s**。自动 Blink 在约 0.5s 仍保持全闭，约 1.1s 后恢复 StandBy。修正后的 Blink/Default/CloseEye 已用于默认路径，Shader 仍仅在 `v4=1` 启用。
- **半闭错位已修复**：每侧 96 个 Eyelid_All 顶点按 UV 区域拆为 64 个深色瞳孔/高光顶点与 32 个黄色眼部顶点。运行时只把每侧 64 个深色顶点改绑 pupil，黄色区域继续跟随 Eyelid_All；不再整组 96 个一起缩放。纯白孩子与 29 只闭合保持帧均已呈现完整眼部区域＋中央黑缝，眼镜/眼罩正常，5 轮 Blink＋跳跃后完整睁眼。
- **持续闭眼效果已对齐，官方 Sequence 资产仍缺失**：用户提供的盹盹咪官方图保留完整黄色眼部区域+中间黑缝；64/32 顶点拆分后，Blink 闭合保持与 Close01 均已呈现该结构。NPC 控制器证明 Emo_Sequence_1/2 是另外两个外部剪辑（PathID `-6544364052891765013`、`-850715282789719624`），不宣称已恢复这两个 Sequence。定向检查当前 3080 blocks/695375 bundle 与旧分片后，目标 `CAB-4a2913c7981925fd572a5e7f2275beb4`、`CAB-b7b383fc96930f50c9619a26ae2d2242` 均不在本地，AssetMap/import5/import6 也没有对应 PathID；因此真实 Sequence 轨道和时长目前不可恢复，持续闭眼不能宣称已按官方 Sequence 完成。需要 PC 完整资产中的这两个 CAB/PathID。agent 另确认：本地 Default YAML 不是空剪辑，“DefaultEye 为空”只适用于旧 GLB 转换结果；旧 GLB Blink 提前结束且末帧瞳孔约 0.75，确实与源曲线不等值。
- 原始资产证据边界：unnamed Default 已定位到 `5622cd60d42f300a57ed9f5f4edebdec.block` 的 `CAB-515cdea4ab2cde70ddd13c028b75e9bc`（PathID `5254357977275873305`，15976 字节），但曲线尚不能可靠解析，不能宣称它与命名 Default 等价。猫糕原始 Unity 权重/bindposes 也未可靠取得；GLB 中每侧 96 顶点原本绑 All，当前只把每侧 64 个深色顶点改绑 pupil，默认几何保持自洽（此前矩阵误差检查≤2.43e-7），但不应写成已证实 Unity 原始绑定。
- 截图在 `/tmp/cat-pet-v4-front/`、`/tmp/cat-pet-v4-blink-all/`、`/tmp/cat-pet-v3-front/` 和 `/tmp/cat-pet-v3-v4-comparison.png`。`tools/capture-front.py` 已修复本机代理导致的 localhost 502。
