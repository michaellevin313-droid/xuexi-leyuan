# 学习乐园 · 云岛大冒险

[在线游戏](https://michaellevin313-droid.github.io/xuexi-leyuan/game/) · [发布清单](https://michaellevin313-droid.github.io/xuexi-leyuan/manifest.json)

四年级上册 18 关、144 道题，另有经典练习 160 题。四位伙伴在云端邮局发任务。解谜和答题可以解锁天空配色与彩虹尾焰。竞速杯可选单科或四科混合，穿云摘星支持键盘、鼠标和触屏。首次交互后播放原创配乐，可单独关闭。

## 第 5 版 · 四科预习与课本页码

在首页或设置打开课前预习，自选学科、单元、起始课题和每组 1、3、5 张卡。默认每组 3 张，答对后顺延。首次完成一张得一颗星，预习不影响闯关正确率和错题本。答错会标记「想问老师」，可点「我弄懂了」解除。标记只保存在本机。

四年级上册共 151 张卡，含知识点、学习任务、原创自测和参考起始页。课题按预习需要分组。选学项目在标题中标明，可从目录另选下一课。经典练习为跨册拓展。以下为编排参考，未取得四册完整同版教师用书。

- 语文 50 张，含 27 篇课文、语文园地、习作例文等。对照[五四学制课本](https://www.yeyulingfeng.com/wendang/91877266.html)课后要求，参考[统编教参节选](https://www.sohu.com/a/1081607653_120904083)的单元说明。
- 数学 46 张，参考[公开目录](https://www.sohu.com/a/1086429496_120904083)和[分课备课资料](https://11aike.com/textbooks/pep/grade-4/volume-1/)。寻宝活动的三张卡共用活动起始页。
- 英语 31 张，参考[人教社 PEP 配套资源](https://www.pep.com.cn/zslth/yyptzy/xypep/4s/)和[教参节选](https://www.sohu.com/a/1040740349_120904083)。分开安排语音、读写和选学项目。
- 科学 24 张，对照[教科版学生用书](https://zy.21cnjy.com/26059988)和[教学计划](https://zy.21cnjy.com/26377619)的探究及实践活动。

## 运行和存档

直接打开 game/index.html 即可玩。Windows 安装包可用 python tools/make_zip.py 输出目录 生成。浏览器在本机分别保存上册和经典练习的进度、错题、奖杯与装扮。网页版和本地版各自存档。

## 发布更新

1. 修改 game/data.js、game/app.js 或 game/style.css。新增题目和关卡请追加在末尾，保持旧题编号。保留 PREVIEW 中的卡片 id，避免重排后丢失进度。RETIRED 保存第 5 版替换前的 42 道题，仅供旧错题复习。经典题库位于 window.CLASSIC。配乐内嵌在 app.js 末尾的 musicTrack 函数内。
2. 在仓库根目录运行 python tools/publish.py "本次更新说明"。脚本递增版本并生成 game/version.js 与 manifest.json 的字节数及 SHA-256。保持 .gitattributes 和 UTF-8 编码。
3. 将上述文件一起提交到 main。确认 Pages 发布清单和游戏文件与仓库一致后再通知玩家。已安装版本启动时检查清单，下载并验证完整更新后在下次启动时使用，离线时保留本地版本。
4. 启动器只会分发上述三个内容文件。更改启动逻辑或 HTML 需要更新安装包。第 5 版适配旧启动器 1 和新启动器 2，minBoot 保持 1。若以后内容依赖更高启动器版本，请同时修改 tools/publish.py 中的 minBoot 并重新发布安装包。

默认更新源依次是 GitHub Pages、jsDelivr 和 GitHub Raw。更新过程不上传答题记录。
