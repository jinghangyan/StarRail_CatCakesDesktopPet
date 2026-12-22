#!/usr/bin/env python3
"""从当前猫糕 Shader 对象提取 Metal AIR，并可选生成 LLVM IR。"""

import argparse
import ctypes
import hashlib
import json
import struct
import subprocess
from pathlib import Path

DICT_OFFSET = 0xC3BDC
DICT_SIZE = 0x10000
CODE_OFFSETS = 0xD3BDC
COMPRESSED_LENGTHS = 0xD3DD8
DECOMPRESSED_LENGTHS = 0xD3FD4
BLOB_LENGTH = 0xD41E4
BLOB_START = 0xD41E8
VARIANT_COUNT = 126
VERIFIED_PROGRAM_ALIASES = {
    40: 64, 41: 65, 48: 64, 49: 65, 50: 66, 51: 67,
    52: 44, 53: 45, 56: 64, 57: 65, 60: 44, 61: 45,
}


def u32_array(data, offset, expected_count=VARIANT_COUNT):
    count = struct.unpack_from('<I', data, offset)[0]
    if count != expected_count:
        raise ValueError(f'偏移 {offset:#x} 的数组数量为 {count}，预期 {expected_count}')
    return struct.unpack_from(f'<{count}I', data, offset + 4)


def decompress_variant(source, index):
    dictionary = source[DICT_OFFSET:DICT_OFFSET + DICT_SIZE]
    code_offsets = u32_array(source, CODE_OFFSETS)
    compressed_lengths = u32_array(source, COMPRESSED_LENGTHS)
    decompressed_lengths = u32_array(source, DECOMPRESSED_LENGTHS)
    blob_length = struct.unpack_from('<I', source, BLOB_LENGTH)[0]
    blob = source[BLOB_START:BLOB_START + blob_length]
    if not 0 <= index < VARIANT_COUNT:
        raise ValueError(f'变体索引必须在 0~{VARIANT_COUNT - 1}')

    index = VERIFIED_PROGRAM_ALIASES.get(index, index)

    lib = ctypes.CDLL('/opt/homebrew/lib/liblz4.dylib')
    decompress = lib.LZ4_decompress_safe_usingDict
    decompress.argtypes = [ctypes.c_char_p, ctypes.c_char_p, ctypes.c_int,
                           ctypes.c_int, ctypes.c_char_p, ctypes.c_int]
    decompress.restype = ctypes.c_int
    expected = decompressed_lengths[index]
    output = ctypes.create_string_buffer(expected)
    start = code_offsets[index]
    compressed = blob[start:start + compressed_lengths[index]]
    result = decompress(compressed, output, len(compressed), expected, dictionary, len(dictionary))
    if result != expected:
        raise ValueError(f'变体 {index} 解压结果为 {result}，预期 {expected}')
    return output.raw


def extract_air(program):
    if program[:4] != b'\xfe\xca\x0d\xf0':
        raise ValueError('程序头不是 0xf00dcafe')
    if program[0x34:0x38] != b'MTLB':
        raise ValueError('缺少 MTLB 头')
    wrapper_offset = program.find(b'\xde\xc0\x17\x0b', 0x34)
    if wrapper_offset < 0:
        raise ValueError('缺少 AIR wrapper')
    wrapper_size = struct.unpack_from('<Q', program, 0x34 + 0x50)[0]
    wrapper = program[wrapper_offset:wrapper_offset + wrapper_size]
    if len(wrapper) != wrapper_size or wrapper[20:24] != b'BC\xc0\xde':
        raise ValueError('AIR wrapper 或 BC bitcode 不完整')
    digest = hashlib.sha256(wrapper).digest()
    hash_offset = program.find(b'HASH \x00')
    if hash_offset < 0 or program[hash_offset + 6:hash_offset + 38] != digest:
        raise ValueError('AIR SHA-256 与程序内 HASH 不匹配')
    return wrapper, wrapper[20:], digest


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('source', type=Path, help='Shader-687829150442288869.dat')
    parser.add_argument('--index', type=int, required=True, help='0~125 的代码变体索引')
    parser.add_argument('--out-dir', type=Path, required=True, help='必须是不存在的新目录')
    parser.add_argument('--emit-ll', action='store_true', help='调用 xcrun clang 生成 variantN.ll')
    args = parser.parse_args()
    source = args.source.expanduser().resolve()
    out_dir = args.out_dir.expanduser().resolve()
    if out_dir.exists():
        raise FileExistsError(f'输出目录已存在，拒绝覆盖：{out_dir}')
    out_dir.mkdir(parents=True)

    raw = source.read_bytes()
    program = decompress_variant(raw, args.index)
    wrapper, bitcode, digest = extract_air(program)
    air_path = out_dir / f'variant{args.index}.air'
    air_path.write_bytes(bitcode)
    result = {
        'source': str(source),
        'source_sha256': hashlib.sha256(raw).hexdigest(),
        'index': args.index,
        'program_alias_of': VERIFIED_PROGRAM_ALIASES.get(args.index),
        'program_size': len(program),
        'air_wrapper_size': len(wrapper),
        'air_wrapper_sha256': digest.hex(),
        'air_file': air_path.name,
    }
    if args.emit_ll:
        ll_path = out_dir / f'variant{args.index}.ll'
        completed = subprocess.run(
            ['xcrun', 'clang', '-x', 'ir', str(air_path), '-S', '-emit-llvm', '-o', str(ll_path)],
            text=True, capture_output=True)
        if completed.stdout:
            print(completed.stdout, end='')
        if completed.stderr:
            print(completed.stderr, end='')
        if completed.returncode:
            raise RuntimeError(f'clang 退出码 {completed.returncode}')
        result['llvm_ir_file'] = ll_path.name
        result['llvm_ir_size'] = ll_path.stat().st_size
    (out_dir / 'manifest.json').write_text(json.dumps(result, indent=2) + '\n')
    print(json.dumps(result, ensure_ascii=False, indent=2))


if __name__ == '__main__':
    main()
