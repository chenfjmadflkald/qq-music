// 姓名：chenfu 学号：24001010609 时间：2026-12-07
// 业务逻辑层：只处理数据查询、校验与组装，不直接操作 req/res。
// 所有 HTTP 路由集中在 chenfu-routes.js，便于答辩时先看接口清单，再看具体实现。
import bcrypt from 'bcryptjs';
import { chenfuQuery } from './chenfu-db.js';
import { chenfuSignToken } from './chenfu-auth.js';
import { chenfuSyncGithub } from './chenfu-github-sync.js';

// 后台可管理的实体白名单：表名、可写字段、搜索字段、默认值与必填项
export const CHENFU_ADMIN_ENTITIES = {
  songs: {
    table: 'chenfu_songs',
    search: ['title', 'artist', 'album'],
    fields: ['title', 'artist', 'album', 'cover', 'audio_url', 'genre', 'duration', 'description', 'lyrics', 'plays', 'release_date', 'status'],
    defaults: { cover: '/images/chenfu-cover-01.jpg', audio_url: '/assets/chenfu-preview.mp3', genre: '流行', duration: 210, plays: 0, status: 1 },
    required: ['title', 'artist']
  },
  playlists: {
    table: 'chenfu_playlists',
    search: ['title', 'subtitle', 'category'],
    fields: ['title', 'subtitle', 'cover', 'category', 'description', 'plays'],
    defaults: { cover: '/images/chenfu-cover-02.jpg', category: '推荐', plays: 0 },
    required: ['title']
  },
  users: {
    table: 'chenfu_users',
    search: ['username', 'nickname'],
    fields: ['username', 'nickname', 'avatar', 'role', 'status'],
    defaults: { avatar: '/images/chenfu-avatar.svg', role: 'user', status: 1 },
    required: ['username', 'nickname']
  }
};

// 统一的业务返回结构与业务异常
export function chenfuOk(chenfuData, chenfuMessage = 'ok', chenfuStatus = 200) {
  return { data: chenfuData, message: chenfuMessage, status: chenfuStatus };
}

export function chenfuFail(chenfuMessage, chenfuStatus = 400) {
  const chenfuError = new Error(chenfuMessage);
  chenfuError.chenfuStatus = chenfuStatus;
  return chenfuError;
}

async function chenfuAfterAdminWrite() {
  try {
    return await chenfuSyncGithub();
  } catch (chenfuError) {
    console.error('[GitHub 同步失败]', chenfuError.message);
    return { ok: false, message: '数据已保存，但 GitHub 同步失败' };
  }
}

export function chenfuPagination(chenfuReq, chenfuDefaultSize = 10) {
  const chenfuPage = Math.max(1, Number.parseInt(chenfuReq.query.page, 10) || 1);
  const chenfuSize = Math.min(50, Math.max(1, Number.parseInt(chenfuReq.query.size, 10) || chenfuDefaultSize));
  return { chenfuPage, chenfuSize, chenfuOffset: (chenfuPage - 1) * chenfuSize };
}

export function chenfuPublicUser(chenfuUser) {
  return {
    id: chenfuUser.id,
    username: chenfuUser.username,
    nickname: chenfuUser.nickname,
    avatar: chenfuUser.avatar,
    role: chenfuUser.role
  };
}

// ---------- 基础与鉴权 ----------

export async function chenfuHealth() {
  await chenfuQuery('SELECT 1');
  return chenfuOk({ service: 'chenfu-qq-music', database: 'connected', time: new Date().toISOString() });
}

export async function chenfuRegister(chenfuBody) {
  const chenfuUsername = String(chenfuBody.username || '').trim();
  const chenfuNickname = String(chenfuBody.nickname || '').trim();
  const chenfuPassword = String(chenfuBody.password || '');
  if (!/^[A-Za-z0-9_]{4,20}$/.test(chenfuUsername)) throw chenfuFail('用户名需为 4–20 位字母、数字或下划线');
  if (chenfuNickname.length < 2 || chenfuNickname.length > 20) throw chenfuFail('昵称需为 2–20 个字符');
  if (!/^(?=.*[A-Za-z])(?=.*\d).{6,20}$/.test(chenfuPassword)) throw chenfuFail('密码需为 6–20 位且包含字母和数字');
  const chenfuExists = await chenfuQuery('SELECT id FROM chenfu_users WHERE username = ?', [chenfuUsername]);
  if (chenfuExists.length) throw chenfuFail('该用户名已注册', 409);
  const chenfuHash = await bcrypt.hash(chenfuPassword, 10);
  const chenfuResult = await chenfuQuery(
    'INSERT INTO chenfu_users (username, nickname, password_hash) VALUES (?, ?, ?)',
    [chenfuUsername, chenfuNickname, chenfuHash]
  );
  const chenfuUser = { id: chenfuResult.insertId, username: chenfuUsername, nickname: chenfuNickname, avatar: '/images/chenfu-avatar.svg', role: 'user' };
  return chenfuOk({ token: chenfuSignToken(chenfuUser), user: chenfuUser }, '注册成功', 201);
}

