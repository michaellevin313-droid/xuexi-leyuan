# 学习乐园 · 四年级四科闯关

给四年级小朋友的离线学习游戏（数学、语文、英语、科学），装在 Windows 电脑上，联网时自动从这里获取新题和新版本。

## 目录
- `game/`：游戏本体。`data.js` 是题库，`app.js` 是游戏逻辑，`boot.js` 负责启动和在线更新。
- `manifest.json`：当前版本号和每个文件的校验值，已安装的游戏每次打开会来读它。
- `installer/`：安装包里的一键安装、卸载脚本和使用说明。
- `tools/publish.py`：发布新版本；`tools/make_zip.py`：生成新的安装包 zip。

## 加题或改游戏
1. 修改 `game/data.js`（新题加在关卡末尾，新关卡加在学科末尾；不要调整已有题目的顺序，否则旧的错题和进度会对不上）。
2. 运行 `python3 tools/publish.py "这次更新的说明"`。
3. 提交并推送到 `main` 分支。已安装的电脑下次联网打开游戏时会在后台下载，关掉再打开就能用。

`boot.js`、`index.html`、`version.js` 只在新安装时生效；改了它们要把 `boot.js` 里的 `BOOT` 加 1、把 manifest 的 `minBoot` 改成同样的数，并重新发安装包。

## 更新地址（按顺序尝试）
1. GitHub Pages：`https://michaellevin313-droid.github.io/xuexi-leyuan/`
2. jsDelivr：`https://cdn.jsdelivr.net/gh/michaellevin313-droid/xuexi-leyuan@main/`
3. raw：`https://raw.githubusercontent.com/michaellevin313-droid/xuexi-leyuan/main/`

游戏不上传任何信息，学习进度只保存在本机浏览器里。
