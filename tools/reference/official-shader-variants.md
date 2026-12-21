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

## 当前未完成

- 24 个特殊变体的额外校验；102 个已通过 LZ4/MTLB/AIR 校验，46/47 输出长度匹配但 AIR 哈希不匹配，另 22 个需继续确认字典/块语义。
- AIR → GLSL 是语义移植，不是恢复原始 MSL/HLSL 源文本。环境渐变图、场景阴影图与完整 GBuffer 合成需要桌宠侧显式提供输入；未提供时必须标注为受控简化，不能宣称完整官方渲染系统已还原。
