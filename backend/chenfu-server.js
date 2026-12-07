// 姓名：chenfu 学号：24001010609 时间：2026-12-07
import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import bcrypt from 'bcryptjs';
import { chenfuPool, chenfuQuery } from './chenfu-db.js';
import { chenfuAdminRouter } from './chenfu-admin.js';
import { chenfuRequireAuth, chenfuSend, chenfuSignToken } from './chenfu-auth.js';

const chenfuApp = express();
const chenfuRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const chenfuPort = Number(process.env.PORT || 8609);

chenfuApp.use(express.json({ limit: '1mb' }));
chenfuApp.use(express.urlencoded({ extended: true }));

function chenfuPagination(chenfuReq, chenfuDefaultSize = 10) {
  const chenfuPage = Math.max(1, Number.parseInt(chenfuReq.query.page, 10) || 1);
  const chenfuSize = Math.min(50, Math.max(1, Number.parseInt(chenfuReq.query.size, 10) || chenfuDefaultSize));
  return { chenfuPage, chenfuSize, chenfuOffset: (chenfuPage - 1) * chenfuSize };
}

function chenfuPublicUser(chenfuUser) {
  return {
    id: chenfuUser.id,
    username: chenfuUser.username,
    nickname: chenfuUser.nickname,
    avatar: chenfuUser.avatar,
    role: chenfuUser.role
  };
}

chenfuApp.get('/api/health', async (chenfuReq, chenfuRes) => {
  await chenfuQuery('SELECT 1');
  chenfuSend(chenfuRes, { service: 'chenfu-qq-music', database: 'connected', time: new Date().toISOString() });
});

chenfuApp.post('/api/auth/register', async (chenfuReq, chenfuRes, chenfuNext) => {
  try {
    const chenfuUsername = String(chenfuReq.body.username || '').trim();
    const chenfuNickname = String(chenfuReq.body.nickname || '').trim();
    const chenfuPassword = String(chenfuReq.body.password || '');
    if (!/^[A-Za-z0-9_]{4,20}$/.test(chenfuUsername)) return chenfuSend(chenfuRes, null, '用户名需为 4–20 位字母、数字或下划线', 400, 400);
    if (chenfuNickname.length < 2 || chenfuNickname.length > 20) return chenfuSend(chenfuRes, null, '昵称需为 2–20 个字符', 400, 400);
    if (!/^(?=.*[A-Za-z])(?=.*\d).{6,20}$/.test(chenfuPassword)) return chenfuSend(chenfuRes, null, '密码需为 6–20 位且包含字母和数字', 400, 400);
    const chenfuExists = await chenfuQuery('SELECT id FROM chenfu_users WHERE username = ?', [chenfuUsername]);
    if (chenfuExists.length) return chenfuSend(chenfuRes, null, '该用户名已注册', 409, 409);
    const chenfuHash = await bcrypt.hash(chenfuPassword, 10);
    const chenfuResult = await chenfuQuery(
      'INSERT INTO chenfu_users (username, nickname, password_hash) VALUES (?, ?, ?)',
      [chenfuUsername, chenfuNickname, chenfuHash]
    );
    const chenfuUser = { id: chenfuResult.insertId, username: chenfuUsername, nickname: chenfuNickname, avatar: '/images/chenfu-avatar.svg', role: 'user' };
    chenfuSend(chenfuRes, { token: chenfuSignToken(chenfuUser), user: chenfuUser }, '注册成功', 0, 201);
  } catch (chenfuError) {
    chenfuNext(chenfuError);
  }
});

chenfuApp.post('/api/auth/login', async (chenfuReq, chenfuRes, chenfuNext) => {
  try {
    const chenfuUsername = String(chenfuReq.body.username || '').trim();
    const chenfuPassword = String(chenfuReq.body.password || '');
    const chenfuUsers = await chenfuQuery('SELECT * FROM chenfu_users WHERE username = ?', [chenfuUsername]);
    if (!chenfuUsers.length || !(await bcrypt.compare(chenfuPassword, chenfuUsers[0].password_hash))) {
      return chenfuSend(chenfuRes, null, '账号或密码不正确', 400, 400);
    }
    if (chenfuUsers[0].status !== 1) return chenfuSend(chenfuRes, null, '该账号已停用', 403, 403);
    const chenfuUser = chenfuPublicUser(chenfuUsers[0]);
    chenfuSend(chenfuRes, { token: chenfuSignToken(chenfuUser), user: chenfuUser }, '登录成功');
  } catch (chenfuError) {
    chenfuNext(chenfuError);
  }
});

