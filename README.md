# 小狗穿搭日记

**[在线玩小狗穿搭日记](https://hansicong97.github.io/PuppyDressUp/)** · [小镇游玩指南](./docs/town-upgrade.md) · [0BSD 许可证](./LICENSE)

在雨后花街踩水，走过小桥修好水车，再去风车下画一朵向日葵。七个街区之间可以步行往返，也可以在地图里点选具体地点，让小狗自己带路。

[39 秒实机录屏](./docs/previews/town-tour.mp4) · [七个街区和灯会](./docs/previews/districts.webp) · [店内玩法](./docs/previews/workshops.webp) · [手机竖屏](./docs/previews/mobile.webp)

![雨后花街实机画面](./docs/previews/town.webp)

## 开始玩

在电脑或手机浏览器打开[网页版](https://hansicong97.github.io/PuppyDressUp/)就能玩。想离线玩，可以按下方步骤构建，再双击 `dist/小狗穿搭日记.html`。这个文件包含完整的游戏，可以单独复制。两个版本各自保存进度和照片。

第一次打开会穿着雏菊帽、黄色雨衣、鸭鸭雨靴来到花街。点左上角头像切换小狗，在衣橱里试穿，点「穿好去散步」保留当前小狗的搭配。关闭衣橱会取消本次试穿，已收藏的套装会保留。

| 操作 | 鼠标和触屏 | 键盘 |
| --- | --- | --- |
| 散步 | 点地面或拖动爪印摇杆 | 方向键、WASD |
| 观察远处 | 画面有裁切时拖动街景，点「回到小狗身边」恢复跟随 | Esc 恢复跟随 |
| 互动 | 点建筑、星星、居民或右下角的动作 | E、回车 |
| 短暂四脚跑 | 点蝴蝶或「追蝶」，关闭蝴蝶后点「快跑」 | 空格 |
| 换装、地图、日记、拍照 | 右上角工具 | C、M、J、P |
| 返回 | 点关闭按钮 | Esc |

### 散步和小伙伴

小狗会随实际移动距离交替迈步，停下后收脚。开启「减少动态效果」时仍会走路，摆臂和起伏会变小，蝴蝶停下时也会收住翅膀。

右上角「设置与玩法」里可以分别关闭「领路的蝴蝶」和「跟随的小鸭队」。戴雏菊帽、去风车花坡或四脚跑时能见到蝴蝶。穿上鸭鸭雨靴就有三只小鸭跟着。开关会自动保存，旧存档默认都开启。关闭后，新拍的照片也会隐藏相应的小伙伴，原有照片和穿搭故事不变。

[约 7 秒散步实录](./docs/previews/walk.mp4) · [连续动作帧，每格间隔 64 毫秒](./docs/previews/walk.webp)

### 第一趟散步

1. 点「踩水洼」，依次跳到三个光圈。点小鸭还能听到三种不同的叫声。
2. 去雏菊花店，按花笺选前三枝，再自己挑一枝花和一条丝带。回到衣橱能看见刚扎好的花。
3. 换上面包围裙，去麦香面包店擀面、卷牛角包、看火候。再穿另一件上衣来，会写下不同的故事。
4. 打开地图，选钟楼广场的邮局。贴邮票、读地址、盖爪印，再去收信人的地点完成活动。
5. 送完六封信或找齐七株四叶草，就能从日记进入小镇灯会，邀请大家拍合照。

不同地点第一次完成会获得印章。全镇共有 22 枚印章，集到第 21 枚时就能穿齐全部 15 件衣物，还能选择摘下帽子。日记里有 40 段可发现的故事，点印章或空位可以查看还没发现的条件。

## 开发与检查

本机验证环境使用 Node.js 24.12.0。项目保留 npm 和 pnpm 锁文件，选用其中一个包管理器即可。

```powershell
npm ci
npm run dev
```

开发服务器默认端口为 4173。以终端打印的地址为准。生产检查使用下列命令。

```powershell
npm test
npm run build
npm run test:browser
npm run test:browser -- --served
```

- `npm test` 检查路径、服装与故事组合、图集引用、存档兼容和连通题。
- `npm run build` 先检查 TypeScript，再产出静态网页和离线版。每次构建会重新生成 `dist/`。
- 浏览器测试使用 `playwright-core` 和本机 Chrome。它在独立的临时浏览器上下文里操作游戏，默认验收离线版，`--served` 会临时启动并关闭 Vite 预览。可在 PowerShell 中用 `$env:PUPPY_BROWSER = 'msedge'` 改用本机 Edge 通道。
- 追加 `--all-stories` 会继续换装、回访，验证全部 40 段故事和刷新后的日记。追加 `--all-gates` 会双向走完 11 条街道。运行 `npm run test:browser -- --all-stories --all-gates` 检查完整离线版，末尾加 `--served` 检查网页部署版。
- 需要截图可运行 `npm run test:browser -- --screenshots`，截图写入 `dist/checks/`。只检查移动、换装、触控、相册和存档可追加 `--controls-only`。手动看生产网页使用 `npm run preview`。

### 发布网页版

推送到 `main` 后，[GitHub Actions](./.github/workflows/pages.yml) 会安装依赖、运行测试并构建网页。检查通过后，GitHub Pages 会发布网页入口、脚本、样式和游戏用图。离线版和测试截图留在构建目录中。也可以在 [Actions 页面](https://github.com/hansicong97/PuppyDressUp/actions/workflows/pages.yml) 查看部署进度或手动重跑。

### 存档

进度保存在浏览器 localStorage，相册保存在 IndexedDB。进入游戏会尝试读取同一来源下的旧版 v1、v2 进度，保留旧键。旧版只存过文字的留影会保留成日记记录。离线文件与不同网址之间不共享存档。移动文件、更换浏览器或清除网站数据可能使原记录不可见。重要照片请点「下载照片」。禁用存储时仍能试玩，相册仅在本次会话内有效。

## 项目结构

游戏使用 TypeScript、Vite 和 Canvas 2D。街区、道路和互动位置定义在 [townMap.ts](./src/data/townMap.ts)，小狗、衣物和步态分别由 [puppy.ts](./src/game/puppy.ts) 和 [gait.ts](./src/game/gait.ts) 绘制和计算。更多细节见[视觉与操作设计](./docs/town-art-direction.md)和[维护入口](./docs/town-upgrade.md#维护入口)。

## 许可证

本项目采用 [BSD 零条款许可证（0BSD）](./LICENSE)。允许使用、修改、商用和再分发，无需保留署名或许可证文本。第三方依赖遵循各自的许可证。
