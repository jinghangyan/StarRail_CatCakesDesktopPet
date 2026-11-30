# 官方猫糕渲染规格（拆包实证，2026-09-07）

> 来源：40 套官方材质 JSON dump（本机 iOS 数据，`tools/assetmap-ios/allmats/`）。
> 用途：three.js 端复刻官方渲染效果。参数已提取到 `desktop/renderer/models/skinparams.json`。

## 渲染特征（HSR NPC 卡通 shader，40 个变体参数完全一致）

| 特征 | 官方参数 | three.js 复刻方式 |
|---|---|---|
| 卡通阴影 | `_ShadowThreshold 0.5` + `_ShadowFeather 0.01`（NdotL 硬阶跃+微羽化） | 自定义 shader：`smoothstep(0.5-0.01, 0.5+0.01, NdotL)` |
| 阴影染色 | `_ShadowDiffuseColor` 每变体不同（乘在暗部） | 暗部 = albedo × shadowColor |
| 描边 | `_OutlineWidth 0.03`（inverted hull）+ `_OutlineColor0` 每变体不同（普遍是深色） | BackSide 壳沿法线外扩，常色输出 |
| 边缘光 | `_RimWidth0 0.4` + `_RimColor0` 每变体不同 | fresnel^系数 × rimColor 叠加 |
| 高光 | `_SpecularIntensity 1.27` + `_SpecularShininess 12.8`（Blinn 系） | `pow(spec, 12.8) × 1.27` |
| 双面 | `_CullMode 0`（关闭剔除） | `side: DoubleSide`（或 FrontSide 视效果） |
| 变体换色 | 00~05 用 `_MainTex + _AlphaTex` 双贴图（Color_A 底色 + Color_RGB 区域 mask + CustomColor2~13 调色）；03+ 用单 `_MainTex`（颜色已烘焙进贴图） | 桌面端直接用单 Color 贴图即可（00/01 例外：Color_A 是灰度底图，颜色在 RGB mask+CustomColor 里——我们手上的 skin 贴图对 00/01 槽位用的是 Color_A，显示会偏灰，这俩槽位是 1.6 老皮不在 27 名册内，无影响） |

## 变体差异参数（每变体 3 个颜色，其余全部一致）

- `_ShadowDiffuseColor` / `_RimColor0` / `_OutlineColor0`：已按 cake01~27 提取进 skinparams.json
- 全局共享：shadowThreshold=0.5, shadowFeather=0.01, rimWidth=0.4, specularIntensity=1.27, specularShininess=12.8, outlineWidth=0.03

## 桌面端实际落地的调整（2026-09-08 用户验收后）

- 色彩管线：全 gamma（贴图 NoColorSpace 直通、shader 不做 sRGB 编解码）——线性空间乘暗部会比 Unity gamma 语义暗一倍，「蒙雾」根因
- 光照：主光方向 (0.55, 0.75, 0.5)——贴脸光会整只平掉发白；带角度才有体积感
- 后期调色（游戏调色模拟，非官方参数）：提饱和 ×1.25 + pow(col, 1.22) 压中间调——用户验收标准是和游戏/2.0 一样浓郁
- 不用 rim/specular（会洗白眼球，用户明确要去掉）；描边常显（inverted hull 0.03，变体 outlineColor）

## 已知缺口与后续修正

- **眼镜/眼罩的部件显隐已查明（2026-11-30）**：不是额外配件网格。`Body` 的 `COLOR_0.r` 用位掩码标记部件：身体 `1/255`、右眼 `2/255`、左眼 `4/255`；官方材质 `_ShowPartID` 控制对应位显隐（现有变体也能看到 `1`/`3` 的实际配置）。原生程序另有 `RPG.Client.SpaceZooUtils.ApplyToMaterial(RuanMadeCakeFeatureConfig…, Material)` 入口。桌宠按官方图鉴为蜂蜜骰子设 `showPartID=1`、薄荷提拉咪设 `3`，在套描边/流光壳前过滤对应索引，眼球/瞳孔/高光叠层一起隐藏，身体不受影响。完整 IL2CPP 方法转储暂受 MHY 加密 metadata 阻挡，以上结论来自模型/材质观察与图鉴对照，不宣称已还原该函数全部逻辑。
- **官方动画/表情已补齐（2026-09-10）**：全量 GLB 剪辑已接入，含 StandBy、Roar、Talk、Jump、Hit、Move、Blink、CloseEye 等；此处保留的历史缺口记录不再代表现状。`DefaultEye` 是 0 秒、0 轨道的空剪辑，不能用于睁眼复位。
- **闭眼穿模与表情层修正（2026-11-30）**：当前 `cake.glb` 左右各 96 个瞳孔/高光顶点绑到 `Eyelid_All`，但官方 Blink/Close01 通过 `Eyelid_pupil` 的 TRS/缩放收瞳，运行时需纠正这 192 个顶点绑定。`Close01_Eye` 是 0 秒静态姿势，Blink 是 0.133 秒/5 关键帧；双 AnimationMixer 会被 StandBy 抢写 rotation/scale，因此桌宠在主 mixer 后直接采样表情轨道，结束恢复每猫首次加载记录的睁眼基准，缓存复用时也先恢复。
- **全模型 Blink 闭合热修复（2026-11-30，v3.1.1）**：原始 Blink 的半闭中间帧会露出完整圆形眼球贴图；静态 `Close01_Eye` 本身只剩眼睑缝。桌宠以官方打开姿势和 Close01 生成 0.12 秒眨眼，20ms 进入闭合、保持至 90ms、120ms 睁开，瞳孔更早收起；派生剪辑缓存必须返回派生实例，不能回退原 Blink。29 只闭合中点逐只截图验收，自动 Blink 和 10 轮打盹/打断后均恢复睁眼。`cake08` 鼻前两点为官方脸部图案，不应误删。
- 描边壳 vs 我们的流光壳：官方描边是**常时显示**的深色细边；我们的流光是交互时的彩色发光——两者不冲突，可以共存（两个壳或一个 shader 两个模式）。
