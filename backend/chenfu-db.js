// 姓名：chenfu 学号：24001010609 时间：2026-12-07
import mysql from 'mysql2/promise';

export const chenfuDbConfig = {
  host: process.env.DB_HOST || '127.0.0.1',
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || 'Chenfu123',
  database: process.env.DB_NAME || 'chenfu_qqmusic',
  charset: 'utf8mb4',
  allowPublicKeyRetrieval: true
};

export const chenfuPool = mysql.createPool({
  ...chenfuDbConfig,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  dateStrings: true
});

export async function chenfuQuery(chenfuSql, chenfuParams = []) {
  const [chenfuRows] = await chenfuPool.execute(chenfuSql, chenfuParams);
  return chenfuRows;
}
