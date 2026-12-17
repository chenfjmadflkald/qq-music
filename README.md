<!-- 姓名：chenfu 学号：24001010609 时间：2026-12-07 -->
# QQ 音乐移动端高还原项目

- 姓名：**chenfu**
- 学号：**24001010609**
- 课程：《高级网页设计I》三级项目
- 还原路线：参考 QQ 音乐移动端的绿色品牌、推荐卡片、歌单、排行榜、底部导航、迷你播放器与旋转唱片界面，以原生 HTML/CSS 重新实现，不使用带文字截图代替页面。
- 发布状态：已托管至 GitHub 仓库 https://github.com/chenfjmadflkald/qq-music ，可直接 `git clone` 获取源码。
- 在线预览：https://chenfjmadflkald.github.io/qq-music/ （GitHub Pages 静态演示，数据由本地 MySQL 导出，登录、收藏与后台为前端模拟；完整功能请在本地运行 `npm start`）。

## 技术架构

前端使用 HTML5 + CSS3 + 原生 JavaScript ES Module，使用 Flex/Grid、transition、animation、Canvas、fetch、localStorage。后端采用路径 A：Node.js + Express + MySQL，使用 mysql2 参数化查询、bcrypt 密码哈希和 JWT 登录鉴权。图表由 Canvas 根据统计接口实时绘制，无图表静态写死。

```text
浏览器页面 → js/chenfu-api.js（fetch）→ Express REST API → MySQL
                                      ↘ JWT / bcrypt / 可选 LLM 服务
```

## 页面与功能

| 页面 | 功能 |
|---|---|
| `index.html` | 搜索胶囊、频道 Tab、海报卡自动轮播（Music Buddy/TOP Fav/Star Mix/New Songs/Daily 30/For You）、为你推荐、也在听、会员横幅、新歌 |
| `list.html` | 热门/最新榜单、流派筛选、歌单分类、分页 |
| `detail.html` | 通过 `?id=` 加载歌单详情、播放全部、整单收藏、相关推荐 |
| `player.html` | 本地音频、唱片动画、歌词联动、进度、上下首、收藏、下载、Canvas 频谱 |
| `search.html` | 实时搜索、歌曲/歌单结果、本地搜索历史、热门关键词 |
| `login.html` | 登录校验、密码可见切换、token 保持、登录回跳 |
| `register.html` | 昵称/账号/密码/确认密码/协议校验、注册后自动登录 |
| `profile.html` | 用户资料、收藏与播放统计、夜间模式、后台入口 |
| `vip.html` | 会员开通页：会员类型切换、套餐选择、升级横幅、更多会员推荐 |
| `xingguang.html` | 星光频道页：顶部频道 Tab、星光轮播、快捷入口、大家都在看卡片 |
| `shuage.html` | 刷歌页：沉浸式模糊封面、上下滑切歌、情绪模式、进度与播放控制、点赞收藏 |
| `video.html` | 视频页：发现/听见/直播等频道、全屏 MV、关注/点赞/收藏/分享、相关搜索 |
| `favorites.html` | 我喜欢、最近播放、播放全部 |
| `ai.html` | 心情/场景音乐推荐；支持服务端大模型与本地降级匹配 |
| `about.html` | 项目、学生信息、帮助与 AI 实现说明 |
| `admin.html` | 后台仪表盘、真实图表、歌曲/歌单/用户 CRUD、搜索分页、鉴权 |

## 本地运行

### 1. 环境要求

- Node.js 18 或更高版本（本项目已使用 Node.js 24 验证）。
- MySQL 8.0，默认连接 `127.0.0.1:3306`，用户 `root`，密码按本题配置为 `Chenfu123`。

如本机配置不同，可在启动前用环境变量覆盖：`DB_HOST`、`DB_PORT`、`DB_USER`、`DB_PASSWORD`、`DB_NAME`。

### 2. 安装、建库与启动

```powershell
npm install
npm run init
npm start
```

`npm run init` 会创建 `chenfu_qqmusic` 数据库、6 张数据表和测试数据，可重复执行且不会清空已有数据。

访问：

- 前台首页：http://localhost:8609/index.html
- 管理后台：http://localhost:8609/admin.html
- 健康检查：http://localhost:8609/api/health

### 3. 演示账号

| 权限 | 账号 | 密码 |
|---|---|---|
| 管理员 | `chenfu` | `123456` |
| 学生用户 | `24001010609` | `123456` |

登录管理员后，从“我的 → 内容管理后台”进入；也可直接访问后台地址。未登录或 token 失效会回到登录页。

### 4. 后台数据自动同步 GitHub

在 **本地后台** 新增、修改或删除歌曲、歌单、用户后，后端会重新查询 MySQL，生成 `js/chenfu-demo-data.js`，自动提交并推送该数据文件到 `origin/main`。每次同步只提交这个数据文件，不会携带其他未提交的代码改动。

- 推送成功后 GitHub Pages 会自动重新部署，通常稍等片刻再按 `Ctrl + F5` 即可看到新数据。
- 需要本机已配置可用的 Git 凭据；网络或推送失败时，业务数据仍保存在 MySQL，后台会提示“GitHub 同步失败”。
- 演示数据使用版本化 localStorage 键，线上版本更新后会读取最新数据；用户表只导出非敏感字段，不导出密码或密码哈希。
- GitHub Pages 在线页面本身仍是静态演示，在线页面里的修改只保存在当前浏览器，不会反向写入本地 MySQL。

## AI 推荐配置

不配置密钥时，`ai.html` 使用 MySQL 歌曲库进行本地场景匹配，界面和推荐流程可直接体验。需要实际调用大模型时，在服务端环境设置密钥后重启：

```powershell
$env:LLM_API_KEY="替换为你的密钥"
$env:LLM_BASE_URL="https://dashscope.aliyuncs.com/compatible-mode/v1"
$env:LLM_MODEL="qwen-plus"
npm start
```

密钥仅由 `backend/chenfu-service.js` 读取，不进入前端源码；请求使用兼容 OpenAI 的 `/chat/completions` 接口，模型不可用时返回热门歌曲降级推荐。

## 目录结构

```text
├── index.html / list.html / detail.html / player.html
├── search.html / login.html / register.html / profile.html
├── favorites.html / ai.html / about.html / admin.html
├── css/chenfu.css
├── js/chenfu-*.js
├── images/chenfu-*.jpg / *.svg
├── fonts/chenfu-icons.woff2
├── assets/chenfu-preview.mp3
├── backend/chenfu-server.js        服务入口：启动、静态资源、页面分发、错误处理
├── backend/chenfu-routes.js        全部 HTTP 接口（一行一个，方便答辩）
├── backend/chenfu-service.js       业务逻辑、SQL 与数据校验
├── backend/chenfu-auth.js          JWT 鉴权与统一响应
├── backend/chenfu-db.js
├── backend/chenfu-init.js
├── backend/chenfu-schema.sql
└── 24001010609-chenfu-*.md / .sql
```

## 验证与提交说明

```powershell
npm run check
npm run init
npm start
```

已覆盖 URL 详情传参、统一 JSON、列表/详情/搜索接口、登录态保持、密码哈希、后台 401/403 拦截、三实体 CRUD、Canvas 真实图表、6 种以上 JS 交互与 3 类动画。项目不包含 CDN，提交源码时不要包含 `node_modules` 和 `.env`。项目报告、1–3 分钟本人讲解 MP4 与公开发布地址需按课程要求另行完成。
