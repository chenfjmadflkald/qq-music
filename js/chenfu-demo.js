// 姓名：chenfu 学号：24001010609 时间：2026-12-07
// GitHub Pages 静态演示层：只在 github.io 域名或带 ?chenfu-demo=1 时启用。
// 本地运行 Express + MySQL 时完全不会加载本文件，答辩仍使用真实后端。
import { CHENFU_DEMO_VERSION, CHENFU_DEMO_SONGS, CHENFU_DEMO_PLAYLISTS, CHENFU_DEMO_PLAYLIST_SONGS, CHENFU_DEMO_USERS, CHENFU_DEMO_FAVORITES, CHENFU_DEMO_HISTORY } from './chenfu-demo-data.js';

const CHENFU_STORE_KEY = `chenfu_demo_store_${CHENFU_DEMO_VERSION}`;
const CHENFU_NOTICE_KEY = 'chenfu_demo_notice_closed';
const CHENFU_TOKEN_PREFIX = 'chenfu-demo-';
const CHENFU_DEFAULT_AVATAR = 'images/chenfu-avatar.svg';
const CHENFU_DEFAULT_COVER = 'images/chenfu-cover-01.jpg';
const CHENFU_DEFAULT_AUDIO = 'assets/chenfu-preview.mp3';

const CHENFU_ENTITIES = {
  songs: {
    search: ['title', 'artist', 'album'],
    fields: ['title', 'artist', 'album', 'cover', 'audio_url', 'genre', 'duration', 'description', 'lyrics', 'plays', 'release_date', 'status'],
    defaults: { cover: CHENFU_DEFAULT_COVER, audio_url: CHENFU_DEFAULT_AUDIO, genre: '流行', duration: 210, plays: 0, status: 1 },
    required: ['title', 'artist']
  },
  playlists: {
    search: ['title', 'subtitle', 'category'],
    fields: ['title', 'subtitle', 'cover', 'category', 'description', 'plays'],
    defaults: { cover: CHENFU_DEFAULT_COVER, category: '推荐', plays: 0 },
    required: ['title']
  },
  users: {
    search: ['username', 'nickname'],
    fields: ['username', 'nickname', 'avatar', 'role', 'status'],
    defaults: { avatar: CHENFU_DEFAULT_AVATAR, role: 'user', status: 1 },
    required: ['username', 'nickname']
  }
};

let chenfuStore = null;

function chenfuClone(chenfuValue) {
  return JSON.parse(JSON.stringify(chenfuValue));
}

function chenfuSeed() {
  return {
    songs: chenfuClone(CHENFU_DEMO_SONGS),
    playlists: chenfuClone(CHENFU_DEMO_PLAYLISTS),
    playlistSongs: chenfuClone(CHENFU_DEMO_PLAYLIST_SONGS),
    users: chenfuClone(CHENFU_DEMO_USERS),
    favorites: chenfuClone(CHENFU_DEMO_FAVORITES),
    history: chenfuClone(CHENFU_DEMO_HISTORY)
  };
}

function chenfuData() {
  if (chenfuStore) return chenfuStore;
  try {
    const chenfuRaw = localStorage.getItem(CHENFU_STORE_KEY);
    chenfuStore = chenfuRaw ? JSON.parse(chenfuRaw) : chenfuSeed();
  } catch (chenfuError) {
    chenfuStore = chenfuSeed();
  }
  return chenfuStore;
}

function chenfuPersist() {
  try {
    localStorage.setItem(CHENFU_STORE_KEY, JSON.stringify(chenfuData()));
  } catch (chenfuError) {}
}

function chenfuFail(chenfuMessage, chenfuCode) {
  const chenfuError = new Error(chenfuMessage);
  chenfuError.code = chenfuCode;
  chenfuError.status = chenfuCode;
  throw chenfuError;
}

function chenfuBody(chenfuBodyValue) {
  if (!chenfuBodyValue) return {};
  if (typeof chenfuBodyValue === 'string') {
    try { return JSON.parse(chenfuBodyValue); } catch (chenfuError) { return {}; }
  }
  return chenfuBodyValue;
}