export async function chenfuLogin(chenfuBody) {
  const chenfuUsername = String(chenfuBody.username || '').trim();
  const chenfuPassword = String(chenfuBody.password || '');
  const chenfuUsers = await chenfuQuery('SELECT * FROM chenfu_users WHERE username = ?', [chenfuUsername]);
  if (!chenfuUsers.length || !(await bcrypt.compare(chenfuPassword, chenfuUsers[0].password_hash))) {
    throw chenfuFail('账号或密码不正确');
  }
  if (chenfuUsers[0].status !== 1) throw chenfuFail('该账号已停用', 403);
  const chenfuUser = chenfuPublicUser(chenfuUsers[0]);
  return chenfuOk({ token: chenfuSignToken(chenfuUser), user: chenfuUser }, '登录成功');
}

export function chenfuMe(chenfuUser) {
  return chenfuOk(chenfuPublicUser(chenfuUser));
}

// ---------- 首页、歌曲、歌单与搜索 ----------

export async function chenfuHome() {
  const chenfuPlaylists = await chenfuQuery(`SELECT p.*, COUNT(ps.song_id) AS song_count
    FROM chenfu_playlists p LEFT JOIN chenfu_playlist_songs ps ON p.id = ps.playlist_id
    GROUP BY p.id ORDER BY p.plays DESC LIMIT 6`);
  const chenfuSongs = await chenfuQuery('SELECT * FROM chenfu_songs WHERE status = 1 ORDER BY plays DESC LIMIT 8');
  const chenfuLatest = await chenfuQuery('SELECT * FROM chenfu_songs WHERE status = 1 ORDER BY release_date DESC LIMIT 6');
  return chenfuOk({ playlists: chenfuPlaylists, songs: chenfuSongs, latest: chenfuLatest });
}

export async function chenfuListSongs(chenfuReq) {
  const { chenfuPage, chenfuSize, chenfuOffset } = chenfuPagination(chenfuReq, 8);
  const chenfuKeyword = String(chenfuReq.query.keyword || '').trim();
  const chenfuGenre = String(chenfuReq.query.genre || '').trim();
  const chenfuSort = chenfuReq.query.sort === 'latest' ? 'release_date DESC' : 'plays DESC';
  const chenfuConditions = ['status = 1'];
  const chenfuParams = [];
  if (chenfuKeyword) {
    chenfuConditions.push('(title LIKE ? OR artist LIKE ? OR album LIKE ?)');
    chenfuParams.push(`%${chenfuKeyword}%`, `%${chenfuKeyword}%`, `%${chenfuKeyword}%`);
  }
  if (chenfuGenre && chenfuGenre !== '全部') {
    chenfuConditions.push('genre = ?');
    chenfuParams.push(chenfuGenre);
  }
  const chenfuWhere = `WHERE ${chenfuConditions.join(' AND ')}`;
  const [chenfuTotal] = await chenfuQuery(`SELECT COUNT(*) AS total FROM chenfu_songs ${chenfuWhere}`, chenfuParams);
  const chenfuList = await chenfuQuery(
    `SELECT * FROM chenfu_songs ${chenfuWhere} ORDER BY ${chenfuSort}, id ASC LIMIT ${chenfuSize} OFFSET ${chenfuOffset}`,
    chenfuParams
  );
  return chenfuOk({ list: chenfuList, total: chenfuTotal.total, page: chenfuPage, size: chenfuSize });
}

