// 姓名：chenfu 学号：24001010609 时间：2026-12-07
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import mysql from 'mysql2/promise';
import { chenfuDbConfig } from './chenfu-db.js';

const chenfuDir = path.dirname(fileURLToPath(import.meta.url));
const { database: chenfuDatabase, ...chenfuConnectionConfig } = chenfuDbConfig;
const chenfuConnection = await mysql.createConnection({ ...chenfuConnectionConfig, multipleStatements: true });

try {
  const chenfuSql = await fs.readFile(path.join(chenfuDir, 'chenfu-schema.sql'), 'utf8');
  await chenfuConnection.query(chenfuSql);
  const [chenfuSongs] = await chenfuConnection.query(`SELECT COUNT(*) AS count FROM ${chenfuDatabase}.chenfu_songs`);
  const [chenfuPlaylists] = await chenfuConnection.query(`SELECT COUNT(*) AS count FROM ${chenfuDatabase}.chenfu_playlists`);
  const [chenfuUsers] = await chenfuConnection.query(`SELECT COUNT(*) AS count FROM ${chenfuDatabase}.chenfu_users`);
  console.log(`数据库 ${chenfuDatabase} 初始化完成：${chenfuSongs[0].count} 首歌曲，${chenfuPlaylists[0].count} 张歌单，${chenfuUsers[0].count} 个用户。`);
  console.log('管理员：chenfu / 123456；学生账号：24001010609 / 123456');
} finally {
  await chenfuConnection.end();
}