function chenfuTokenUser() {
  const chenfuToken = localStorage.getItem('chenfu_token') || '';
  if (!chenfuToken.startsWith(CHENFU_TOKEN_PREFIX)) return null;
  const chenfuId = Number(chenfuToken.slice(CHENFU_TOKEN_PREFIX.length));
  return chenfuData().users.find((chenfuUser) => chenfuUser.id === chenfuId && chenfuUser.status === 1) || null;
}

function chenfuRequireUser() {
  const chenfuUser = chenfuTokenUser();
  if (!chenfuUser) chenfuFail('请先登录', 401);
  return chenfuUser;
}

function chenfuRequireAdmin() {
  const chenfuUser = chenfuRequireUser();
  if (chenfuUser.role !== 'admin') chenfuFail('需要管理员权限', 403);
  return chenfuUser;
}

function chenfuPublicUser(chenfuUser) {
  return { id: chenfuUser.id, username: chenfuUser.username, nickname: chenfuUser.nickname, avatar: chenfuUser.avatar, role: chenfuUser.role };
}

function chenfuPaging(chenfuQuery, chenfuDefaultSize) {
  const chenfuPage = Math.max(1, Number.parseInt(chenfuQuery.get('page'), 10) || 1);
  const chenfuSize = Math.min(50, Math.max(1, Number.parseInt(chenfuQuery.get('size'), 10) || chenfuDefaultSize));
  return { chenfuPage, chenfuSize, chenfuOffset: (chenfuPage - 1) * chenfuSize };
}

function chenfuOnlineSongs() {
  return chenfuData().songs.filter((chenfuSong) => chenfuSong.status === 1);
}

function chenfuSortSongs(chenfuSongs, chenfuSort) {
  return [...chenfuSongs].sort((chenfuA, chenfuB) => (
    chenfuSort === 'latest'
      ? String(chenfuB.release_date || '').localeCompare(String(chenfuA.release_date || ''))
      : Number(chenfuB.plays) - Number(chenfuA.plays)
  ));
}

function chenfuSongById(chenfuId) {
  return chenfuData().songs.find((chenfuSong) => chenfuSong.id === Number(chenfuId) && chenfuSong.status === 1) || null;
}

function chenfuPlaylistCount(chenfuId) {
  return chenfuData().playlistSongs.filter((chenfuRow) => chenfuRow.playlist_id === Number(chenfuId)).length;
}

function chenfuPlaylistSongs(chenfuId) {
  const chenfuRows = chenfuData().playlistSongs
    .filter((chenfuRow) => chenfuRow.playlist_id === Number(chenfuId))
    .sort((chenfuA, chenfuB) => chenfuA.sort_order - chenfuB.sort_order);
  return chenfuRows.map((chenfuRow) => chenfuSongById(chenfuRow.song_id)).filter(Boolean);
}

function chenfuFavoriteSongs(chenfuUserId) {
  return chenfuData().favorites
    .filter((chenfuRow) => chenfuRow.user_id === chenfuUserId)
    .sort((chenfuA, chenfuB) => String(chenfuB.created_at).localeCompare(String(chenfuA.created_at)))
    .map((chenfuRow) => {
      const chenfuSong = chenfuSongById(chenfuRow.song_id);
      return chenfuSong ? { ...chenfuSong, favorited_at: chenfuRow.created_at } : null;
    })
    .filter(Boolean);
}

function chenfuHistorySongs(chenfuUserId) {
  const chenfuSeen = new Set();
  const chenfuList = [];
  chenfuData().history
    .filter((chenfuRow) => chenfuRow.user_id === chenfuUserId)
    .sort((chenfuA, chenfuB) => String(chenfuB.played_at).localeCompare(String(chenfuA.played_at)))
    .forEach((chenfuRow) => {
      if (chenfuSeen.has(chenfuRow.song_id) || chenfuList.length >= 20) return;
      const chenfuSong = chenfuSongById(chenfuRow.song_id);
      if (!chenfuSong) return;
      chenfuSeen.add(chenfuRow.song_id);
      chenfuList.push({ ...chenfuSong, played_at: chenfuRow.played_at });
    });
  return chenfuList;
}