export async function chenfuSongDetail(chenfuSongId) {
  const chenfuSongs = await chenfuQuery('SELECT * FROM chenfu_songs WHERE id = ? AND status = 1', [chenfuSongId]);
  if (!chenfuSongs.length) throw chenfuFail('歌曲不存在', 404);
  await chenfuQuery('UPDATE chenfu_songs SET plays = plays + 1 WHERE id = ?', [chenfuSongId]);
  const chenfuRelated = await chenfuQuery(
    'SELECT id, title, artist, cover, duration, plays FROM chenfu_songs WHERE genre = ? AND id != ? AND status = 1 LIMIT 4',
    [chenfuSongs[0].genre, chenfuSongId]
  );
  return chenfuOk({ ...chenfuSongs[0], related: chenfuRelated });
}

export async function chenfuListPlaylists(chenfuReq) {
  const { chenfuPage, chenfuSize, chenfuOffset } = chenfuPagination(chenfuReq, 12);
  const chenfuCategory = String(chenfuReq.query.category || '').trim();
  const chenfuWhere = chenfuCategory && chenfuCategory !== '全部' ? 'WHERE p.category = ?' : '';
  const chenfuParams = chenfuWhere ? [chenfuCategory] : [];
  const [chenfuTotal] = await chenfuQuery(`SELECT COUNT(*) AS total FROM chenfu_playlists p ${chenfuWhere}`, chenfuParams);
  const chenfuList = await chenfuQuery(
    `SELECT p.*, COUNT(ps.song_id) AS song_count FROM chenfu_playlists p
     LEFT JOIN chenfu_playlist_songs ps ON p.id = ps.playlist_id ${chenfuWhere}
     GROUP BY p.id ORDER BY p.plays DESC LIMIT ${chenfuSize} OFFSET ${chenfuOffset}`,
    chenfuParams
  );
  return chenfuOk({ list: chenfuList, total: chenfuTotal.total, page: chenfuPage, size: chenfuSize });
}

export async function chenfuPlaylistDetail(chenfuPlaylistId) {
  const chenfuPlaylists = await chenfuQuery('SELECT * FROM chenfu_playlists WHERE id = ?', [chenfuPlaylistId]);
  if (!chenfuPlaylists.length) throw chenfuFail('歌单不存在', 404);
  const chenfuSongs = await chenfuQuery(
    `SELECT s.* FROM chenfu_playlist_songs ps JOIN chenfu_songs s ON ps.song_id = s.id
     WHERE ps.playlist_id = ? AND s.status = 1 ORDER BY ps.sort_order ASC`,
    [chenfuPlaylistId]
  );
  const chenfuRelated = await chenfuQuery('SELECT id, title, subtitle, cover, plays FROM chenfu_playlists WHERE id != ? ORDER BY plays DESC LIMIT 3', [chenfuPlaylistId]);
  return chenfuOk({ ...chenfuPlaylists[0], songs: chenfuSongs, related: chenfuRelated });
}

export async function chenfuSearch(chenfuReq) {
  const chenfuKeyword = String(chenfuReq.query.keyword || '').trim();
  if (!chenfuKeyword) return chenfuOk({ songs: [], playlists: [], total: 0 });
  const chenfuLike = `%${chenfuKeyword}%`;
  const chenfuSongs = await chenfuQuery(
    'SELECT * FROM chenfu_songs WHERE status = 1 AND (title LIKE ? OR artist LIKE ? OR album LIKE ?) ORDER BY plays DESC LIMIT 30',
    [chenfuLike, chenfuLike, chenfuLike]
  );
  const chenfuPlaylists = await chenfuQuery(
    'SELECT * FROM chenfu_playlists WHERE title LIKE ? OR subtitle LIKE ? OR category LIKE ? ORDER BY plays DESC LIMIT 10',
    [chenfuLike, chenfuLike, chenfuLike]
  );
  return chenfuOk({ songs: chenfuSongs, playlists: chenfuPlaylists, total: chenfuSongs.length + chenfuPlaylists.length });
}

// ---------- 收藏与播放记录 ----------

export async function chenfuListFavorites(chenfuUser) {
  const chenfuList = await chenfuQuery(
    `SELECT s.*, f.created_at AS favorited_at FROM chenfu_favorites f JOIN chenfu_songs s ON f.song_id = s.id
     WHERE f.user_id = ? ORDER BY f.created_at DESC`,
    [chenfuUser.id]
  );
  return chenfuOk({ list: chenfuList, total: chenfuList.length });
}

