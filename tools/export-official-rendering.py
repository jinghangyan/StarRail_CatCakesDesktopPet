#!/usr/bin/env python3
"""定向导出猫糕官方渲染资产。默认只预演，显式 --execute 才调用 AnimeStudio。"""

import argparse
import subprocess
from pathlib import Path

TARGETS = ["ruanmadecake", "uisvc.shadervariants"]
TYPES = ["Shader", "Material", "MonoBehaviour"]


def existing_file(value):
    path = Path(value).expanduser().resolve()
    if not path.is_file():
        raise argparse.ArgumentTypeError(f"文件不存在：{path}")
    return path


def existing_dir(value):
    path = Path(value).expanduser().resolve()
    if not path.is_dir():
        raise argparse.ArgumentTypeError(f"目录不存在：{path}")
    return path


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--asb-dir", required=True, type=existing_dir,
                        help="PC 版游戏 StreamingAssets/Asb/Windows 目录")
    parser.add_argument("--cli", required=True, type=existing_file,
                        help="AnimeStudio CLI 可执行文件路径")
    parser.add_argument("--map-xml", required=True, type=existing_file,
                        help="已生成的 AssetMap XML 完整路径")
    parser.add_argument("--out-dir", required=True,
                        help="输出目录；只写本次导出的新文件")
    parser.add_argument("--execute", action="store_true",
                        help="实际执行导出；省略时仅打印命令")
    args = parser.parse_args()
    out_dir = Path(args.out_dir).expanduser().resolve()
    filters = out_dir / "official-rendering-filters.txt"
    command = [
        str(args.cli), "--game", "SR",
        "--map_op", "Load,AssetMap", "--map_type", "XML",
        "--map_name", str(args.map_xml),
        "--types", *TYPES,
        "--names", filters.as_posix(),
        "--group_assets", "ByContainer",
        str(args.asb_dir), str(out_dir),
    ]
    print("目标筛选：" + " / ".join(TARGETS))
    print("导出类型：" + " / ".join(TYPES))
    print("AnimeStudio 命令：")
    print(subprocess.list2cmdline(command))
    if not args.execute:
        print("预演完成：未创建目录、未写筛选文件、未启动 AnimeStudio。加 --execute 才执行。")
        return
    out_dir.mkdir(parents=True, exist_ok=True)
    filters.write_text("\n".join(TARGETS) + "\n", encoding="utf-8")
    subprocess.run(command, check=True)


if __name__ == "__main__":
    main()
