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
