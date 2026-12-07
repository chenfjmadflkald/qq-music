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
- `images/`：本地 SVG 封面和头像；`fonts/`：本地 iconfont 字体。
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
- 不使用带文字的页面截图代替界面；封面 SVG 只包含装饰图形。
- Git 提交采用 `feat:`、`fix:`、`docs:`、`test:` 前缀，按功能拆分，不一次性提交全部后续改动。