export async function chenfuFavoriteIds(chenfuUser) {
  const chenfuRows = await chenfuQuery('SELECT song_id FROM chenfu_favorites WHERE user_id = ?', [chenfuUser.id]);
  return chenfuOk(chenfuRows.map((chenfuRow) => chenfuRow.song_id));
}

export async function chenfuAddFavorite(chenfuUser, chenfuSongId) {
  await chenfuQuery('INSERT IGNORE INTO chenfu_favorites (user_id, song_id) VALUES (?, ?)', [chenfuUser.id, chenfuSongId]);
  return chenfuOk({ favorited: true }, '已收藏');
}

export async function chenfuRemoveFavorite(chenfuUser, chenfuSongId) {
  await chenfuQuery('DELETE FROM chenfu_favorites WHERE user_id = ? AND song_id = ?', [chenfuUser.id, chenfuSongId]);
  return chenfuOk({ favorited: false }, '已取消收藏');
}

export async function chenfuListHistory(chenfuUser) {
  const chenfuList = await chenfuQuery(
    `SELECT s.*, MAX(h.played_at) AS played_at FROM chenfu_history h JOIN chenfu_songs s ON h.song_id = s.id
     WHERE h.user_id = ? GROUP BY s.id ORDER BY played_at DESC LIMIT 20`,
    [chenfuUser.id]
  );
  return chenfuOk({ list: chenfuList, total: chenfuList.length });
}

export async function chenfuAddHistory(chenfuUser, chenfuSongId) {
  await chenfuQuery('INSERT INTO chenfu_history (user_id, song_id) VALUES (?, ?)', [chenfuUser.id, chenfuSongId]);
  return chenfuOk(null, '已记录');
}

// ---------- AI 心情推荐 ----------

