# Christmas Suitcase House · 3D 圣诞小屋

基于 Vite + Three.js 的单页交互白模。默认素材均由代码生成，不需要下载模型就能运行。

## 本地启动（Windows，最简单）

1. 同时按键盘上的 `Windows` 键和 `E` 键，打开「文件资源管理器」。
2. 点窗口上方的地址栏，把 `G:\GITHUB\christmas-suitcase-house` 复制进去，按回车。
3. 在文件夹里找到 `START_HERE.cmd`，双击它。会出现一个黑色命令窗口，请保留它。
4. 等几秒钟，网页通常会在浏览器里自动打开。如果没有自动打开，打开 Chrome 或 Edge，在最上方的地址栏输入 `http://127.0.0.1:5173/`，按回车。
5. 看完后关闭黑色命令窗口，网页服务就会停止。下次想看，再双击 `START_HERE.cmd`。

**不要直接双击 `index.html`。**这个项目需要通过启动脚本运行，直接打开 HTML 文件不能正确加载 3D 代码。

当前工作区已经装好了依赖，正常情况下不需要安装任何其他东西。若将项目复制到另一台电脑，脚本会尝试用 npm 安装依赖；若黑色窗口提示 `Node.js is missing`，请到 [Node.js 官网](https://nodejs.org/en/download/) 选择 Windows Installer 安装，安装完成后重新双击脚本。若黑色窗口提示 `port 5173 is already in use`，先关闭之前打开的启动窗口，再双击脚本。

熟悉终端后也可以运行 `pnpm dev`。生产构建用 `pnpm build`。

## 文件结构

```text
config/assetsConfig.js  图片、祝福文案、GLB 路径
config/drinkConfig.js   热饮选项、占位图片路径、默认组合、命名与圣诞签文
src/drinkPreview.js     SVG 五层实时预览
src/drinkPanel.js       调配、随机、保存与签文界面
src/drink3d.js          模块化 3D 杯子、配料与热气
src/giftWrapping.js     礼盒包装色卡与程序化图案
src/scene.js           箱体、家具、材质、光照、雪与占位模型
src/main.js            相机、鼠标交互、弹窗与状态控制
src/style.css          页面 UI
index.html             页面入口
START_HERE.cmd         Windows 双击启动器
```

## 审阅方法

- 鼠标拖动旋转、滚轮缩放。右上角切换灯光和窗外飘雪。
- 点击叉子、照片、茶几热饮杯或原料、礼盒测试弹窗。夜光挂件只定位查看，唱片机为装饰。
- 点击小猫进入接管模式，拖动摆放，再点小猫抚摸；点空白处退出。

## 后续素材

将素材放入 `public/images/`、`public/models/` 或 `public/audio/`，然后在 [`config/assetsConfig.js`](config/assetsConfig.js) 填入路径。复杂模型建议提供 GLB/GLTF。照片卡片只展示图片，未提供换图按钮；早前保存在当前浏览器的照片仍会被读取。

## 圣诞热饮特调

点击茶几杯子或左侧「调杯热饮」，自由选择杯子、基底、配料和装饰；「随机特调」可一次随机四项。「端上茶几」显示专属名称与签文，并保存至当前浏览器的 `localStorage`，刷新后恢复。调配时 3D 杯子实时预览，未确认便关闭会恢复上次端上的组合。

四组选项共 192 种组合，均在 [`config/drinkConfig.js`](config/drinkConfig.js) 管理。每项 `customImage` 留空时使用 SVG；可填写 `/images/xxx.png` 来覆盖对应的二维图层。图片应是透明背景的 512 × 512 PNG，杯口中心坐标约 `(240, 244)`，与程序化图层保持相同位置。3D 对应的几何外观在 `src/drink3d.js` 修改。

验证命令：`node scripts/check-drinks.mjs`。开发服务器启动后，可访问 `/scripts/drink-review.html` 单独检查二维与三维杯子的同步。

## 加载性能与小猫视频

`config/performanceConfig.js` 管理渲染像素预算、帧率、模型并发数和阴影更新频率。页面先展示初版场景，再以最多两个并发任务加载模型；静态重复部件采用实例化绘制。材质通过异步预热准备，环境遮蔽使用半分辨率，弹窗打开时降低背景绘制频率。加载时右下角显示实际模型完成数量。

小猫视频位于 `public/videos/`，按钮名称与路径在 `config/catVideoConfig.js`。视频在点击文字按钮后才设置地址、加载播放；切换和关闭卡片会停止并卸载旧视频。没有点击时不加载视频，播放完成后不自动循环。

五段视频首帧封面位于 `public/images/cat-posters/`，对应 `catVideoConfig` 的 `poster`。更新视频后可用 `node scripts/extract-cat-posters.mjs "ffmpeg可执行文件路径"` 重新提取。书桌台灯的范围、亮度、方向集中在 `config/lightingConfig.js` 的 `deskLamp`。

检查：`node scripts/check-performance.mjs`、`node scripts/check-cat-videos.mjs`。结构统计 `node scripts/profile-scene.mjs` 不包含实际 GPU 和网络耗时，不应当作网页加载秒数。

当前版本用于审阅空间比例与交互路径。家具、猫咪、圣诞树等为初版几何体，细节造型和动画会随你后续提供的模型继续调整。