chenfuApp.get('/api/auth/me', chenfuRequireAuth, (chenfuReq, chenfuRes) => {
  chenfuSend(chenfuRes, chenfuPublicUser(chenfuReq.chenfuUser));
});

chenfuApp.get('/api/home', async (chenfuReq, chenfuRes, chenfuNext) => {
  try {
    const chenfuPlaylists = await chenfuQuery(`SELECT p.*, COUNT(ps.song_id) AS song_count
      FROM chenfu_playlists p LEFT JOIN chenfu_playlist_songs ps ON p.id = ps.playlist_id
      GROUP BY p.id ORDER BY p.plays DESC LIMIT 6`);
    const chenfuSongs = await chenfuQuery('SELECT * FROM chenfu_songs WHERE status = 1 ORDER BY plays DESC LIMIT 8');
    const chenfuLatest = await chenfuQuery('SELECT * FROM chenfu_songs WHERE status = 1 ORDER BY release_date DESC LIMIT 6');
    chenfuSend(chenfuRes, { playlists: chenfuPlaylists, songs: chenfuSongs, latest: chenfuLatest });
  } catch (chenfuError) {
    chenfuNext(chenfuError);
  }
});

chenfuApp.get('/api/songs', async (chenfuReq, chenfuRes, chenfuNext) => {
  try {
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
    chenfuSend(chenfuRes, { list: chenfuList, total: chenfuTotal.total, page: chenfuPage, size: chenfuSize });
  } catch (chenfuError) {
    chenfuNext(chenfuError);
  }
});

chenfuApp.get('/api/songs/:id', async (chenfuReq, chenfuRes, chenfuNext) => {
  try {
    const chenfuSongs = await chenfuQuery('SELECT * FROM chenfu_songs WHERE id = ? AND status = 1', [chenfuReq.params.id]);
    if (!chenfuSongs.length) return chenfuSend(chenfuRes, null, '歌曲不存在', 404, 404);
    await chenfuQuery('UPDATE chenfu_songs SET plays = plays + 1 WHERE id = ?', [chenfuReq.params.id]);
    const chenfuRelated = await chenfuQuery(
      'SELECT id, title, artist, cover, duration, plays FROM chenfu_songs WHERE genre = ? AND id != ? AND status = 1 LIMIT 4',
      [chenfuSongs[0].genre, chenfuReq.params.id]
    );
    chenfuSend(chenfuRes, { ...chenfuSongs[0], related: chenfuRelated });
  } catch (chenfuError) {
    chenfuNext(chenfuError);
  }
});

chenfuApp.get('/api/playlists', async (chenfuReq, chenfuRes, chenfuNext) => {
  try {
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
    chenfuSend(chenfuRes, { list: chenfuList, total: chenfuTotal.total, page: chenfuPage, size: chenfuSize });
  } catch (chenfuError) {
    chenfuNext(chenfuError);
  }
});

chenfuApp.get('/api/playlists/:id', async (chenfuReq, chenfuRes, chenfuNext) => {
  try {
    const chenfuPlaylists = await chenfuQuery('SELECT * FROM chenfu_playlists WHERE id = ?', [chenfuReq.params.id]);
    if (!chenfuPlaylists.length) return chenfuSend(chenfuRes, null, '歌单不存在', 404, 404);
    const chenfuSongs = await chenfuQuery(
      `SELECT s.* FROM chenfu_playlist_songs ps JOIN chenfu_songs s ON ps.song_id = s.id
       WHERE ps.playlist_id = ? AND s.status = 1 ORDER BY ps.sort_order ASC`,
      [chenfuReq.params.id]
    );
    const chenfuRelated = await chenfuQuery('SELECT id, title, subtitle, cover, plays FROM chenfu_playlists WHERE id != ? ORDER BY plays DESC LIMIT 3', [chenfuReq.params.id]);
    chenfuSend(chenfuRes, { ...chenfuPlaylists[0], songs: chenfuSongs, related: chenfuRelated });
  } catch (chenfuError) {
    chenfuNext(chenfuError);
  }
});

