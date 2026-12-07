// 姓名：chenfu 学号：24001010609 时间：2026-12-07
import express from 'express';
import bcrypt from 'bcryptjs';
import { chenfuQuery } from './chenfu-db.js';
import { chenfuRequireAuth, chenfuRequireAdmin, chenfuSend } from './chenfu-auth.js';

export const chenfuAdminRouter = express.Router();
chenfuAdminRouter.use(chenfuRequireAuth, chenfuRequireAdmin);

const chenfuEntities = {
  songs: {
    table: 'chenfu_songs',
    search: ['title', 'artist', 'album'],
    fields: ['title', 'artist', 'album', 'cover', 'audio_url', 'genre', 'duration', 'description', 'lyrics', 'plays', 'release_date', 'status'],
    defaults: { cover: '/images/chenfu-cover-01.svg', audio_url: '/assets/chenfu-preview.mp3', genre: '流行', duration: 210, plays: 0, status: 1 },
    required: ['title', 'artist']
  },
  playlists: {
    table: 'chenfu_playlists',
    search: ['title', 'subtitle', 'category'],
    fields: ['title', 'subtitle', 'cover', 'category', 'description', 'plays'],
    defaults: { cover: '/images/chenfu-cover-02.svg', category: '推荐', plays: 0 },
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

function chenfuPageParams(chenfuReq) {
  const chenfuPage = Math.max(1, Number.parseInt(chenfuReq.query.page, 10) || 1);
  const chenfuSize = Math.min(50, Math.max(1, Number.parseInt(chenfuReq.query.size, 10) || 6));
  return { chenfuPage, chenfuSize, chenfuOffset: (chenfuPage - 1) * chenfuSize };
}

chenfuAdminRouter.get('/stats', async (chenfuReq, chenfuRes, chenfuNext) => {
  try {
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
    chenfuSend(chenfuRes, { counts: chenfuCounts, genres: chenfuGenres, daily: chenfuDaily, popular: chenfuPopular });
  } catch (chenfuError) {
    chenfuNext(chenfuError);
  }
});

chenfuAdminRouter.get('/:entity', async (chenfuReq, chenfuRes, chenfuNext) => {
  try {
    const chenfuConfig = chenfuEntities[chenfuReq.params.entity];
    if (!chenfuConfig) return chenfuSend(chenfuRes, null, '管理实体不存在', 404, 404);
    const { chenfuPage, chenfuSize, chenfuOffset } = chenfuPageParams(chenfuReq);
    const chenfuKeyword = String(chenfuReq.query.keyword || '').trim();
    const chenfuWhere = chenfuKeyword
      ? `WHERE ${chenfuConfig.search.map((chenfuField) => `${chenfuField} LIKE ?`).join(' OR ')}`
      : '';
    const chenfuParams = chenfuKeyword ? chenfuConfig.search.map(() => `%${chenfuKeyword}%`) : [];
    const chenfuSelect = chenfuReq.params.entity === 'users'
      ? 'id, username, nickname, avatar, role, status, created_at'
      : '*';
    const [chenfuTotal] = await chenfuQuery(`SELECT COUNT(*) AS total FROM ${chenfuConfig.table} ${chenfuWhere}`, chenfuParams);
    const chenfuList = await chenfuQuery(
      `SELECT ${chenfuSelect} FROM ${chenfuConfig.table} ${chenfuWhere} ORDER BY id DESC LIMIT ${chenfuSize} OFFSET ${chenfuOffset}`,
      chenfuParams
    );
    chenfuSend(chenfuRes, { list: chenfuList, total: chenfuTotal.total, page: chenfuPage, size: chenfuSize });
  } catch (chenfuError) {
    chenfuNext(chenfuError);
  }
});

chenfuAdminRouter.get('/:entity/:id', async (chenfuReq, chenfuRes, chenfuNext) => {
  try {
    const chenfuConfig = chenfuEntities[chenfuReq.params.entity];
    if (!chenfuConfig) return chenfuSend(chenfuRes, null, '管理实体不存在', 404, 404);
    const chenfuRows = await chenfuQuery(`SELECT * FROM ${chenfuConfig.table} WHERE id = ?`, [chenfuReq.params.id]);
    if (!chenfuRows.length) return chenfuSend(chenfuRes, null, '记录不存在', 404, 404);
    if (chenfuReq.params.entity === 'users') delete chenfuRows[0].password_hash;
    chenfuSend(chenfuRes, chenfuRows[0]);
  } catch (chenfuError) {
    chenfuNext(chenfuError);
  }
});

chenfuAdminRouter.post('/:entity', async (chenfuReq, chenfuRes, chenfuNext) => {
  try {
    const chenfuConfig = chenfuEntities[chenfuReq.params.entity];
    if (!chenfuConfig) return chenfuSend(chenfuRes, null, '管理实体不存在', 404, 404);
    const chenfuData = { ...chenfuConfig.defaults };
    for (const chenfuField of chenfuConfig.fields) {
      if (chenfuReq.body[chenfuField] !== undefined) chenfuData[chenfuField] = chenfuReq.body[chenfuField];
    }
    for (const chenfuField of chenfuConfig.required) {
      if (!String(chenfuData[chenfuField] || '').trim()) return chenfuSend(chenfuRes, null, '请填写必填字段', 400, 400);
    }
    if (chenfuReq.params.entity === 'users') {
      const chenfuPassword = String(chenfuReq.body.password || '123456');
      if (chenfuPassword.length < 6) return chenfuSend(chenfuRes, null, '密码至少 6 位', 400, 400);
      chenfuData.password_hash = await bcrypt.hash(chenfuPassword, 10);
    }
    if (chenfuData.release_date === '') chenfuData.release_date = null;
    const chenfuColumns = Object.keys(chenfuData);
    const chenfuResult = await chenfuQuery(
      `INSERT INTO ${chenfuConfig.table} (${chenfuColumns.join(',')}) VALUES (${chenfuColumns.map(() => '?').join(',')})`,
      chenfuColumns.map((chenfuField) => chenfuData[chenfuField])
    );
    chenfuSend(chenfuRes, { id: chenfuResult.insertId }, '新增成功', 0, 201);
  } catch (chenfuError) {
    if (chenfuError.code === 'ER_DUP_ENTRY') return chenfuSend(chenfuRes, null, '用户名已存在', 409, 409);
    chenfuNext(chenfuError);
  }
});

chenfuAdminRouter.put('/:entity/:id', async (chenfuReq, chenfuRes, chenfuNext) => {
  try {
    const chenfuConfig = chenfuEntities[chenfuReq.params.entity];
    if (!chenfuConfig) return chenfuSend(chenfuRes, null, '管理实体不存在', 404, 404);
    const chenfuData = {};
    for (const chenfuField of chenfuConfig.fields) {
      if (chenfuReq.body[chenfuField] !== undefined) chenfuData[chenfuField] = chenfuReq.body[chenfuField];
    }
    if (chenfuReq.params.entity === 'users' && chenfuReq.body.password) {
      if (String(chenfuReq.body.password).length < 6) return chenfuSend(chenfuRes, null, '密码至少 6 位', 400, 400);
      chenfuData.password_hash = await bcrypt.hash(String(chenfuReq.body.password), 10);
    }
    if (chenfuData.release_date === '') chenfuData.release_date = null;
    const chenfuColumns = Object.keys(chenfuData);
    if (!chenfuColumns.length) return chenfuSend(chenfuRes, null, '没有可更新的字段', 400, 400);
    const chenfuResult = await chenfuQuery(
      `UPDATE ${chenfuConfig.table} SET ${chenfuColumns.map((chenfuField) => `${chenfuField} = ?`).join(',')} WHERE id = ?`,
      [...chenfuColumns.map((chenfuField) => chenfuData[chenfuField]), chenfuReq.params.id]
    );
    if (!chenfuResult.affectedRows) return chenfuSend(chenfuRes, null, '记录不存在', 404, 404);
    chenfuSend(chenfuRes, { id: Number(chenfuReq.params.id) }, '修改成功');
  } catch (chenfuError) {
    if (chenfuError.code === 'ER_DUP_ENTRY') return chenfuSend(chenfuRes, null, '用户名已存在', 409, 409);
    chenfuNext(chenfuError);
  }
});

chenfuAdminRouter.delete('/:entity/:id', async (chenfuReq, chenfuRes, chenfuNext) => {
  try {
    const chenfuConfig = chenfuEntities[chenfuReq.params.entity];
    if (!chenfuConfig) return chenfuSend(chenfuRes, null, '管理实体不存在', 404, 404);
    if (chenfuReq.params.entity === 'users' && Number(chenfuReq.params.id) === chenfuReq.chenfuUser.id) {
      return chenfuSend(chenfuRes, null, '不能删除当前登录账号', 400, 400);
    }
    const chenfuResult = await chenfuQuery(`DELETE FROM ${chenfuConfig.table} WHERE id = ?`, [chenfuReq.params.id]);
    if (!chenfuResult.affectedRows) return chenfuSend(chenfuRes, null, '记录不存在', 404, 404);
    chenfuSend(chenfuRes, null, '删除成功');
  } catch (chenfuError) {
    chenfuNext(chenfuError);
  }
});
