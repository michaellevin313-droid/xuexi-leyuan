#!/usr/bin/env python3
"""用仓库里的当前文件生成给新电脑用的安装包 zip。
用法：python3 tools/make_zip.py 输出目录
"""
import os, sys, zipfile
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
out = sys.argv[1] if len(sys.argv) > 1 else ROOT
zp = os.path.join(out, '学习乐园_四年级学习游戏.zip')
TOP = '学习乐园'
with zipfile.ZipFile(zp, 'w', zipfile.ZIP_DEFLATED) as z:
    for sub, prefix in (('installer', TOP), ('game', TOP + '/game')):
        base = os.path.join(ROOT, sub)
        for r, dirs, files in os.walk(base):
            dirs.sort()
            for f in sorted(files):
                full = os.path.join(r, f)
                z.write(full, prefix + '/' + os.path.relpath(full, base).replace(os.sep, '/'))
print(zp)
