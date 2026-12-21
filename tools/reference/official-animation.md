# 官方猫糕动画状态机（当前 iOS 资产实证）

来源：本机当前 iOS 包的定向导出，原始 JSON 保存在忽略目录 `tools/assetmap-ios/official-v4/`。导出工具已补回上游丢弃的 `m_Controller`，因此以下不只是名称推断，包含真实状态、层级、默认状态、过渡时长和条件。

## NPC 主控制器

文件：`NPC_Special_RuanMadeCake_00_AniController.json`

- `Base Layer`（状态机 0，默认状态 0）：`StandBy`、`FreeStyle_Sequence2`、`FreeStyle_Sequence3`、`FreeStyle_Sequence4`、`FreeStyle_Sequence1`。
- `EmotionFull`（状态机 1，默认状态 0）：`Emo_Default`、`Emo_Blink`、`Emo_Sequence_1`、`Emo_Sequence_2`。
- `StandBy` 循环；两个离开目标为 30005，过渡 0.1s，条件分别包含 `IsMove` 和 `MotionFlag`。
- FreeStyle 序列通过 `FreeStyle_ToNext` 前进，通过 `FreeStyle_AutoExit` / `FreeStyle_TriggerExit` 返回，目标 30003；序列内过渡以 0.1s 为主。
- `Emo_Default -> Emo_Blink`：0.01s，条件含 `DisableBlink`、`Blink`。
- `Emo_Blink -> Emo_Default`：0s，按剪辑结束退出。
- 两个表情序列返回默认均为 0.2s，条件含 `LoopEmoSequence`。

## 活动控制器

文件：`CatAnimatorController.json`

- `Base Layer`：16 个状态，默认 `Wait`，包括 Jump、JumpAS、Fall、Landing、Hit、Talk、Turn、Find、Teleport 等。
- `Face Layer`：6 个状态，默认 `Idle`，包括 CloseEyeAS/BS/Loop 和 Dizz 闭眼链路。
- `Jump -> JumpAS`：0s，按结束退出；`JumpAS -> Wait`：0.25s，退出时间约 0.6739。
- `Fall -> Landing`：0.1s，条件含 `Landing`；`Landing -> Wait`：0.25s，退出时间约 0.6875。
- `Hit -> Wait`：0.25s；`Talk -> Wait`：0.25s，退出时间约 0.9143。
- AnyState 含 Hit、Jump、Turn、Fall、ChargedJump、Transfer、Find、UseSkill、Slide、Talk、Reset 等触发。
- `Face Layer.Idle` 在 `IdleTime=5.0` 条件触发后续闭眼链路。

文件：`CatAnimatorController_SwitchFromWait.json` 提供从 Wait 切换的对应活动状态图。

## 注意

- Unity 内部目标 30000/30002/30003/30005 是退出/返回目标，不应当作普通剪辑名。
- 当前桌宠的 `3~7s` 随机 Blink、自定义动作链和程序化待机并不等同于上述官方状态机；后续实现应把官方触发条件与本地交互触发分开。
- 原始模型和 26 个动画剪辑此前已导出；本次补齐的是控制这些剪辑的状态机，不是重新生成动画。

## 与当前桌宠实现的边界（复核补充）

- 当前实现是“官方剪辑 + 本地交互编排”，不是官方 Animator 的逐状态复刻。现有 pupil 绑定、默认眼姿和表情轨道后采样属于稳定基线，后续只调整事件与调度。
- `Blink`、`DisableBlink` 都是 bool；随机 3~7 秒仅是本地策略，不能写成官方随机频率。`LoopEmoSequence=false` 才解除两个 NPC 表情序列。
- FreeStyle 只有 `1→2`、`3→4` 的前进边；没有 `2→3`、`4→1` 或整条自动循环的证据。Sequence2/4 只有 AutoExit。进入序列和完整 Move/MoveAS 状态图仍需额外资产/入口证据。
- 活动控制器的退出时间是**归一化剪辑进度**，不是秒数。活动 Talk/JumpAS/Fall 的数值不能直接套到 NPC Talk01/Jump01/Landing01。
- 当前 `act-hop` 是 Jump + Landing + 世界坐标弧线的桌宠合成动作；官方活动则区分 Jump 链和 Fall/Landing 链，不能把本地组合写成官方状态链。
- Blink、普通 CloseEye、Dizz 闭眼保持是三种不同语义，不应合并为一个“闭眼状态”。
- NPC `Emo_Sequence_1/2` 在控制器中使用 clipID `7/8`，分别引用外部 PathID `-6544364052891765013` 和 `-850715282789719624`；Blink 使用 clipID `5` / PathID `3762204406562799933`，Default 使用 clipID `6` / PathID `5254357977275873305`。因此不能用 `Close01_Eye` 或 Blink 冒充表情序列。用户提供的盹盹咪黄色半闭眼部截图需要与实际状态/剪辑对应后再验收。
- `anim2clip.py` 原先只识别小写 `e`，将官方 `joint_face.position.x=-9.947106E-18` 截为 `-9.947106`，导致整组眼部严重偏移。正则现已支持大写 E，正确值是 `9.947106e-20`；完整 207 轨（含根节点）已恢复，不再使用此前的 204 轨过滤绕行。修正后，官方曲线在 0ms 睁开、16.7~50ms 显示黄色半闭区域、66.7ms 闭合、150ms 睁眼。29 只半闭/闭合帧已回归。
- 每侧 96 个 Eyelid_All 顶点按 UV 可拆成 64 个深色瞳孔/高光顶点与 32 个黄色眼部顶点。运行时只将每侧 64 个深色顶点改绑 pupil，黄色区域继续跟随 Eyelid_All；这修正了整组缩放造成的半闭错位。29 只 Blink/CloseEye 闭合保持帧均为完整眼部＋中央黑缝，5 轮 Blink＋跳跃后恢复睁眼。
- 官方源 Blink 为 0.15s；用户明确要求降低闪烁感后，桌宠用 `BLINK_PLAYBACK_SCALE=3` 舒缓开闭，并用 `BLINK_CLOSED_HOLD=0.65` 独立保持全闭，总周期 1.1s。这是本地节奏调整，不写成官方时长。自动非 hold 在约 0.5s 仍保持全闭，约 1.1s 后恢复 StandBy。修正后的 Blink/Default/CloseEye 已用于正常 3D 路径，不依赖 v4 Shader 开关。
- 科学计数法修正后，完整 `Close01_Eye` 也恢复正常全闭姿势，不再出现黄色层错位；但 Close01 是全闭，不等于用户截图中的半闭帧。持续半闭表情仍需对应表情序列或正确状态证据。
- 后续顺序：先整理状态/事件接口；完善 Move/Talk 本地生命周期；核验并补齐 FreeStyle 资产后再实现序列；需要时再拆活动 JumpAS 与 Fall/Landing。
