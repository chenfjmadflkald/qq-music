<!-- 姓名：chenfu 学号：24001010609 时间：2026-12-07 -->
# 数据库设计与重建文档

数据库：`chenfu_qqmusic`；字符集：`utf8mb4`；引擎：InnoDB。完整可执行 SQL 位于 `24001010609-chenfu.sql`，源文件为 `backend/chenfu-schema.sql`。

## 1. 重建方式

方式一（推荐）：配置好 Node.js 与 MySQL 后执行：

```powershell
npm install
npm run init
```

方式二（MySQL 客户端）：

```powershell
mysql -u root -p < 24001010609-chenfu.sql
```

默认连接为 `root / Chenfu123`，可用 `DB_HOST`、`DB_PORT`、`DB_USER`、`DB_PASSWORD` 环境变量覆盖。初始化脚本使用 `CREATE TABLE IF NOT EXISTS` 和 `INSERT IGNORE`，重复执行不会清空业务数据。

## 2. 实体关系

- 一个用户可收藏多首歌曲，一首歌曲可被多个用户收藏：`chenfu_favorites` 多对多关联。
- 一张歌单包含多首歌曲，一首歌曲可进入多张歌单：`chenfu_playlist_songs` 多对多关联，`sort_order` 控制歌单内顺序。
- 一个用户有多条播放记录：`chenfu_history`；删除用户或歌曲时关联记录级联删除。

```text
chenfu_users ──< chenfu_favorites >── chenfu_songs
     │                                     │
     └──< chenfu_history >─────────────────┘
chenfu_playlists ──< chenfu_playlist_songs >── chenfu_songs
```

## 3. 数据表字段

### chenfu_users（用户）

| 字段 | 类型 | 说明 |
|---|---|---|
| id | INT PK AI | 用户 ID |
| username | VARCHAR(30) UNIQUE | 登录账号 |
| nickname | VARCHAR(30) | 昵称 |
| password_hash | VARCHAR(100) | bcrypt 哈希，不存明文 |
| avatar | VARCHAR(255) | 本地头像路径 |
| role | ENUM(user,admin) | 权限角色 |
| status | TINYINT | 1 正常，0 停用 |
| created_at | TIMESTAMP | 注册时间 |

### chenfu_songs（歌曲）

| 字段 | 类型 | 说明 |
|---|---|---|
| id | INT PK AI | 歌曲 ID |
| title / artist / album | VARCHAR | 歌名、歌手、专辑 |
| cover / audio_url | VARCHAR(255) | 本地封面、音频路径 |
| genre | VARCHAR(30) | 流派，支持筛选与统计 |
| duration | INT | 标注时长（秒） |
| description / lyrics | TEXT | 详情简介与歌词 |
| plays | BIGINT | 播放量，详情请求自动加 1 |
| release_date | DATE | 发行日期 |
| status | TINYINT | 前台上下架状态 |
| created_at | TIMESTAMP | 创建时间 |

索引：`chenfu_song_search(title, artist)`、`chenfu_song_genre(genre)`。

### chenfu_playlists（歌单）

字段为 `id`、`title`、`subtitle`、`cover`、`category`、`description`、`plays`、`created_at`；`category` 用于前台分类和后台搜索。

### chenfu_playlist_songs（歌单歌曲关联）

| 字段 | 类型 | 说明 |
|---|---|---|
| playlist_id | INT PK/FK | 歌单 ID，级联删除 |
| song_id | INT PK/FK | 歌曲 ID，级联删除 |
| sort_order | INT | 歌曲展示顺序 |

联合主键 `(playlist_id, song_id)` 防止同一歌曲重复加入同一歌单。

### chenfu_favorites（收藏）

联合主键 `(user_id, song_id)`，`created_at` 记录收藏时间；两个外键分别关联用户和歌曲。

### chenfu_history（播放记录）

字段为 `id`、`user_id`、`song_id`、`played_at`；索引 `chenfu_history_user(user_id, played_at)` 用于查询个人最近播放。

## 4. 测试数据

初始化 SQL 包含：

- `chenfu_users`：3 个账号。管理员 `chenfu / 123456`，学生 `24001010609 / 123456`，普通用户 `musicfan / 123456`。SQL 内只保存 bcrypt 哈希。
- `chenfu_songs`：初始 16 首华语歌曲，覆盖流行、摇滚、说唱、民谣、经典、电子 6 个流派，含详情简介、歌词、播放量和发行日期；后续通过后台新增的歌曲会同步到 GitHub Pages 演示数据，实际数量以数据库为准。
- `chenfu_playlists`：8 张歌单，覆盖推荐、华语、流行、情绪、学习、运动分类。
- `chenfu_playlist_songs`：36 条排序关联，保证每张歌单详情有多首歌曲。
- `chenfu_favorites`：学生账号预置 3 首收藏，便于验证个人中心。
- `chenfu_history`：由真实播放操作生成，便于验证最近播放和空状态。

## 5. 安全与约束

- 所有运行期 SQL 使用 mysql2 参数化查询；排序字段和后台表名通过白名单选择，不能由客户端注入。
- 注册与后台新建/重置密码使用 bcrypt（cost 10）；登录通过 `bcrypt.compare` 验证。
- 用户角色和状态由后台接口校验，JWT 不保存密码。
- 后台禁止删除当前登录管理员；外键保证关联数据一致性。
