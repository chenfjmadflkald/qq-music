// 姓名：chenfu 学号：24001010609 时间：2026-12-07
// 服务入口：只负责启动、静态资源、页面分发与统一错误处理。
// 接口在 chenfu-routes.js，业务逻辑在 chenfu-service.js，鉴权在 chenfu-auth.js。
import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chenfuPool } from './chenfu-db.js';
import { chenfuRouter } from './chenfu-routes.js';
import { chenfuSend } from './chenfu-auth.js';

const chenfuApp = express();
const chenfuRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const chenfuPort = Number(process.env.PORT || 8609);

chenfuApp.use(express.json({ limit: '1mb' }));
chenfuApp.use(express.urlencoded({ extended: true }));

// 所有接口
chenfuApp.use(chenfuRouter);

// 静态资源
const chenfuStaticOptions = { maxAge: process.env.NODE_ENV === 'production' ? '1h' : 0 };
for (const chenfuDirectory of ['css', 'js', 'images', 'fonts', 'assets']) {
  chenfuApp.use(`/${chenfuDirectory}`, express.static(path.join(chenfuRoot, chenfuDirectory), chenfuStaticOptions));
}

// 页面分发：只允许白名单内的页面，避免读取任意文件
const chenfuPages = new Set(['index', 'list', 'detail', 'player', 'search', 'login', 'register', 'profile', 'favorites', 'ai', 'about', 'admin', 'vip', 'xingguang', 'shuage', 'video']);
chenfuApp.get('/', (chenfuReq, chenfuRes) => chenfuRes.sendFile(path.join(chenfuRoot, 'index.html')));
chenfuApp.get('/:page.html', (chenfuReq, chenfuRes, chenfuNext) => {
  if (!chenfuPages.has(chenfuReq.params.page)) return chenfuNext();
  chenfuRes.sendFile(path.join(chenfuRoot, `${chenfuReq.params.page}.html`));
});

// 统一错误处理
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
