<!-- 姓名：chenfu 学号：24001010609 时间：2026-12-07 -->
# QQ 音乐接口文档

基础地址：`http://localhost:8609`。所有接口返回 JSON，统一结构如下；非零 code 配合对应 HTTP 状态码。

```json
{ "code": 0, "message": "ok", "data": {} }
```

需要登录的接口在请求头添加：`Authorization: Bearer <token>`。后台接口还要求用户 `role=admin`，未登录返回 401，非管理员返回 403。

## 1. 首页聚合

- 方法/路径：`GET /api/home`
- 参数：无。
- 返回：推荐歌单、热门歌曲、最新歌曲。

```json
{ "code": 0, "message": "ok", "data": { "playlists": [{ "id": 1, "title": "每日推荐：今天也要好心情", "cover": "/images/chenfu-cover-11.jpg", "song_count": 6 }], "songs": [], "latest": [] } }
```

## 2. 歌曲分页列表

- 方法/路径：`GET /api/songs?page=1&size=8&genre=流行&sort=popular&keyword=周杰伦`
- 参数：`page` 默认 1，`size` 默认 8；`genre`、`keyword` 可省略；`sort` 支持 `popular/latest`。

```json
{ "code": 0, "message": "ok", "data": { "list": [{ "id": 1, "title": "晴天", "artist": "周杰伦", "album": "叶惠美", "genre": "流行", "duration": 269, "plays": 12863400 }], "total": 16, "page": 1, "size": 8 } }
```

## 3. 歌曲详情

- 方法/路径：`GET /api/songs/:id`，示例 `GET /api/songs/1`。
- 返回完整歌曲、歌词和相同流派的相关推荐；每次请求播放量加 1。

```json
{ "code": 0, "message": "ok", "data": { "id": 1, "title": "晴天", "artist": "周杰伦", "description": "熟悉的吉他前奏响起……", "lyrics": "故事的小黄花\n从出生那年就飘着", "audio_url": "/assets/chenfu-preview.mp3", "related": [] } }
```

## 4. 歌单分页列表

- 方法/路径：`GET /api/playlists?page=1&size=12&category=华语`
- 返回歌单及关联歌曲数量。

```json
{ "code": 0, "message": "ok", "data": { "list": [{ "id": 3, "title": "周杰伦的青春纪念册", "category": "华语", "song_count": 4, "plays": 3286000 }], "total": 2, "page": 1, "size": 12 } }
```

## 5. 歌单详情

- 方法/路径：`GET /api/playlists/:id`，示例 `GET /api/playlists/1`。
- 返回歌单完整简介、按 `sort_order` 排序的歌曲和相关歌单。

```json
{ "code": 0, "message": "ok", "data": { "id": 1, "title": "每日推荐：今天也要好心情", "description": "从清晨到夜晚……", "songs": [{ "id": 11, "title": "若月亮没来", "artist": "王宇宙Leto / 乔浚丞" }], "related": [] } }
```

## 6. 综合搜索

- 方法/路径：`GET /api/search?keyword=周杰伦`
- 参数：`keyword` 必填；匹配歌曲名、歌手、专辑和歌单标题/副标题/分类。

```json
{ "code": 0, "message": "ok", "data": { "songs": [{ "id": 1, "title": "晴天", "artist": "周杰伦" }], "playlists": [{ "id": 3, "title": "周杰伦的青春纪念册" }], "total": 5 } }
```

## 7. 注册

- 方法/路径：`POST /api/auth/register`
- 请求体：

```json
{ "username": "chenfu2026", "nickname": "chenfu", "password": "chenfu123" }
```

- 校验：账号 4–20 位字母/数字/下划线；昵称 2–20 字符；密码 6–20 位且含字母和数字；账号唯一；密码使用 bcrypt 哈希。
- 成功 HTTP 201：

```json
{ "code": 0, "message": "注册成功", "data": { "token": "eyJhbGciOiJIUzI1NiIs...", "user": { "id": 4, "username": "chenfu2026", "nickname": "chenfu", "role": "user" } } }
```

## 8. 登录与当前用户

- 登录：`POST /api/auth/login`

```json
{ "username": "chenfu", "password": "123456" }
```

```json
{ "code": 0, "message": "登录成功", "data": { "token": "eyJhbGciOiJIUzI1NiIs...", "user": { "id": 1, "username": "chenfu", "nickname": "chenfu", "role": "admin" } } }
```

