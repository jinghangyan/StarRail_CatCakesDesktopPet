# 官方 NPCBase Shader 变体映射（当前 iOS 实证）

## 基本结构

- Shader：`miHoYo/CRP_Character/CharacterNPCBase`
- CustomEditor：`RPG.Editor.CharacterNPCBaseShaderGUI`
- 147 个属性、1 个 SubShader、5 个 Pass、126 个 Metal 变体。
- `info` 项的 `m_ProgramType=23` 是 MetalVS，`24` 是 MetalFS；Pass/Stage 以序列化索引和 `!air.vertex` / `!air.fragment` 交叉核验。

| 索引 | Stage / Pass |
|---|---|
| 0–3 | VS `LightingGBuffer` |
| 4–99 | FS `LightingGBuffer` |
| 100–103 | VS `RPGOutline` |
| 104–107 | FS `RPGOutline` |
| 108 | VS `CustomReflection` |
| 109 | FS `CustomReflection` |
| 110–113 | VS `SHADOWCASTER` |
| 114–117 | FS `SHADOWCASTER` |
| 118–121 | VS `MOTIONVECTORS` |
| 122–125 | FS `MOTIONVECTORS` |

变体 1 仍是 vertex；首个 fragment 是 4。基础独立网格组合选择 VS0 + FS4，描边选择 VS100 + FS104。FS17 属于 FS12 组的 `+5`，同时带 batch、fragment clip 和 dual-face，不是最简基础变体。

## LightingGBuffer fragment 组合

全局组起始索引：`4/12/20/28/36/44/52/60/68/76/84/92`。组内局部组合固定为：

```text
+0 无
+1 _IS_DUALFACE
+2 CRP_PERDRAW_INSTANCE
+3 CRP_PERDRAW_INSTANCE + _IS_DUALFACE
+4 _FRAGMENT_CLIP
+5 _FRAGMENT_CLIP + _IS_DUALFACE
+6 CRP_PERDRAW_INSTANCE + _FRAGMENT_CLIP
+7 CRP_PERDRAW_INSTANCE + _FRAGMENT_CLIP + _IS_DUALFACE
```

当前桌宠切片只移植 VS0 + FS4 和 VS100 + FS104；不把天空、战斗特效、CustomReflection、MotionVectors 等无关分支混入基础材质。

## 可复现产物

- `tools/decode-shader-variant.py` 按 `ShaderPlatformInfos`、64KiB 字典 LZ4 和 MTLB/AIR HASH 提取变体。
- 变体 0/1/17 的 AIR/LLVM IR：`tools/assetmap-ios/official-v4/variants/`。
- FS4、VS100、FS104 的核对产物：`/tmp/cat-pet-official-v4-ir-variant4/`、`/tmp/cat-pet-official-v4-ir-variant100/`、`/tmp/cat-pet-official-v4-ir-variant104/`。
- FS4 AIR SHA-256：`602d1d79e944d163c86af658b8feee75b67835dc638943a78cdb263c997c04d1`；VS100：`70b6d4f87ee3c700834b7cd24facea75aa1e3ffe7e0555962dca0bc39605f159`；FS104：`9dc65eb59f29e6e7a49e05810fe72a1399eb10b8be94e4d099c28ea88f32a831`。

## 材质参数边界

- Shader 默认值不等于猫糕材质覆盖值。默认 `_ShowPartID=0`、`_ShadowThreshold=0.55`、`_ShadowFeather=0.05`、`_OutlineWidth=0.1`、`_SpecularShininess=10`，实际材质仍按各自 JSON 参数设置。
- FS4 确实读取 `_ShadowThreshold`、`_ShadowFeather`、`_BrightDiffuseColor`、`_ShadowDiffuseColor`；区域 0 改用 `_CustomSkinLightColor` / `_CustomSkinDarkColor`。先前“FS4 不读取这些参数”的判断是 metadata 与函数体错位造成的，已纠正。
- `_ShowPartID`、`_HideNPCParts`、顶点色部件掩码、MainTex/AlphaTex、GBuffer 多 render target 都存在于基础路径。AIR 中可直接看到 `UnityPerMaterial`、纹理绑定和实际运算，不应只按参数名猜用途。

## 特殊变体核验（2026-12-22）

- 当前 **114/126** 通过 LZ4/MTLB/AIR 校验：原有 102 项，加上 12 项由完全相同的 MTLB 期望 HASH 与目标实际 AIR SHA-256 证明的程序复用。
- `tools/decode-shader-variant.py` 的 `VERIFIED_PROGRAM_ALIASES` 记录：`40/48/56→64`、`41/49/57→65`、`50→66`、`51→67`、`52/60→44`、`53/61→45`。manifest 以 `program_alias_of` 保留证据；12 项已重新提取并逐一确认与目标 AIR 哈希一致。
- 仍有 12 项、6 个唯一 AIR 未恢复：`38/54`、`39/55`、`42/58`、`43/59`、`46/62`、`47/63`。现有静态字典、前块/连续历史、扩容/截尾、其它程序字典和窗口变化均不能通过 HASH；46/47 的输出还会被 Clang 报 `Invalid abbrev number`。需要实际运行时 blob 解码、对应原生函数实现，或另一份有效 AIR，不能跳过校验伪造完成。
- 原生路径定向检查：`m_CompressDictionary` 的读取 xref 为 `0x10b4ee8c`、`0x10b56880`，`m_CompressedCodeBlob` 为 `0x10b4f188`、`0x10b56a38`。这些位置属于序列化字段读取，不是 AIR 解压实现。直接解析 LC_SYMTAB 未发现 LZ4 导出符号，相关名称字符串也没有可用的 ADRP/ADD xref；目前无法据此闭合后续加载实现。
- 哈希通过不等于每个变体都能被本机 Clang 反编译。例：65 与其复用项的 AIR 哈希一致，但二者 `--emit-ll` 均报 `Malformed block`，因此计数只声明 LZ4/MTLB/AIR 校验，不宣称 114 份 LLVM IR 全部生成。

## 当前未完成

- 上述 12 项的真实解码来源，以及完整环境输入和 GBuffer 合成。
- AIR → GLSL 是语义移植，不是恢复原始 MSL/HLSL 源文本。环境渐变图、场景阴影图与完整 GBuffer 合成需要桌宠侧显式提供输入；未提供时必须标注为受控简化，不能宣称完整官方渲染系统已还原。