function chenfuHandleAuth(chenfuAction, chenfuOptions) {
  const chenfuPayload = chenfuBody(chenfuOptions.body);
  if (chenfuAction === 'login') {
    const chenfuUser = chenfuData().users.find((chenfuItem) => chenfuItem.username === String(chenfuPayload.username || '').trim());
    if (!chenfuUser || String(chenfuPayload.password || '').length < 6) chenfuFail('账号或密码不正确', 400);
    if (chenfuUser.status !== 1) chenfuFail('该账号已停用', 403);
    return { token: `${CHENFU_TOKEN_PREFIX}${chenfuUser.id}`, user: chenfuPublicUser(chenfuUser) };
  }
  if (chenfuAction === 'register') {
    const chenfuUsername = String(chenfuPayload.username || '').trim();
    const chenfuNickname = String(chenfuPayload.nickname || '').trim();
    const chenfuPassword = String(chenfuPayload.password || '');
    if (!/^[A-Za-z0-9_]{4,20}$/.test(chenfuUsername)) chenfuFail('用户名需为 4–20 位字母、数字或下划线', 400);
    if (chenfuNickname.length < 2 || chenfuNickname.length > 20) chenfuFail('昵称需为 2–20 个字符', 400);
    if (!/^(?=.*[A-Za-z])(?=.*\d).{6,20}$/.test(chenfuPassword)) chenfuFail('密码需为 6–20 位且包含字母和数字', 400);
    if (chenfuData().users.some((chenfuItem) => chenfuItem.username === chenfuUsername)) chenfuFail('该用户名已注册', 409);
    const chenfuUser = {
      id: Math.max(0, ...chenfuData().users.map((chenfuItem) => chenfuItem.id)) + 1,
      username: chenfuUsername,
      nickname: chenfuNickname,
      avatar: CHENFU_DEFAULT_AVATAR,
      role: 'user',
      status: 1,
      created_at: new Date().toISOString().slice(0, 19).replace('T', ' ')
    };
    chenfuData().users.push(chenfuUser);
    chenfuPersist();
    return { token: `${CHENFU_TOKEN_PREFIX}${chenfuUser.id}`, user: chenfuPublicUser(chenfuUser) };
  }
  return chenfuPublicUser(chenfuRequireUser());
}

function chenfuAdminList(chenfuEntity, chenfuQuery) {
  chenfuRequireAdmin();
  const chenfuConfig = CHENFU_ENTITIES[chenfuEntity];
  if (!chenfuConfig) chenfuFail('管理实体不存在', 404);
  const chenfuKeyword = String(chenfuQuery.get('keyword') || '').trim().toLowerCase();
  const chenfuRows = chenfuData()[chenfuEntity]
    .filter((chenfuRow) => !chenfuKeyword || chenfuConfig.search.some((chenfuField) => String(chenfuRow[chenfuField] || '').toLowerCase().includes(chenfuKeyword)))
    .sort((chenfuA, chenfuB) => Number(chenfuB.id) - Number(chenfuA.id));
  const { chenfuPage, chenfuSize, chenfuOffset } = chenfuPaging(chenfuQuery, 6);
  return { list: chenfuRows.slice(chenfuOffset, chenfuOffset + chenfuSize), total: chenfuRows.length, page: chenfuPage, size: chenfuSize };
}

function chenfuAdminSave(chenfuEntity, chenfuId, chenfuPayload, chenfuCreating) {
  chenfuRequireAdmin();
  const chenfuConfig = CHENFU_ENTITIES[chenfuEntity];
  if (!chenfuConfig) chenfuFail('管理实体不存在', 404);
  const chenfuRows = chenfuData()[chenfuEntity];
  const chenfuTarget = chenfuCreating ? null : chenfuRows.find((chenfuRow) => chenfuRow.id === Number(chenfuId));
  if (!chenfuCreating && !chenfuTarget) chenfuFail('记录不存在', 404);
  const chenfuRecord = chenfuCreating ? { ...chenfuConfig.defaults, id: Math.max(0, ...chenfuRows.map((chenfuRow) => chenfuRow.id)) + 1 } : chenfuTarget;
  chenfuConfig.fields.forEach((chenfuField) => {
    if (chenfuPayload[chenfuField] === undefined) return;
    let chenfuValue = chenfuPayload[chenfuField];
    if (['duration', 'plays', 'status'].includes(chenfuField)) chenfuValue = Number(chenfuValue);
    if (['title', 'artist', 'username', 'nickname'].includes(chenfuField)) chenfuValue = String(chenfuValue).trim();
    chenfuRecord[chenfuField] = chenfuValue;
  });
  chenfuConfig.required.forEach((chenfuField) => {
    if (!String(chenfuRecord[chenfuField] || '').trim()) chenfuFail(`${chenfuField} 不能为空`, 400);
  });
  if (chenfuEntity === 'users') {
    if (!/^[A-Za-z0-9_]{4,20}$/.test(chenfuRecord.username)) chenfuFail('登录账号需为 4–20 位字母、数字或下划线', 400);
    if (chenfuData().users.some((chenfuRow) => chenfuRow.username === chenfuRecord.username && chenfuRow.id !== chenfuRecord.id)) chenfuFail('该登录账号已存在', 409);
    if (!['admin', 'user'].includes(chenfuRecord.role)) chenfuRecord.role = 'user';
  }
  if (chenfuCreating) {
    if (chenfuEntity === 'users') chenfuRecord.created_at = new Date().toISOString().slice(0, 19).replace('T', ' ');
    if (chenfuEntity === 'songs') chenfuRecord.created_at = new Date().toISOString().slice(0, 19).replace('T', ' ');
    chenfuRows.push(chenfuRecord);
  }
  chenfuPersist();
  return chenfuRecord;
}