- 当前用户：`GET /api/auth/me`，需要 token；返回当前账号公开字段。
- token 有效期 7 天，前端保存于 localStorage。

## 9. 收藏

| 方法 | 路径 | 说明 | 成功 data |
|---|---|---|---|
| GET | `/api/favorites` | 当前用户收藏列表 | `{ "list": [], "total": 3 }` |
| GET | `/api/favorites/ids` | 收藏歌曲 ID，用于心形状态 | `[1, 7, 11]` |
| POST | `/api/favorites/:songId` | 收藏歌曲，重复请求不重复插入 | `{ "favorited": true }` |
| DELETE | `/api/favorites/:songId` | 取消收藏 | `{ "favorited": false }` |

以上均需登录。示例：`POST /api/favorites/1`，无请求体。

## 10. 播放记录

- `POST /api/history/:songId`：需登录，记录一次播放，返回 `{ "code": 0, "message": "已记录", "data": null }`。
- `GET /api/history`：需登录，按最近时间返回去重后的最多 20 首歌曲。

```json
{ "code": 0, "message": "ok", "data": { "list": [{ "id": 1, "title": "晴天", "played_at": "2026-12-07 10:00:00" }], "total": 1 } }
```

## 11. AI 音乐推荐

- 方法/路径：`POST /api/ai/recommend`
- 请求：`{ "prompt": "适合学习时听的歌" }`，长度 2–300 字符。
- 配置 `LLM_API_KEY` 时由服务端调用大模型；否则 `mode=local` 使用本地流派匹配；调用异常时 `mode=fallback`。

```json
{ "code": 0, "message": "ok", "data": { "message": "为你推荐三首适合当前场景的歌曲。", "songs": [{ "id": 4, "title": "起风了", "artist": "买辣椒也用券" }], "mode": "local" } }
```

## 12. 后台统计

- 方法/路径：`GET /api/admin/stats`，需管理员 token。
- 返回歌曲、歌单、用户、播放与收藏总数，流派分布、近 7 天注册数据和热门 TOP5。

```json
{ "code": 0, "message": "ok", "data": { "counts": { "songs": 16, "playlists": 8, "users": 3, "plays": 200000000, "favorites": 3 }, "genres": [{ "name": "流行", "value": 10 }], "daily": [{ "date": "2026-12-07", "value": 1 }], "popular": [] } }
```

## 13. 后台通用 CRUD

实体 `:entity` 支持 `songs`、`playlists`、`users`，全部需要管理员 token。

| 方法 | 路径 | 参数/请求体 | 说明 |
|---|---|---|---|
| GET | `/api/admin/:entity?page=1&size=6&keyword=晴天` | 分页、关键词 | 列表、搜索 |
| GET | `/api/admin/:entity/:id` | 路径 id | 单条详情 |
| POST | `/api/admin/:entity` | 实体字段 JSON | 新增，成功 HTTP 201 |
| PUT | `/api/admin/:entity/:id` | 需要修改的字段 JSON | 编辑 |
| DELETE | `/api/admin/:entity/:id` | 路径 id | 删除 |

歌曲新增示例：

```json
{ "title": "测试歌曲", "artist": "chenfu", "album": "青春", "genre": "流行", "duration": 210, "plays": 0, "cover": "/images/chenfu-cover-01.jpg", "audio_url": "/assets/chenfu-preview.mp3", "description": "接口测试歌曲", "status": 1 }
```

用户新增示例：`{ "username": "testuser", "nickname": "测试用户", "password": "test123", "role": "user", "status": 1 }`。

歌单新增示例：`{ "title": "chenfu 的私藏", "subtitle": "学习时听", "category": "学习", "plays": 0 }`。

新增响应：`{ "code": 0, "message": "新增成功", "data": { "id": 17 } }`；修改/删除响应 message 分别为“修改成功”“删除成功”。重复用户名返回 409，删除当前管理员返回 400，不存在的记录返回 404。

## 14. 健康检查与错误示例

- `GET /api/health`：检查服务和 MySQL 连接。
- 未登录后台响应：HTTP 401，`{ "code": 401, "message": "请先登录", "data": null }`。
- 普通用户后台响应：HTTP 403，`{ "code": 403, "message": "需要管理员权限", "data": null }`。
