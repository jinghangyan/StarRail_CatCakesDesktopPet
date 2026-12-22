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
- **闭眼穿模与表情层修正（2026-11-30，2026-12-21 再修正）**：`cake.glb` 每侧 96 个 Eyelid_All 顶点包含 64 个深色瞳孔/高光与 32 个黄色眼部，不能只按骨骼名整组改绑。当前只把每侧 64 个深色顶点改到 `Eyelid_pupil`，黄色区域继续跟随 Eyelid_All。表情在主 mixer 后采样，结束恢复每猫首次加载记录的睁眼基准，缓存复用时也先恢复。旧 GLB Blink 的 0.133 秒/5 关键帧已替换为官方源 0.15 秒/207 轨；本地播放节奏另见 `official-animation.md`。
- 描边壳 vs 我们的流光壳：官方描边是**常时显示**的深色细边；我们的流光是交互时的彩色发光——两者不冲突，可以共存（两个壳或一个 shader 两个模式）。

## 2026-12-21 当前 iOS 包补充证据

- 当前原始资产已通过硬链接固定在忽略目录 `tools/assetmap-ios/current-snapshot/`（3080 个 block + 2 个 metadata 文件），游戏更新不会清理这份分析基线。
- 本机 `global-metadata.dat` 大小 105884060、SHA-256 `19c4dad55da801e27285cddb0c3c5043d5b17e75c574cfd9604ecf65020179e4`，文件头实测为 `4d 48 59 00`（`MHY\0`），并非标准 IL2CPP metadata 头。不要再把“iOS 一定没有加密”当成前提。
- 但 `UnityFramework` 内仍有明文 `RPG.Client.SpaceZooUtils.ApplyToMaterial` 和参数签名 `RuanMadeCakeFeatureConfig|pConfig|0;GamePlayAssetLoader|pAssetLoader|0;UnityEngine.Material|pMat|1`。ApplyToMaterial 字符串文件偏移 `0x144788f6`，定向 ADRP/ADD 交叉引用为 `0xc03dbac`；该位置属于方法注册区，不应当误称为实现函数本体。注册函数入口 `0xc03b094`，注册调用 `0xc03dbf4`，token 为 `0x63`，类型来自注册结构偏移 `0x328`。定向反汇编确认调用只注册类型、命名空间、方法名和签名，没有保存实现函数指针。表项候选 `0x37a16f8` 已排除。当前停点是 MHY 定制元数据映射，需要匹配的解密 metadata/IL2CPP dump 或运行时读取解密缓冲区，不能把该候选写成真实实现。
- 官方 Shader PathID `687829150442288869` 已从当前块 `d51ff38b89b46cc5db6848bc7d795815.block` 导出为 `tools/assetmap-ios/official-v4/Shader-687829150442288869.dat`，大小 3266992，SHA-256 `50e5253f5c5136918608f3ec6afe683c65cfba6acdea1652e3046e6b052a2300`。对象中直接可见 `_ShowPartID`、`_ShadowThreshold`、`_OutlineWidth` 和 Metal 编译数据；普通自定义解析仍会 EndOfStream，因此使用 RawShader 保留原始字节，不宣称已完成 GLSL 转换。
- NPC 和活动 AnimatorController 已完整导出，见 `official-animation.md`。导出工具补回 `m_Controller`，包含真实状态、过渡时长、默认状态和条件。

## Metal → LLVM IR 已验证（2026-12-21）