function chenfuAdminDelete(chenfuEntity, chenfuId) {
  chenfuRequireAdmin();
  const chenfuIdNumber = Number(chenfuId);
  const chenfuDataStore = chenfuData();
  if (!CHENFU_ENTITIES[chenfuEntity]) chenfuFail('管理实体不存在', 404);
  chenfuDataStore[chenfuEntity] = chenfuDataStore[chenfuEntity].filter((chenfuRow) => chenfuRow.id !== chenfuIdNumber);
  if (chenfuEntity === 'songs') {
    chenfuDataStore.playlistSongs = chenfuDataStore.playlistSongs.filter((chenfuRow) => chenfuRow.song_id !== chenfuIdNumber);
    chenfuDataStore.favorites = chenfuDataStore.favorites.filter((chenfuRow) => chenfuRow.song_id !== chenfuIdNumber);
    chenfuDataStore.history = chenfuDataStore.history.filter((chenfuRow) => chenfuRow.song_id !== chenfuIdNumber);
  }
  if (chenfuEntity === 'playlists') chenfuDataStore.playlistSongs = chenfuDataStore.playlistSongs.filter((chenfuRow) => chenfuRow.playlist_id !== chenfuIdNumber);
  if (chenfuEntity === 'users') {
    chenfuDataStore.favorites = chenfuDataStore.favorites.filter((chenfuRow) => chenfuRow.user_id !== chenfuIdNumber);
    chenfuDataStore.history = chenfuDataStore.history.filter((chenfuRow) => chenfuRow.user_id !== chenfuIdNumber);
  }
  chenfuPersist();
  return null;
}

function chenfuAdminStats() {
  chenfuRequireAdmin();
  const chenfuDataStore = chenfuData();
  const chenfuCounts = {
    songs: chenfuDataStore.songs.length,
    playlists: chenfuDataStore.playlists.length,
    users: chenfuDataStore.users.length,
    plays: chenfuDataStore.songs.reduce((chenfuSum, chenfuSong) => chenfuSum + Number(chenfuSong.plays || 0), 0),
    favorites: chenfuDataStore.favorites.length
  };
  const chenfuGenreMap = {};
  chenfuDataStore.songs.filter((chenfuSong) => chenfuSong.status === 1).forEach((chenfuSong) => {
    chenfuGenreMap[chenfuSong.genre] = (chenfuGenreMap[chenfuSong.genre] || 0) + 1;
  });
  const chenfuGenres = Object.entries(chenfuGenreMap)
    .map(([chenfuName, chenfuValue]) => ({ name: chenfuName, value: chenfuValue }))
    .sort((chenfuA, chenfuB) => chenfuB.value - chenfuA.value);
  const chenfuDaily = [];
  for (let chenfuDay = 6; chenfuDay >= 0; chenfuDay -= 1) {
    const chenfuDate = new Date();
    chenfuDate.setDate(chenfuDate.getDate() - chenfuDay);
    const chenfuKey = chenfuDate.toISOString().slice(0, 10);
    chenfuDaily.push({ date: chenfuKey, value: chenfuDataStore.users.filter((chenfuUser) => String(chenfuUser.created_at).slice(0, 10) === chenfuKey).length });
  }
  const chenfuPopular = [...chenfuDataStore.songs]
    .sort((chenfuA, chenfuB) => Number(chenfuB.plays) - Number(chenfuA.plays))
    .slice(0, 5)
    .map((chenfuSong) => ({ id: chenfuSong.id, title: chenfuSong.title, artist: chenfuSong.artist, plays: chenfuSong.plays }));
  return { counts: chenfuCounts, genres: chenfuGenres, daily: chenfuDaily, popular: chenfuPopular };
}

