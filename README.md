# 谭义 · 博士生个人主页

一个纯 HTML/CSS/少量 JavaScript 的静态学术主页，无任何框架，可部署到 GitHub Pages。

## 本地预览

直接用浏览器打开 `index.html` 即可。首屏每 14 秒换景，右下角可暂停或切换，触屏支持左右轻扫。左下角可进入纯风景模式，再按一次或按 Esc 退出。系统开启减少动态效果时默认暂停。点击学术章节和相册可展开详情。

## 部署到 GitHub Pages

1. 在 GitHub 网页上新建一个仓库（例如 `academic-homepage`），不要勾选“Add a README”。
2. 在本目录执行（把 `你的用户名` 和 `仓库名` 换成实际的）：

   ```bash
   git remote add origin https://github.com/你的用户名/仓库名.git
   git branch -M main
   git push -u origin main
   ```

3. 打开 GitHub 仓库页面 → Settings → Pages：
   - Source 选择 **Deploy from a branch**
   - Branch 选择 **main**，目录选择 **/ (root)**
   - 点击 Save
4. 稍等一两分钟，网站地址为：

   `https://你的用户名.github.io/仓库名/`

## 修改说明

- 全文搜索「【」即可找到需要替换的占位内容（姓名、论文、项目、荣誉等）。
- 相册（轮播模式）：照片放在本地 `albums/` 文件夹（按文件夹分类，支持中文名）。
  新增或删除照片后，运行 `python build_album.py` 重新生成网页相册资源
  （自动压缩图片，输出 `assets/albums/<文件夹>/` 与索引文件
  `index.json`、`albums.json`、`local.js`），然后提交推送即可。
- 相册描述：编辑根目录 `album_descriptions.json`（键为相册名，值为简短
  markdown 文本，支持 `**加粗**`、`*斜体*`、`- 列表`），会显示在相册标题下。
- 头像与头部风景图：替换 `assets/` 下的图片后，修改 `index.html` 中的路径。

## 更新相册的完整流程

```bash
python build_album.py            # 1. 压缩照片并生成索引（index.json + albums.json）
git add -A
git commit -m "更新相册"
git push                         # 2. 推送后 GitHub Pages 自动重新部署
```

## 维护首页

- 浏览器直接打开本地页面时会读取 `assets/albums/local.js`，通过 HTTP 访问时读取 `assets/albums/albums.json`。两份文件由同一脚本生成。相册折叠时显示的三张封面在 `index.html` 的 `album-strip` 中设置，移除相关照片后请一并更新。
- 首屏三张风景图在 `index.html` 的 `landscapes` 中设置。海面、草地、山景均为 AI 生成。海面分为横幅和竖版两种构图。图名可在中英文词典的 `scene.0` 至 `scene.2` 中编辑。
- 页面样式见 `assets/home.css`，相册和日历样式见 `assets/widgets.css`，页面滚动交互见 `assets/home.js`，风景和飞鸟动画见 `assets/landscapes.js`。部署时请完整保留 `assets` 目录。
- 研究区的三个方向共用一组可拖动的概念示意图，绘制和交互逻辑见 `assets/research.js`。图形仅用于说明主题，不对应实测结构或计算轨迹。
- Manrope 字体和 Phosphor 图标的许可文件位于 `assets` 目录。