chenfuApp.get('/api/search', async (chenfuReq, chenfuRes, chenfuNext) => {
  try {
    const chenfuKeyword = String(chenfuReq.query.keyword || '').trim();
    if (!chenfuKeyword) return chenfuSend(chenfuRes, { songs: [], playlists: [], total: 0 });
    const chenfuLike = `%${chenfuKeyword}%`;
    const chenfuSongs = await chenfuQuery(
      'SELECT * FROM chenfu_songs WHERE status = 1 AND (title LIKE ? OR artist LIKE ? OR album LIKE ?) ORDER BY plays DESC LIMIT 30',
      [chenfuLike, chenfuLike, chenfuLike]
    );
    const chenfuPlaylists = await chenfuQuery(
      'SELECT * FROM chenfu_playlists WHERE title LIKE ? OR subtitle LIKE ? OR category LIKE ? ORDER BY plays DESC LIMIT 10',
      [chenfuLike, chenfuLike, chenfuLike]
    );
    chenfuSend(chenfuRes, { songs: chenfuSongs, playlists: chenfuPlaylists, total: chenfuSongs.length + chenfuPlaylists.length });
  } catch (chenfuError) {
    chenfuNext(chenfuError);
  }
});

chenfuApp.get('/api/favorites', chenfuRequireAuth, async (chenfuReq, chenfuRes, chenfuNext) => {
  try {
    const chenfuList = await chenfuQuery(
      `SELECT s.*, f.created_at AS favorited_at FROM chenfu_favorites f JOIN chenfu_songs s ON f.song_id = s.id
       WHERE f.user_id = ? ORDER BY f.created_at DESC`,
      [chenfuReq.chenfuUser.id]
    );
    chenfuSend(chenfuRes, { list: chenfuList, total: chenfuList.length });
  } catch (chenfuError) {
    chenfuNext(chenfuError);
  }
});

chenfuApp.get('/api/favorites/ids', chenfuRequireAuth, async (chenfuReq, chenfuRes, chenfuNext) => {
  try {
    const chenfuRows = await chenfuQuery('SELECT song_id FROM chenfu_favorites WHERE user_id = ?', [chenfuReq.chenfuUser.id]);
    chenfuSend(chenfuRes, chenfuRows.map((chenfuRow) => chenfuRow.song_id));
  } catch (chenfuError) {
    chenfuNext(chenfuError);
  }
});

chenfuApp.post('/api/favorites/:songId', chenfuRequireAuth, async (chenfuReq, chenfuRes, chenfuNext) => {
  try {
    await chenfuQuery('INSERT IGNORE INTO chenfu_favorites (user_id, song_id) VALUES (?, ?)', [chenfuReq.chenfuUser.id, chenfuReq.params.songId]);
    chenfuSend(chenfuRes, { favorited: true }, '已收藏');
  } catch (chenfuError) {
    chenfuNext(chenfuError);
  }
});

chenfuApp.delete('/api/favorites/:songId', chenfuRequireAuth, async (chenfuReq, chenfuRes, chenfuNext) => {
  try {
    await chenfuQuery('DELETE FROM chenfu_favorites WHERE user_id = ? AND song_id = ?', [chenfuReq.chenfuUser.id, chenfuReq.params.songId]);
    chenfuSend(chenfuRes, { favorited: false }, '已取消收藏');
  } catch (chenfuError) {
    chenfuNext(chenfuError);
  }
});

chenfuApp.get('/api/history', chenfuRequireAuth, async (chenfuReq, chenfuRes, chenfuNext) => {
  try {
    const chenfuList = await chenfuQuery(
      `SELECT s.*, MAX(h.played_at) AS played_at FROM chenfu_history h JOIN chenfu_songs s ON h.song_id = s.id
       WHERE h.user_id = ? GROUP BY s.id ORDER BY played_at DESC LIMIT 20`,
      [chenfuReq.chenfuUser.id]
    );
    chenfuSend(chenfuRes, { list: chenfuList, total: chenfuList.length });
  } catch (chenfuError) {
    chenfuNext(chenfuError);
  }
});