function chenfuRecommend(chenfuPayload) {
  const chenfuPrompt = String(chenfuPayload.prompt || '').trim().slice(0, 300);
  if (chenfuPrompt.length < 2) chenfuFail('请描述你想听的音乐或此刻的心情', 400);
  const chenfuKeywordMap = { 开心: '流行', 难过: '情绪', 学习: '民谣', 运动: '说唱', 摇滚: '摇滚', 周杰伦: '流行', 放松: '流行' };
  const chenfuSongs = [...chenfuOnlineSongs()].sort((chenfuA, chenfuB) => Number(chenfuB.plays) - Number(chenfuA.plays)).slice(0, 16);
  const chenfuGenre = Object.entries(chenfuKeywordMap).find(([chenfuKey]) => chenfuPrompt.includes(chenfuKey))?.[1];
  const chenfuMatched = chenfuGenre ? chenfuSongs.filter((chenfuSong) => chenfuSong.genre === chenfuGenre || chenfuSong.artist.includes(chenfuPrompt)) : [];
  const chenfuPicked = [...chenfuMatched, ...chenfuSongs.filter((chenfuSong) => !chenfuMatched.some((chenfuItem) => chenfuItem.id === chenfuSong.id))].slice(0, 3);
  return {
    message: `我理解你想要“${chenfuPrompt}”的感觉。先从这三首开始吧：它们与当下的心情很合拍，点击歌曲即可继续播放。（GitHub Pages 为静态演示，本地运行时会调用真实接口）`,
    songs: chenfuPicked,
    mode: 'local'
  };
}

