#!/usr/bin/env python3
"""发布新版本：改完 game/ 里的题目或代码后运行。
用法：python3 tools/publish.py "这次更新的说明，比如：数学新增第6关"
会把版本号加 1，更新 game/version.js 和 manifest.json（含每个文件的大小和 SHA-256）。
之后 git commit 并 push，已安装的游戏下次联网打开就会自动更新。
"""
import hashlib, json, os, re, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FILES = ['style.css', 'data.js', 'app.js']

def main():
    notes = sys.argv[1] if len(sys.argv) > 1 else ''
    mpath = os.path.join(ROOT, 'manifest.json')
    old = json.load(open(mpath, encoding='utf-8')) if os.path.exists(mpath) else {'version': 0}
    ver = int(old.get('version', 0)) + 1
    if '--keep-version' in sys.argv:
        ver = int(old.get('version', 1))
    vpath = os.path.join(ROOT, 'game', 'version.js')
    with open(vpath, 'w', encoding='utf-8', newline='\n') as f:
        f.write('window.XXLY_BUILTIN = { version: %d };\n' % ver)
    files = {}
    for name in FILES:
        data = open(os.path.join(ROOT, 'game', name), 'rb').read()
        if data.startswith(b'\xef\xbb\xbf'):
            sys.exit('%s 不能带 BOM，请另存为 UTF-8（无 BOM）' % name)
        data.decode('utf-8')
        files[name] = {'size': len(data), 'sha256': hashlib.sha256(data).hexdigest()}
    boot = open(os.path.join(ROOT, 'game', 'boot.js'), encoding='utf-8').read()
    m = re.search(r'var BOOT = (\d+);', boot)
    manifest = {'app': 'xuexi-leyuan', 'version': ver, 'minBoot': 1, 'notes': notes, 'files': files}
    with open(mpath, 'w', encoding='utf-8', newline='\n') as f:
        json.dump(manifest, f, ensure_ascii=False, indent=2); f.write('\n')
    print('已生成第 %d 版（启动器版本 %s）' % (ver, m.group(1) if m else '?'))

if __name__ == '__main__':
    main()