chenfuApp.post('/api/history/:songId', chenfuRequireAuth, async (chenfuReq, chenfuRes, chenfuNext) => {
  try {
    await chenfuQuery('INSERT INTO chenfu_history (user_id, song_id) VALUES (?, ?)', [chenfuReq.chenfuUser.id, chenfuReq.params.songId]);
    chenfuSend(chenfuRes, null, '已记录');
  } catch (chenfuError) {
    chenfuNext(chenfuError);
  }
});

chenfuApp.post('/api/ai/recommend', async (chenfuReq, chenfuRes, chenfuNext) => {
  try {
    const chenfuPrompt = String(chenfuReq.body.prompt || '').trim().slice(0, 300);
    if (chenfuPrompt.length < 2) return chenfuSend(chenfuRes, null, '请描述你想听的音乐或此刻的心情', 400, 400);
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
        return chenfuSend(chenfuRes, { message: chenfuLlmData.choices[0].message.content, songs: chenfuRecommendations, mode: 'llm' });
      } finally {
        clearTimeout(chenfuTimeout);
      }
    }
    chenfuSend(chenfuRes, {
      message: `我理解你想要“${chenfuPrompt}”的感觉。先从这三首开始吧：它们与当下的心情很合拍，点击歌曲即可继续播放。配置大模型密钥后，这里会生成更个性化的推荐语。`,
      songs: chenfuRecommendations,
      mode: 'local'
    });
  } catch (chenfuError) {
    const chenfuFallback = await chenfuQuery('SELECT id, title, artist, album, cover, audio_url, genre, duration, plays FROM chenfu_songs WHERE status = 1 ORDER BY plays DESC LIMIT 3').catch(() => []);
    chenfuSend(chenfuRes, { message: '智能服务暂时繁忙，先为你推荐三首热门歌曲。', songs: chenfuFallback, mode: 'fallback' });
  }
});

chenfuApp.use('/api/admin', chenfuAdminRouter);
chenfuApp.use('/api', (chenfuReq, chenfuRes) => chenfuSend(chenfuRes, null, '接口不存在', 404, 404));
const chenfuStaticOptions = { maxAge: process.env.NODE_ENV === 'production' ? '1h' : 0 };
for (const chenfuDirectory of ['css', 'js', 'images', 'fonts', 'assets']) {
  chenfuApp.use(`/${chenfuDirectory}`, express.static(path.join(chenfuRoot, chenfuDirectory), chenfuStaticOptions));
}
const chenfuPages = new Set(['index', 'list', 'detail', 'player', 'search', 'login', 'register', 'profile', 'favorites', 'ai', 'about', 'admin']);
chenfuApp.get('/', (chenfuReq, chenfuRes) => chenfuRes.sendFile(path.join(chenfuRoot, 'index.html')));
chenfuApp.get('/:page.html', (chenfuReq, chenfuRes, chenfuNext) => {
  if (!chenfuPages.has(chenfuReq.params.page)) return chenfuNext();
  chenfuRes.sendFile(path.join(chenfuRoot, `${chenfuReq.params.page}.html`));
});
chenfuApp.use((chenfuError, chenfuReq, chenfuRes, chenfuNext) => {
  console.error('[chenfu-server]', chenfuError);
  if (chenfuRes.headersSent) return chenfuNext(chenfuError);
  chenfuSend(chenfuRes, null, '服务器暂时繁忙，请稍后重试', 500, 500);
});

const chenfuServer = chenfuApp.listen(chenfuPort, () => {
  console.log(`QQ 音乐已启动：http://localhost:${chenfuPort}`);
  console.log('项目：chenfu（24001010609）');
});

async function chenfuShutdown() {
  chenfuServer.close();
  await chenfuPool.end();
  process.exit(0);
}
process.on('SIGINT', chenfuShutdown);
process.on('SIGTERM', chenfuShutdown);
