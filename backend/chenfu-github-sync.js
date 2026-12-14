// 姓名：chenfu 学号：24001010609 时间：2026-12-07
// 本地后台数据变更后，重新生成 Pages 演示数据并只提交该数据文件。
import { execFile } from 'node:child_process';
import { writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { chenfuQuery } from './chenfu-db.js';

const CHENFU_ROOT = fileURLToPath(new URL('../', import.meta.url));
const CHENFU_DATA_FILE = join(CHENFU_ROOT, 'js', 'chenfu-demo-data.js');
const CHENFU_GIT_FILE = 'js/chenfu-demo-data.js';
const chenfuExecFile = promisify(execFile);
let chenfuSyncQueue = Promise.resolve();

function chenfuRelative(chenfuValue) {
  return typeof chenfuValue === 'string' ? chenfuValue.replace(/^\//, '') : chenfuValue;
}

function chenfuSection(chenfuName, chenfuRows) {
  return `export const ${chenfuName} = ${JSON.stringify(chenfuRows, null, 2)};`;
}

export async function chenfuWriteDemoData() {
  const [chenfuSongs, chenfuPlaylists, chenfuPlaylistSongs, chenfuUsers, chenfuFavorites, chenfuHistory] = await Promise.all([
    chenfuQuery('SELECT * FROM chenfu_songs ORDER BY id'),
    chenfuQuery('SELECT * FROM chenfu_playlists ORDER BY id'),
    chenfuQuery('SELECT * FROM chenfu_playlist_songs ORDER BY playlist_id, sort_order'),
    chenfuQuery('SELECT id, username, nickname, avatar, role, status, created_at FROM chenfu_users ORDER BY id'),
    chenfuQuery('SELECT user_id, song_id, created_at FROM chenfu_favorites ORDER BY user_id, song_id'),
    chenfuQuery('SELECT id, user_id, song_id, played_at FROM chenfu_history ORDER BY id')
  ]);
  for (const chenfuSong of chenfuSongs) {
    chenfuSong.cover = chenfuRelative(chenfuSong.cover);
    chenfuSong.audio_url = chenfuRelative(chenfuSong.audio_url);
  }
  for (const chenfuPlaylist of chenfuPlaylists) chenfuPlaylist.cover = chenfuRelative(chenfuPlaylist.cover);
  for (const chenfuUser of chenfuUsers) chenfuUser.avatar = chenfuRelative(chenfuUser.avatar);
  const chenfuVersion = new Date().toISOString();
  const chenfuContent = [
    '// 姓名：chenfu 学号：24001010609 时间：2026-12-07',
    '// GitHub Pages 静态演示数据：由本地 MySQL 自动导出，不包含密码或密码哈希。',
    `export const CHENFU_DEMO_VERSION = ${JSON.stringify(chenfuVersion)};`,
    chenfuSection('CHENFU_DEMO_SONGS', chenfuSongs),
    chenfuSection('CHENFU_DEMO_PLAYLISTS', chenfuPlaylists),
    chenfuSection('CHENFU_DEMO_PLAYLIST_SONGS', chenfuPlaylistSongs),
    chenfuSection('CHENFU_DEMO_USERS', chenfuUsers),
    chenfuSection('CHENFU_DEMO_FAVORITES', chenfuFavorites),
    chenfuSection('CHENFU_DEMO_HISTORY', chenfuHistory)
  ].join('\n\n') + '\n';
  await writeFile(CHENFU_DATA_FILE, chenfuContent, 'utf8');
  return { version: chenfuVersion, songs: chenfuSongs.length };
}

async function chenfuGit(chenfuArguments) {
  return chenfuExecFile('git', chenfuArguments, { cwd: CHENFU_ROOT, timeout: 60000, windowsHide: true });
}

async function chenfuRunSync() {
  const chenfuExport = await chenfuWriteDemoData();
  await chenfuGit(['add', '--', CHENFU_GIT_FILE]);
  await chenfuGit(['commit', '-m', `data: 同步后台管理数据 ${chenfuExport.version}`, '--', CHENFU_GIT_FILE]);
  await chenfuGit(['push', 'origin', 'main']);
  return { ok: true, ...chenfuExport };
}

export function chenfuSyncGithub() {
  const chenfuTask = chenfuSyncQueue.then(chenfuRunSync);
  chenfuSyncQueue = chenfuTask.catch(() => {});
  return chenfuTask;
}