- Shader 名：`miHoYo/CRP_Character/CharacterNPCBase`；CustomEditor：`RPG.Editor.CharacterNPCBaseShaderGUI`。属性表 147 项、1 个 SubShader、5 个 Pass；126 个代码变体。精确映射为 VS `0–3/100–103/108/110–113/118–121`，FS `4–99/104–107/109/114–117/122–125`；详见 `official-shader-variants.md`。
- 当前 iOS 对象可按 `ShaderPlatformInfos` 表切分，用 64KiB 字典做 LZ4 解压，再从 MTLB 提取 AIR。`tools/decode-shader-variant.py` 已实现该路径，校验输出长度、`0xf00dcafe`、MTLB 长度和程序内 HASH。
- 变体 0（vertex）：程序 31352 字节，AIR wrapper 30960 字节，SHA-256 `b0a6dc14baf1b8ac0af987abb6375f275ff1d9a597a6b67dc209a7a424f4195b`；`xcrun clang` 成功生成 LLVM IR。
- 变体 1（同为 vertex）：程序 32221 字节，AIR wrapper 31840 字节，SHA-256 `ddfd4b3bfd4859b88cc551ae8065d0cabaabf2077aad27c92a641ac62da513ef`；`xcrun clang` 成功生成 LLVM IR。注意它不是 fragment。
- 变体 4（首个 fragment，`LightingGBuffer`）：AIR wrapper 49120 字节，SHA-256 `602d1d79e944d163c86af658b8feee75b67835dc638943a78cdb263c997c04d1`；变体 17 属于 FS12 组的 `+5`，带 batch、fragment clip 和 dual-face，不能作为最简基础变体。变体 0/1/17 的 AIR 和对应 `.ll`/manifest 均保存在忽略目录 `tools/assetmap-ios/official-v4/variants/`。重复命令：`python3 tools/decode-shader-variant.py tools/assetmap-ios/official-v4/Shader-687829150442288869.dat --index 4 --out-dir <新目录> --emit-ll`。
- Shader 默认属性与材质覆盖值必须分开：默认 `_ShowPartID=0`、`_ShadowThreshold=0.55`、`_ShadowFeather=0.05`、`_OutlineWidth=0.1`、`_SpecularShininess=10`；实际猫糕材质仍以自己的 `_ShowPartID`、0.5/0.01/0.03 等参数为准。
- 尚未完成：最后 12 项（6 个唯一 AIR）的真实解码来源，以及完整环境输入和 GBuffer 合成。基础 FS4 的 AIR→GLSL 语义移植与 29 只画面回归已完成；114 个变体已通过 LZ4/MTLB/AIR 校验，其中 12 个程序复用项已在提取器中以 `program_alias_of` 记录并复验。`38/54`、`39/55`、`42/58`、`43/59`、`46/62`、`47/63` 仍需运行时 blob 解码、原生实现或另一份有效 AIR。65 及其复用项的 `--emit-ll` 均报 `Malformed block`，故 114 只表示 AIR 校验数量，不是全部生成 LLVM IR。
- FS4 函数体与 `!20`/`!22` 参数表、TBAA 已交叉核对。`_ShadowThreshold` 在 IR 中为 `%223`，`_ShadowFeather` 为 `%225`，`_BrightDiffuseColor` / `_ShadowDiffuseColor` 分别在非区域 0 的 `%237` / `%248`；区域 0 改用 `_CustomSkinLightColor` / `_CustomSkinDarkColor`。半 Lambert 为 `clamp(dot(N,L)*0.5+0.5,0,1)`，主贴图 G 通道参与遮罩，阴影图结果参与 `S`，核心为 `smoothstep(1-T-F,1-T,x*M*S)`，随后在实际明暗颜色间插值。M/S 不能简化成同一个常数。
- FS4 还包含场景阴影、环境高度渐变、Rim 和三个 GBuffer 输出。当前可执行切片是以 VS0+FS4、VS100+FS104 为依据做桌宠 GLSL 语义移植；不是恢复原始 MSL/HLSL 源文本，也不宣称全 126 变体或完整 Unity 渲染管线已完成。
- **区域 0 材质实装（2026-12-22）**：40 套 `NPC_Special_RuanMadeCake_*_Body_Mat` 的 `_CustomSkinLightColor` 全部为 `[0.9686275,0.92549026,0.8941177,1]`；`_CustomSkinDarkColor` 和 `_BrightDiffuseColor` 均未覆盖，Shader 默认分别为 `[1,1,1,1]`。当前无 AlphaTex 的猫糕按区域 0 使用这些值，实验 Shader 不再统一乘各变体 `_ShadowDiffuseColor`。`skinparams.json._shared` 已记录对应 RGB，29 只对照截图在 `/tmp/cat-pet-v4-region0-contact.png`。描边片元中的强度为 `(1.0 - outlineColorIntensity)`，默认 0 时保留官方描边色。
