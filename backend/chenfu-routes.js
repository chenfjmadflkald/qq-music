// 姓名：chenfu 学号：24001010609 时间：2026-12-07
// 接口层：本文件只放 HTTP 接口清单，一行一个接口，方便答辩时快速浏览。
// 具体 SQL、校验与数据处理都在 chenfu-service.js，鉴权在 chenfu-auth.js。
import express from 'express';
import { chenfuRequireAuth, chenfuRequireAdmin, chenfuSend } from './chenfu-auth.js';
import * as chenfuService from './chenfu-service.js';

export const chenfuRouter = express.Router();

// 统一响应包装：业务函数返回 { data, message, status }，出错时抛带 chenfuStatus 的异常
function chenfuHandle(chenfuAction) {
  return async (chenfuReq, chenfuRes, chenfuNext) => {
    try {
      const chenfuReply = await chenfuAction(chenfuReq);
      chenfuSend(chenfuRes, chenfuReply?.data ?? null, chenfuReply?.message || 'ok', 0, chenfuReply?.status || 200);
    } catch (chenfuError) {
      if (chenfuError.chenfuStatus) {
        return chenfuSend(chenfuRes, null, chenfuError.message, chenfuError.chenfuStatus, chenfuError.chenfuStatus);
      }
      chenfuNext(chenfuError);
    }
  };
}

// 后台接口统一先校验登录与管理员角色
chenfuRouter.use('/api/admin', chenfuRequireAuth, chenfuRequireAdmin);

// ---------- 基础 ----------
chenfuRouter.get('/api/health', chenfuHandle(() => chenfuService.chenfuHealth()));

// ---------- 注册登录 ----------
chenfuRouter.post('/api/auth/register', chenfuHandle((chenfuReq) => chenfuService.chenfuRegister(chenfuReq.body)));
chenfuRouter.post('/api/auth/login', chenfuHandle((chenfuReq) => chenfuService.chenfuLogin(chenfuReq.body)));
chenfuRouter.get('/api/auth/me', chenfuRequireAuth, chenfuHandle((chenfuReq) => chenfuService.chenfuMe(chenfuReq.chenfuUser)));

// ---------- 首页与歌曲 ----------
chenfuRouter.get('/api/home', chenfuHandle(() => chenfuService.chenfuHome()));
chenfuRouter.get('/api/songs', chenfuHandle((chenfuReq) => chenfuService.chenfuListSongs(chenfuReq)));
chenfuRouter.get('/api/songs/:id', chenfuHandle((chenfuReq) => chenfuService.chenfuSongDetail(chenfuReq.params.id)));

// ---------- 歌单与搜索 ----------
chenfuRouter.get('/api/playlists', chenfuHandle((chenfuReq) => chenfuService.chenfuListPlaylists(chenfuReq)));
chenfuRouter.get('/api/playlists/:id', chenfuHandle((chenfuReq) => chenfuService.chenfuPlaylistDetail(chenfuReq.params.id)));
chenfuRouter.get('/api/search', chenfuHandle((chenfuReq) => chenfuService.chenfuSearch(chenfuReq)));

// ---------- 收藏 ----------
chenfuRouter.get('/api/favorites', chenfuRequireAuth, chenfuHandle((chenfuReq) => chenfuService.chenfuListFavorites(chenfuReq.chenfuUser)));
chenfuRouter.get('/api/favorites/ids', chenfuRequireAuth, chenfuHandle((chenfuReq) => chenfuService.chenfuFavoriteIds(chenfuReq.chenfuUser)));
chenfuRouter.post('/api/favorites/:songId', chenfuRequireAuth, chenfuHandle((chenfuReq) => chenfuService.chenfuAddFavorite(chenfuReq.chenfuUser, chenfuReq.params.songId)));
chenfuRouter.delete('/api/favorites/:songId', chenfuRequireAuth, chenfuHandle((chenfuReq) => chenfuService.chenfuRemoveFavorite(chenfuReq.chenfuUser, chenfuReq.params.songId)));

// ---------- 播放记录 ----------
chenfuRouter.get('/api/history', chenfuRequireAuth, chenfuHandle((chenfuReq) => chenfuService.chenfuListHistory(chenfuReq.chenfuUser)));
chenfuRouter.post('/api/history/:songId', chenfuRequireAuth, chenfuHandle((chenfuReq) => chenfuService.chenfuAddHistory(chenfuReq.chenfuUser, chenfuReq.params.songId)));

// ---------- AI 推荐 ----------
chenfuRouter.post('/api/ai/recommend', chenfuHandle((chenfuReq) => chenfuService.chenfuRecommend(chenfuReq.body)));

// ---------- 后台管理 ----------
chenfuRouter.get('/api/admin/stats', chenfuHandle(() => chenfuService.chenfuAdminStats()));
chenfuRouter.get('/api/admin/:entity', chenfuHandle((chenfuReq) => chenfuService.chenfuAdminList(chenfuReq.params.entity, chenfuReq)));
chenfuRouter.get('/api/admin/:entity/:id', chenfuHandle((chenfuReq) => chenfuService.chenfuAdminDetail(chenfuReq.params.entity, chenfuReq.params.id)));
chenfuRouter.post('/api/admin/:entity', chenfuHandle((chenfuReq) => chenfuService.chenfuAdminCreate(chenfuReq.params.entity, chenfuReq.body)));
chenfuRouter.put('/api/admin/:entity/:id', chenfuHandle((chenfuReq) => chenfuService.chenfuAdminUpdate(chenfuReq.params.entity, chenfuReq.params.id, chenfuReq.body)));
chenfuRouter.delete('/api/admin/:entity/:id', chenfuHandle((chenfuReq) => chenfuService.chenfuAdminDelete(chenfuReq.params.entity, chenfuReq.params.id, chenfuReq.chenfuUser.id)));

// ---------- 未匹配的接口统一 404 ----------
chenfuRouter.use('/api', (chenfuReq, chenfuRes) => chenfuSend(chenfuRes, null, '接口不存在', 404, 404));
