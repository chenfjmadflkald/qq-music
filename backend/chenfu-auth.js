// 姓名：chenfu 学号：24001010609 时间：2026-12-07
import jwt from 'jsonwebtoken';
import { chenfuQuery } from './chenfu-db.js';

export const CHENFU_JWT_SECRET = process.env.JWT_SECRET || 'chenfu-24001010609-qqmusic-local-secret';

export function chenfuSend(chenfuRes, chenfuData = null, chenfuMessage = 'ok', chenfuCode = 0, chenfuStatus = 200) {
  return chenfuRes.status(chenfuStatus).json({ code: chenfuCode, message: chenfuMessage, data: chenfuData });
}

export function chenfuSignToken(chenfuUser) {
  return jwt.sign(
    { id: chenfuUser.id, username: chenfuUser.username, role: chenfuUser.role },
    CHENFU_JWT_SECRET,
    { expiresIn: '7d' }
  );
}

export async function chenfuRequireAuth(chenfuReq, chenfuRes, chenfuNext) {
  try {
    const chenfuHeader = chenfuReq.headers.authorization || '';
    const chenfuToken = chenfuHeader.startsWith('Bearer ') ? chenfuHeader.slice(7) : '';
    if (!chenfuToken) return chenfuSend(chenfuRes, null, '请先登录', 401, 401);
    const chenfuPayload = jwt.verify(chenfuToken, CHENFU_JWT_SECRET);
    const chenfuUsers = await chenfuQuery(
      'SELECT id, username, nickname, avatar, role, status, created_at FROM chenfu_users WHERE id = ?',
      [chenfuPayload.id]
    );
    if (!chenfuUsers.length || chenfuUsers[0].status !== 1) {
      return chenfuSend(chenfuRes, null, '登录状态已失效', 401, 401);
    }
    chenfuReq.chenfuUser = chenfuUsers[0];
    chenfuNext();
  } catch (chenfuError) {
    return chenfuSend(chenfuRes, null, '登录状态已失效', 401, 401);
  }
}

export function chenfuRequireAdmin(chenfuReq, chenfuRes, chenfuNext) {
  if (chenfuReq.chenfuUser?.role !== 'admin') {
    return chenfuSend(chenfuRes, null, '需要管理员权限', 403, 403);
  }
  chenfuNext();
}