export async function chenfuDemoRequest(chenfuInputPath, chenfuOptions = {}) {
  const [chenfuPathname, chenfuSearch = ''] = String(chenfuInputPath).split('?');
  const chenfuQuery = new URLSearchParams(chenfuSearch);
  const chenfuMethod = String(chenfuOptions.method || 'GET').toUpperCase();
  const chenfuSegments = chenfuPathname.split('/').filter(Boolean);
  const chenfuResource = chenfuSegments[1] || '';
  const chenfuAction = chenfuSegments[2] || '';
  const chenfuId = chenfuSegments[3] || '';

  if (chenfuResource === 'health') return { service: 'chenfu-qq-music', database: 'static-demo', time: new Date().toISOString() };

  if (chenfuResource === 'auth') return chenfuHandleAuth(chenfuAction, chenfuOptions);

  if (chenfuResource === 'home') {
    const chenfuPlaylists = [...chenfuData().playlists]
      .sort((chenfuA, chenfuB) => Number(chenfuB.plays) - Number(chenfuA.plays))
      .slice(0, 6)
      .map((chenfuPlaylist) => ({ ...chenfuPlaylist, song_count: chenfuPlaylistCount(chenfuPlaylist.id) }));
    const chenfuSongs = chenfuSortSongs(chenfuOnlineSongs(), 'hot').slice(0, 8);
    const chenfuLatest = [...chenfuOnlineSongs()]
      .sort((chenfuA, chenfuB) => String(chenfuB.release_date || '').localeCompare(String(chenfuA.release_date || '')))
      .slice(0, 6);
    return { playlists: chenfuPlaylists, songs: chenfuSongs, latest: chenfuLatest };
  }

  if (chenfuResource === 'songs') {
    if (chenfuAction) {
      const chenfuSong = chenfuSongById(chenfuAction);
      if (!chenfuSong) chenfuFail('歌曲不存在', 404);
      chenfuSong.plays = Number(chenfuSong.plays) + 1;
      chenfuPersist();
      const chenfuRelated = chenfuOnlineSongs()
        .filter((chenfuItem) => chenfuItem.genre === chenfuSong.genre && chenfuItem.id !== chenfuSong.id)
        .slice(0, 4)
        .map((chenfuItem) => ({ id: chenfuItem.id, title: chenfuItem.title, artist: chenfuItem.artist, cover: chenfuItem.cover, duration: chenfuItem.duration, plays: chenfuItem.plays }));
      return { ...chenfuSong, related: chenfuRelated };
    }
    const chenfuKeyword = String(chenfuQuery.get('keyword') || '').trim().toLowerCase();
    const chenfuGenre = String(chenfuQuery.get('genre') || '').trim();
    const chenfuSort = chenfuQuery.get('sort') === 'latest' ? 'latest' : 'hot';
    const chenfuFiltered = chenfuSortSongs(chenfuOnlineSongs(), chenfuSort).filter((chenfuSong) => {
      const chenfuHit = !chenfuKeyword || [chenfuSong.title, chenfuSong.artist, chenfuSong.album].some((chenfuText) => String(chenfuText || '').toLowerCase().includes(chenfuKeyword));
      const chenfuGenreHit = !chenfuGenre || chenfuGenre === '全部' || chenfuSong.genre === chenfuGenre;
      return chenfuHit && chenfuGenreHit;
    });
    const { chenfuPage, chenfuSize, chenfuOffset } = chenfuPaging(chenfuQuery, 8);
    return { list: chenfuFiltered.slice(chenfuOffset, chenfuOffset + chenfuSize), total: chenfuFiltered.length, page: chenfuPage, size: chenfuSize };
  }

  if (chenfuResource === 'playlists') {
    if (chenfuAction) {
      const chenfuPlaylist = chenfuData().playlists.find((chenfuItem) => chenfuItem.id === Number(chenfuAction));
      if (!chenfuPlaylist) chenfuFail('歌单不存在', 404);
      const chenfuRelated = [...chenfuData().playlists]
        .filter((chenfuItem) => chenfuItem.id !== chenfuPlaylist.id)
        .sort((chenfuA, chenfuB) => Number(chenfuB.plays) - Number(chenfuA.plays))
        .slice(0, 3)
        .map((chenfuItem) => ({ id: chenfuItem.id, title: chenfuItem.title, subtitle: chenfuItem.subtitle, cover: chenfuItem.cover, plays: chenfuItem.plays }));
      return { ...chenfuPlaylist, songs: chenfuPlaylistSongs(chenfuPlaylist.id), related: chenfuRelated };
    }
    const chenfuCategory = String(chenfuQuery.get('category') || '').trim();
    const chenfuFiltered = [...chenfuData().playlists]
      .filter((chenfuPlaylist) => !chenfuCategory || chenfuCategory === '全部' || chenfuPlaylist.category === chenfuCategory)
      .sort((chenfuA, chenfuB) => Number(chenfuB.plays) - Number(chenfuA.plays))
      .map((chenfuPlaylist) => ({ ...chenfuPlaylist, song_count: chenfuPlaylistCount(chenfuPlaylist.id) }));
    const { chenfuPage, chenfuSize, chenfuOffset } = chenfuPaging(chenfuQuery, 12);
    return { list: chenfuFiltered.slice(chenfuOffset, chenfuOffset + chenfuSize), total: chenfuFiltered.length, page: chenfuPage, size: chenfuSize };
  }

  if (chenfuResource === 'search') {
    const chenfuKeyword = String(chenfuQuery.get('keyword') || '').trim().toLowerCase();
    if (!chenfuKeyword) return { songs: [], playlists: [], total: 0 };
    const chenfuSongs = chenfuSortSongs(chenfuOnlineSongs(), 'hot')
      .filter((chenfuSong) => [chenfuSong.title, chenfuSong.artist, chenfuSong.album].some((chenfuText) => String(chenfuText || '').toLowerCase().includes(chenfuKeyword)))
      .slice(0, 30);
    const chenfuPlaylists = [...chenfuData().playlists]
      .filter((chenfuPlaylist) => [chenfuPlaylist.title, chenfuPlaylist.subtitle, chenfuPlaylist.category].some((chenfuText) => String(chenfuText || '').toLowerCase().includes(chenfuKeyword)))
      .sort((chenfuA, chenfuB) => Number(chenfuB.plays) - Number(chenfuA.plays))
      .slice(0, 10);
    return { songs: chenfuSongs, playlists: chenfuPlaylists, total: chenfuSongs.length + chenfuPlaylists.length };
  }

  if (chenfuResource === 'favorites') {
    const chenfuUser = chenfuRequireUser();
    if (chenfuAction === 'ids') return chenfuData().favorites.filter((chenfuRow) => chenfuRow.user_id === chenfuUser.id).map((chenfuRow) => chenfuRow.song_id);
    if (chenfuAction) {
      const chenfuSongId = Number(chenfuAction);
      const chenfuDataStore = chenfuData();
      if (chenfuMethod === 'DELETE') {
        chenfuDataStore.favorites = chenfuDataStore.favorites.filter((chenfuRow) => !(chenfuRow.user_id === chenfuUser.id && chenfuRow.song_id === chenfuSongId));
        chenfuPersist();
        return { favorited: false };
      }
      if (!chenfuDataStore.favorites.some((chenfuRow) => chenfuRow.user_id === chenfuUser.id && chenfuRow.song_id === chenfuSongId)) {
        chenfuDataStore.favorites.push({ user_id: chenfuUser.id, song_id: chenfuSongId, created_at: new Date().toISOString().slice(0, 19).replace('T', ' ') });
        chenfuPersist();
      }
      return { favorited: true };
    }
    const chenfuList = chenfuFavoriteSongs(chenfuUser.id);
    return { list: chenfuList, total: chenfuList.length };
  }

  if (chenfuResource === 'history') {
    const chenfuUser = chenfuRequireUser();
    if (chenfuAction) {
      chenfuData().history.push({ id: Date.now(), user_id: chenfuUser.id, song_id: Number(chenfuAction), played_at: new Date().toISOString().slice(0, 19).replace('T', ' ') });
      chenfuPersist();
      return null;
    }
    const chenfuList = chenfuHistorySongs(chenfuUser.id);
    return { list: chenfuList, total: chenfuList.length };
  }

  if (chenfuResource === 'ai') return chenfuRecommend(chenfuBody(chenfuOptions.body));

  if (chenfuResource === 'admin') {
    if (chenfuAction === 'stats') return chenfuAdminStats();
    if (!chenfuAction) chenfuFail('接口不存在', 404);
    if (chenfuId) {
      if (chenfuMethod === 'DELETE') return chenfuAdminDelete(chenfuAction, chenfuId);
      if (chenfuMethod === 'PUT') return chenfuAdminSave(chenfuAction, chenfuId, chenfuBody(chenfuOptions.body), false);
      chenfuRequireAdmin();
      const chenfuRow = chenfuData()[chenfuAction]?.find((chenfuItem) => chenfuItem.id === Number(chenfuId));
      if (!chenfuRow) chenfuFail('记录不存在', 404);
      return chenfuRow;
    }
    if (chenfuMethod === 'POST') return chenfuAdminSave(chenfuAction, '', chenfuBody(chenfuOptions.body), true);
    return chenfuAdminList(chenfuAction, chenfuQuery);
  }

  chenfuFail('接口不存在', 404);
}

export function chenfuMountDemoNotice() {
  if (sessionStorage.getItem(CHENFU_NOTICE_KEY) === '1' || document.querySelector('#chenfu-demo-notice')) return;
  const chenfuNotice = document.createElement('aside');
  chenfuNotice.id = 'chenfu-demo-notice';
  chenfuNotice.style.cssText = 'position:fixed;right:10px;bottom:132px;z-index:900;max-width:210px;padding:8px 10px;border-radius:10px;background:rgba(20,20,20,.82);color:#fff;font-size:11px;line-height:1.5;box-shadow:0 6px 18px rgba(0,0,0,.25)';
  chenfuNotice.innerHTML = '<strong style="color:#ffd84d">GitHub Pages 静态演示</strong><br>页面数据来自本地 MySQL 导出，登录、收藏与后台为前端模拟。'
    + '<button type="button" aria-label="关闭提示" style="margin-left:6px;border:0;background:transparent;color:#fff;cursor:pointer">×</button>';
  chenfuNotice.querySelector('button').addEventListener('click', () => {
    sessionStorage.setItem(CHENFU_NOTICE_KEY, '1');
    chenfuNotice.remove();
  });
  document.body.appendChild(chenfuNotice);
}