export async function chenfuRecommend(chenfuBody) {
  const chenfuPrompt = String(chenfuBody.prompt || '').trim().slice(0, 300);
  if (chenfuPrompt.length < 2) throw chenfuFail('请描述你想听的音乐或此刻的心情');
  try {
    const chenfuSongs = await chenfuQuery('SELECT id, title, artist, album, cover, audio_url, genre, duration, description, plays FROM chenfu_songs WHERE status = 1 ORDER BY plays DESC LIMIT 16');
    const chenfuKeywordMap = { 开心: '流行', 难过: '情绪', 学习: '民谣', 运动: '说唱', 摇滚: '摇滚', 周杰伦: '流行', 放松: '流行' };
    const chenfuMatchedGenre = Object.entries(chenfuKeywordMap).find(([chenfuKey]) => chenfuPrompt.includes(chenfuKey))?.[1];
    const chenfuMatched = chenfuMatchedGenre ? chenfuSongs.filter((chenfuSong) => chenfuSong.genre === chenfuMatchedGenre || chenfuSong.artist.includes(chenfuPrompt)) : [];
    const chenfuRecommendations = [
      ...chenfuMatched,
      ...chenfuSongs.filter((chenfuSong) => !chenfuMatched.some((chenfuMatch) => chenfuMatch.id === chenfuSong.id))
    ].slice(0, 3);
    if (process.env.LLM_API_KEY) {
      const chenfuController = new AbortController();
      const chenfuTimeout = setTimeout(() => chenfuController.abort(), 25000);
      try {
        const chenfuLlmResponse = await fetch(`${process.env.LLM_BASE_URL || 'https://dashscope.aliyuncs.com/compatible-mode/v1'}/chat/completions`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${process.env.LLM_API_KEY}` },
          body: JSON.stringify({
            model: process.env.LLM_MODEL || 'qwen-plus',
            messages: [
              { role: 'system', content: '你是 QQ 音乐助手 chenfu。根据用户心情，从提供的本地歌曲中推荐三首，先写一段温暖简短的理由，再逐首说明。不得推荐清单外歌曲。' },
              { role: 'user', content: `用户：${chenfuPrompt}\n歌曲清单：${JSON.stringify(chenfuRecommendations.map((chenfuSong) => ({ title: chenfuSong.title, artist: chenfuSong.artist, genre: chenfuSong.genre })))}` }
            ],
            temperature: 0.7,
            max_tokens: 350
          }),
          signal: chenfuController.signal
        });
        if (!chenfuLlmResponse.ok) throw new Error(`LLM HTTP ${chenfuLlmResponse.status}`);
        const chenfuLlmData = await chenfuLlmResponse.json();
        return chenfuOk({ message: chenfuLlmData.choices[0].message.content, songs: chenfuRecommendations, mode: 'llm' });
      } finally {
        clearTimeout(chenfuTimeout);
      }
    }
    return chenfuOk({
      message: `我理解你想要“${chenfuPrompt}”的感觉。先从这三首开始吧：它们与当下的心情很合拍，点击歌曲即可继续播放。配置大模型密钥后，这里会生成更个性化的推荐语。`,
      songs: chenfuRecommendations,
      mode: 'local'
    });
  } catch (chenfuError) {
    if (chenfuError.chenfuStatus) throw chenfuError;
    const chenfuFallback = await chenfuQuery('SELECT id, title, artist, album, cover, audio_url, genre, duration, plays FROM chenfu_songs WHERE status = 1 ORDER BY plays DESC LIMIT 3').catch(() => []);
    return chenfuOk({ message: '智能服务暂时繁忙，先为你推荐三首热门歌曲。', songs: chenfuFallback, mode: 'fallback' });
  }
}

// ---------- 后台管理 ----------

export async function chenfuAdminStats() {
  const [chenfuCounts] = await chenfuQuery(`SELECT
    (SELECT COUNT(*) FROM chenfu_songs) AS songs,
    (SELECT COUNT(*) FROM chenfu_playlists) AS playlists,
    (SELECT COUNT(*) FROM chenfu_users) AS users,
    (SELECT COALESCE(SUM(plays), 0) FROM chenfu_songs) AS plays,
    (SELECT COUNT(*) FROM chenfu_favorites) AS favorites`);
  const chenfuGenres = await chenfuQuery('SELECT genre AS name, COUNT(*) AS value FROM chenfu_songs WHERE status = 1 GROUP BY genre ORDER BY value DESC');
  const chenfuDaily = await chenfuQuery(`SELECT DATE(created_at) AS date, COUNT(*) AS value
    FROM chenfu_users WHERE created_at >= DATE_SUB(CURDATE(), INTERVAL 6 DAY)
    GROUP BY DATE(created_at) ORDER BY date`);
  const chenfuPopular = await chenfuQuery('SELECT id, title, artist, plays FROM chenfu_songs ORDER BY plays DESC LIMIT 5');
  return chenfuOk({ counts: chenfuCounts, genres: chenfuGenres, daily: chenfuDaily, popular: chenfuPopular });
}

function chenfuAdminConfig(chenfuEntity) {
  const chenfuConfig = CHENFU_ADMIN_ENTITIES[chenfuEntity];
  if (!chenfuConfig) throw chenfuFail('管理实体不存在', 404);
  return chenfuConfig;
}

export async function chenfuAdminList(chenfuEntity, chenfuReq) {
  const chenfuConfig = chenfuAdminConfig(chenfuEntity);
  const { chenfuPage, chenfuSize, chenfuOffset } = chenfuPagination(chenfuReq, 6);
  const chenfuKeyword = String(chenfuReq.query.keyword || '').trim();
  const chenfuWhere = chenfuKeyword
    ? `WHERE ${chenfuConfig.search.map((chenfuField) => `${chenfuField} LIKE ?`).join(' OR ')}`
    : '';
  const chenfuParams = chenfuKeyword ? chenfuConfig.search.map(() => `%${chenfuKeyword}%`) : [];
  const chenfuSelect = chenfuEntity === 'users' ? 'id, username, nickname, avatar, role, status, created_at' : '*';
  const [chenfuTotal] = await chenfuQuery(`SELECT COUNT(*) AS total FROM ${chenfuConfig.table} ${chenfuWhere}`, chenfuParams);
  const chenfuList = await chenfuQuery(
    `SELECT ${chenfuSelect} FROM ${chenfuConfig.table} ${chenfuWhere} ORDER BY id DESC LIMIT ${chenfuSize} OFFSET ${chenfuOffset}`,
    chenfuParams
  );
  return chenfuOk({ list: chenfuList, total: chenfuTotal.total, page: chenfuPage, size: chenfuSize });
}

export async function chenfuAdminDetail(chenfuEntity, chenfuId) {
  const chenfuConfig = chenfuAdminConfig(chenfuEntity);
  const chenfuRows = await chenfuQuery(`SELECT * FROM ${chenfuConfig.table} WHERE id = ?`, [chenfuId]);
  if (!chenfuRows.length) throw chenfuFail('记录不存在', 404);
  if (chenfuEntity === 'users') delete chenfuRows[0].password_hash;
  return chenfuOk(chenfuRows[0]);
}

export async function chenfuAdminCreate(chenfuEntity, chenfuBody) {
  const chenfuConfig = chenfuAdminConfig(chenfuEntity);
  const chenfuData = { ...chenfuConfig.defaults };
  for (const chenfuField of chenfuConfig.fields) {
    if (chenfuBody[chenfuField] !== undefined) chenfuData[chenfuField] = chenfuBody[chenfuField];
  }
  for (const chenfuField of chenfuConfig.required) {
    if (!String(chenfuData[chenfuField] || '').trim()) throw chenfuFail('请填写必填字段');
  }
  if (chenfuEntity === 'users') {
    const chenfuPassword = String(chenfuBody.password || '123456');
    if (chenfuPassword.length < 6) throw chenfuFail('密码至少 6 位');
    chenfuData.password_hash = await bcrypt.hash(chenfuPassword, 10);
  }
  if (chenfuData.release_date === '') chenfuData.release_date = null;
  const chenfuColumns = Object.keys(chenfuData);
  try {
    const chenfuResult = await chenfuQuery(
      `INSERT INTO ${chenfuConfig.table} (${chenfuColumns.join(',')}) VALUES (${chenfuColumns.map(() => '?').join(',')})`,
      chenfuColumns.map((chenfuField) => chenfuData[chenfuField])
    );
    return chenfuOk({ id: chenfuResult.insertId, githubSync: await chenfuAfterAdminWrite() }, '新增成功', 201);
  } catch (chenfuError) {
    if (chenfuError.code === 'ER_DUP_ENTRY') throw chenfuFail('用户名已存在', 409);
    throw chenfuError;
  }
}

export async function chenfuAdminUpdate(chenfuEntity, chenfuId, chenfuBody) {
  const chenfuConfig = chenfuAdminConfig(chenfuEntity);
  const chenfuData = {};
  for (const chenfuField of chenfuConfig.fields) {
    if (chenfuBody[chenfuField] !== undefined) chenfuData[chenfuField] = chenfuBody[chenfuField];
  }
  if (chenfuEntity === 'users' && chenfuBody.password) {
    if (String(chenfuBody.password).length < 6) throw chenfuFail('密码至少 6 位');
    chenfuData.password_hash = await bcrypt.hash(String(chenfuBody.password), 10);
  }
  if (chenfuData.release_date === '') chenfuData.release_date = null;
  const chenfuColumns = Object.keys(chenfuData);
  if (!chenfuColumns.length) throw chenfuFail('没有可更新的字段');
  try {
    const chenfuResult = await chenfuQuery(
      `UPDATE ${chenfuConfig.table} SET ${chenfuColumns.map((chenfuField) => `${chenfuField} = ?`).join(',')} WHERE id = ?`,
      [...chenfuColumns.map((chenfuField) => chenfuData[chenfuField]), chenfuId]
    );
    if (!chenfuResult.affectedRows) throw chenfuFail('记录不存在', 404);
    return chenfuOk({ id: Number(chenfuId), githubSync: await chenfuAfterAdminWrite() }, '修改成功');
  } catch (chenfuError) {
    if (chenfuError.code === 'ER_DUP_ENTRY') throw chenfuFail('用户名已存在', 409);
    throw chenfuError;
  }
}

export async function chenfuAdminDelete(chenfuEntity, chenfuId, chenfuCurrentUserId) {
  const chenfuConfig = chenfuAdminConfig(chenfuEntity);
  if (chenfuEntity === 'users' && Number(chenfuId) === chenfuCurrentUserId) throw chenfuFail('不能删除当前登录账号');
  const chenfuResult = await chenfuQuery(`DELETE FROM ${chenfuConfig.table} WHERE id = ?`, [chenfuId]);
  if (!chenfuResult.affectedRows) throw chenfuFail('记录不存在', 404);
  return chenfuOk({ githubSync: await chenfuAfterAdminWrite() }, '删除成功');
}
