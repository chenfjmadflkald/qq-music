<!-- 姓名：chenfu 学号：24001010609 时间：2026-12-07 -->
# agents.md — 项目开发规则

## 1. 基本信息

- 项目：QQ 音乐移动端高还原三级项目。
- 姓名：chenfu；学号：24001010609。
- 技术：HTML5、CSS3、原生 JavaScript（ES6+）、Node.js、Express、MySQL。
- 禁止引入 Vue、React、jQuery、Bootstrap、UI 组件库、CSS 框架与任何 CDN 资源。

## 2. 命名约定

- CSS 类名：统一使用 `chenfu-功能-部位`，例如 `chenfu-song-row`。
- JavaScript 变量与函数：统一使用 `chenfu` 开头的 camelCase，例如 `chenfuLoadSongs`。
- 数据库表：统一使用 `chenfu_实体` 的 snake_case，例如 `chenfu_songs`。
- 通用资源：统一使用 `chenfu-用途.扩展名`；课程规定页面保留 `index.html`、`list.html` 等英文文件名。
- 常量使用 `CHENFU_大写蛇形`，接口路径保持小写与 RESTful 风格。

## 3. 目录约定

- 根目录：前台 HTML 页面、项目说明与课程提交文档。
- `css/`：共享外部样式 `chenfu.css`，所有页面必须引用。
- `js/`：公共模块与页面脚本，后台脚本单独命名。
- `images/`：本地封面照片（JPG）与 SVG 图标、头像；`fonts/`：本地 iconfont 字体。
- `assets/`：本地试听音频；`backend/`：Express 接口、鉴权与 SQL。
- 禁止提交 `node_modules/`、`.env`、日志、缓存和无关文件。

## 4. 代码风格

- 使用 2 空格缩进、单引号、ES Module 与语义化 HTML；布局只使用 Flex/Grid，不使用 float。
- 每个代码文件头部注释写明“姓名 chenfu、学号 24001010609、时间 2026-12-07”；JSON 使用 `_comment` 字段记录。
- 页面脚本按“加载数据 → 渲染 → 绑定事件”组织；异步函数必须处理失败状态。
- 用户输入在服务端校验，SQL 使用参数化查询；渲染动态文本前使用 `chenfuEscape`。
- 修改数据后刷新对应列表，不通过写死 HTML 模拟数据变化。

## 5. 接口与鉴权

- 响应统一为 `{ "code": 0, "message": "ok", "data": {} }`。
- 列表响应包含 `list/total/page/size`；详情通过 URL 的 `id` 获取。
- token 放在 `Authorization: Bearer <token>`；401 清除登录状态，后台未登录跳转登录页。
- 后台写接口必须经过 `chenfuRequireAuth` 和 `chenfuRequireAdmin`。

## 6. 资源与提交

- 图片、图标、字体、音频全部本地引用，不新增在线资源链接。
- 不使用带文字的页面截图代替界面；封面可使用本地照片，但不得包含第三方版权素材或水印。
- Git 提交采用 `feat:`、`fix:`、`docs:`、`test:` 前缀，按功能拆分，不一次性提交全部后续改动。
- 本地后台 CRUD 的自动同步只允许提交 `js/chenfu-demo-data.js`，不得携带其他暂存或未暂存改动，不得强制推送；同步失败不能回滚已完成的 MySQL 业务操作。

## 7. AI 协作与提示词记录

- 统一记录文件：根目录 [24001010609-chenfu-prompt.md](24001010609-chenfu-prompt.md)，采用指导书规定的提交物命名，不得再新建重复的 `prompt.md`。
- 每次使用 AI 修改代码、样式、接口或文档后，必须在该文件追加一条记录，内容包含：序号与标题、时间、使用模型、提示词全文、产出文件、验证与人工修改。
- 记录只追加不覆盖，编号连续；提示词条数不得少于 10 条，当前已记录 15 条。
- 记录必须与代码和 Git 提交一致，禁止虚构未实现的功能；未配置密钥的大模型功能需注明“本地降级模式”。
- 端口、部署方式、启动脚本、发布地址等变更，需同时同步 README 和对应文档，并在记录中写明原因。
- 新增顶层文件前先确认是否必要，避免出现与项目无关的文件导致评分扣分。
