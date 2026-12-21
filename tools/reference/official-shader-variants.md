# 官方 NPCBase Shader 变体映射（当前 iOS 实证）

## 基本结构

- Shader：`miHoYo/CRP_Character/CharacterNPCBase`
- CustomEditor：`RPG.Editor.CharacterNPCBaseShaderGUI`
- 147 个属性、1 个 SubShader、5 个 Pass、126 个 Metal 变体。
- Pass：`LightingGBuffer`、`RPGOutline`、`CustomReflection`、`SHADOWCASTER`、`MOTIONVECTORS`。
- 索引 `0–16`：17 个 MetalVS；索引 `17–125`：109 个 MetalFS。索引 17 才是首个 fragment，不能把变体 1 当作 fragment。
- 基础主 Pass 当前选择：vertex 0 + fragment 17（`LightingGBuffer`）。其他 Pass 后续单独映射，不混进基础渲染。

## 可复现产物

- `tools/decode-shader-variant.py` 按 `ShaderPlatformInfos`、64KiB 字典 LZ4 和 MTLB/AIR HASH 提取变体。
- 变体 0 的 AIR/LLVM IR：`tools/assetmap-ios/official-v4/variants/variant0/`。
- 变体 17 的 AIR/LLVM IR：`tools/assetmap-ios/official-v4/variants/variant17/`。
- 其他成功生成的候选 IR：`/tmp/cat-pet-shader-candidates/`。

## 材质参数边界

- Shader 默认值不等于猫糕材质覆盖值。默认 `_ShowPartID=0`、`_ShadowThreshold=0.55`、`_ShadowFeather=0.05`、`_OutlineWidth=0.1`、`_SpecularShininess=10`，实际材质仍按各自 JSON 参数设置。
- 当前成功生成的 fragment 变体没有直接使用 `_ShadowThreshold`、`_ShadowDiffuseColor` 等旧复刻参数，说明基础 NPC 光照还包含环境光、GBuffer、阴影图和其他路径，不能简化成只有 NdotL 两档乘法。
- `_ShowPartID`、`_HideNPCParts`、顶点色部件掩码、MainTex/AlphaTex、GBuffer 多 render target 都存在于基础路径。AIR 中可直接看到 `UnityPerMaterial`、纹理绑定和实际运算，不应只按参数名猜用途。

## 当前未完成

- 5 个 Pass 与全部 126 个代码变体的精确 keyword/索引映射。
- 24 个特殊 fragment 变体的额外校验。
- AIR → GLSL 语义移植和画面级验收。当前只允许把变体 0/17 称为“已提取的基础主 Pass”，不能称为“已完成官方渲染系统”。
