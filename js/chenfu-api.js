// 姓名：chenfu 学号：24001010609 时间：2026-12-07
export const CHENFU_TOKEN_KEY = 'chenfu_token';
export const CHENFU_USER_KEY = 'chenfu_user';
export const CHENFU_SONG_KEY = 'chenfu_current_song';

export function chenfuEscape(chenfuValue = '') {
  return String(chenfuValue).replace(/[&<>'"]/g, (chenfuChar) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' })[chenfuChar]);
}

export function chenfuIcon(chenfuName, chenfuClass = '') {
  return `<span class="chenfu-icon ${chenfuClass}" aria-hidden="true">${chenfuName}</span>`;
}

export function chenfuFormatPlays(chenfuValue) {
  const chenfuNumber = Number(chenfuValue || 0);
  if (chenfuNumber >= 100000000) return `${(chenfuNumber / 100000000).toFixed(1)}亿`;
  if (chenfuNumber >= 10000) return `${(chenfuNumber / 10000).toFixed(chenfuNumber >= 1000000 ? 0 : 1)}万`;
  return String(chenfuNumber);
}

export function chenfuFormatTime(chenfuSeconds) {
  const chenfuSafe = Math.max(0, Math.floor(Number(chenfuSeconds) || 0));
  return `${String(Math.floor(chenfuSafe / 60)).padStart(2, '0')}:${String(chenfuSafe % 60).padStart(2, '0')}`;
}

export function chenfuGetToken() {
  return localStorage.getItem(CHENFU_TOKEN_KEY) || '';
}

export function chenfuGetUser() {
  try {
    return JSON.parse(localStorage.getItem(CHENFU_USER_KEY) || 'null');
  } catch (chenfuError) {
    return null;
  }
}

export function chenfuSaveAuth(chenfuToken, chenfuUser) {
  localStorage.setItem(CHENFU_TOKEN_KEY, chenfuToken);
  localStorage.setItem(CHENFU_USER_KEY, JSON.stringify(chenfuUser));
}

export function chenfuClearAuth() {
  localStorage.removeItem(CHENFU_TOKEN_KEY);
  localStorage.removeItem(CHENFU_USER_KEY);
}

const CHENFU_DEMO_MODE = /(^|\.)github\.io$/i.test(location.hostname) || new URLSearchParams(location.search).has('chenfu-demo');
let chenfuDemoModule = null;

async function chenfuLoadDemo() {
  if (!chenfuDemoModule) chenfuDemoModule = await import('./chenfu-demo.js');
  chenfuDemoModule.chenfuMountDemoNotice();
  return chenfuDemoModule;
}

export async function chenfuApi(chenfuPath, chenfuOptions = {}) {
  if (CHENFU_DEMO_MODE) {
    const chenfuDemo = await chenfuLoadDemo();
    try {
      return await chenfuDemo.chenfuDemoRequest(chenfuPath, chenfuOptions);
    } catch (chenfuError) {
      if (chenfuError.code === 401) {
        chenfuClearAuth();
        document.dispatchEvent(new CustomEvent('chenfu:unauthorized'));
      }
      throw chenfuError;
    }
  }
  const chenfuHeaders = { ...(chenfuOptions.headers || {}) };
  const chenfuToken = chenfuGetToken();
  if (chenfuToken) chenfuHeaders.Authorization = `Bearer ${chenfuToken}`;
  if (chenfuOptions.body && typeof chenfuOptions.body !== 'string') {
    chenfuHeaders['Content-Type'] = 'application/json';
    chenfuOptions.body = JSON.stringify(chenfuOptions.body);
  }
  const chenfuResponse = await fetch(chenfuPath, { ...chenfuOptions, headers: chenfuHeaders });
  const chenfuResult = await chenfuResponse.json().catch(() => ({ code: 500, message: '服务响应异常', data: null }));
  if (chenfuResult.code === 401) {
    chenfuClearAuth();
    document.dispatchEvent(new CustomEvent('chenfu:unauthorized'));
  }
  if (!chenfuResponse.ok || chenfuResult.code !== 0) {
    const chenfuError = new Error(chenfuResult.message || '请求失败');
    chenfuError.status = chenfuResponse.status;
    chenfuError.code = chenfuResult.code;
    throw chenfuError;
  }
  return chenfuResult.data;
}

let chenfuToastTimer;
export function chenfuToast(chenfuMessage) {
  let chenfuElement = document.querySelector('#chenfu-toast');
  if (!chenfuElement) {
    chenfuElement = document.createElement('div');
    chenfuElement.id = 'chenfu-toast';
    chenfuElement.className = 'chenfu-toast';
    chenfuElement.setAttribute('role', 'status');
    document.body.appendChild(chenfuElement);
  }
  chenfuElement.textContent = chenfuMessage;
  requestAnimationFrame(() => chenfuElement.classList.add('chenfu-show'));
  clearTimeout(chenfuToastTimer);
  chenfuToastTimer = setTimeout(() => chenfuElement.classList.remove('chenfu-show'), 2200);
}

export function chenfuSongRow(chenfuSong, chenfuIndex = -1, chenfuShowCover = true) {
  return `<article class="chenfu-song-row" data-chenfu-song-row="${chenfuSong.id}">
    ${chenfuIndex >= 0 ? `<span class="chenfu-song-index ${chenfuIndex < 3 ? 'chenfu-top' : ''}">${String(chenfuIndex + 1).padStart(2, '0')}</span>` : ''}
    ${chenfuShowCover ? `<img class="chenfu-song-cover" src="${chenfuEscape(chenfuSong.cover)}" alt="${chenfuEscape(chenfuSong.title)}封面">` : ''}
    <a class="chenfu-song-info" href="player.html?id=${chenfuSong.id}" aria-label="播放${chenfuEscape(chenfuSong.title)}">
      <div class="chenfu-song-title"><span class="chenfu-song-title-text">${chenfuEscape(chenfuSong.title)}</span><span class="chenfu-quality">SQ</span></div>
      <p class="chenfu-song-meta">${chenfuEscape(chenfuSong.artist)} · ${chenfuEscape(chenfuSong.album || chenfuSong.genre || 'QQ音乐')}</p>
    </a>
    <button class="chenfu-song-play" data-chenfu-play="${chenfuSong.id}" aria-label="快速播放">${chenfuIcon('play_circle')}</button>
    <button class="chenfu-song-action" data-chenfu-favorite="${chenfuSong.id}" aria-label="收藏">${chenfuIcon('favorite')}</button>
  </article>`;
}

export function chenfuPlaylistCard(chenfuPlaylist) {
  return `<a class="chenfu-playlist-card" href="detail.html?id=${chenfuPlaylist.id}">
    <div class="chenfu-cover-wrap">
      <img class="chenfu-cover" src="${chenfuEscape(chenfuPlaylist.cover)}" alt="${chenfuEscape(chenfuPlaylist.title)}">
      <span class="chenfu-cover-plays">${chenfuIcon('play_arrow')}${chenfuFormatPlays(chenfuPlaylist.plays)}</span>
      <span class="chenfu-cover-play">${chenfuIcon('play_arrow')}</span>
    </div>
    <h3 class="chenfu-card-title">${chenfuEscape(chenfuPlaylist.title)}</h3>
    ${chenfuPlaylist.subtitle ? `<p class="chenfu-card-subtitle">${chenfuEscape(chenfuPlaylist.subtitle)}</p>` : ''}
  </a>`;
}

export const chenfuAudio = new Audio();
chenfuAudio.preload = 'metadata';
export const chenfuPlayerState = { song: null, playing: false, queue: [] };

function chenfuReadCurrentSong() {
  try {
    return JSON.parse(localStorage.getItem(CHENFU_SONG_KEY) || 'null');
  } catch (chenfuError) {
    return null;
  }
}

function chenfuPlayerEvent() {
  document.dispatchEvent(new CustomEvent('chenfu:player', { detail: { song: chenfuPlayerState.song, playing: chenfuPlayerState.playing, currentTime: chenfuAudio.currentTime, duration: chenfuAudio.duration } }));
}

function chenfuRenderMiniPlayer() {
  const chenfuMini = document.querySelector('#chenfu-mini-player');
  if (!chenfuMini) return;
  const chenfuSong = chenfuPlayerState.song;
  chenfuMini.hidden = !chenfuSong;
  if (!chenfuSong) return;
  chenfuMini.querySelector('.chenfu-mini-cover').src = chenfuSong.cover;
  chenfuMini.querySelector('.chenfu-mini-title').textContent = chenfuSong.title;
  chenfuMini.querySelector('.chenfu-mini-artist').textContent = chenfuSong.artist;
  chenfuMini.querySelector('[data-chenfu-toggle]').innerHTML = chenfuIcon(chenfuPlayerState.playing ? 'pause' : 'play_arrow');
  chenfuMini.classList.toggle('chenfu-is-playing', chenfuPlayerState.playing);
}

export function chenfuPlaySong(chenfuSong, chenfuAutoplay = true, chenfuQueue = null) {
  if (!chenfuSong) return;
  if (chenfuQueue) chenfuPlayerState.queue = chenfuQueue;
  const chenfuChanged = chenfuPlayerState.song?.id !== chenfuSong.id;
  chenfuPlayerState.song = chenfuSong;
  localStorage.setItem(CHENFU_SONG_KEY, JSON.stringify(chenfuSong));
  if (chenfuChanged || !chenfuAudio.src) {
    chenfuAudio.src = chenfuSong.audio_url || 'assets/chenfu-preview.mp3';
    chenfuAudio.currentTime = 0;
  }
  if (chenfuAutoplay) {
    chenfuAudio.play().catch(() => chenfuToast('点击播放按钮即可开始试听'));
  }
  chenfuRenderMiniPlayer();
  chenfuPlayerEvent();
  if (chenfuGetToken()) chenfuApi(`/api/history/${chenfuSong.id}`, { method: 'POST' }).catch(() => {});
}

export function chenfuTogglePlay() {
  if (!chenfuPlayerState.song) return;
  if (chenfuAudio.paused) chenfuAudio.play().catch(() => chenfuToast('音频加载中，请稍后再试'));
  else chenfuAudio.pause();
}

export async function chenfuStepSong(chenfuDirection = 1) {
  let chenfuQueue = chenfuPlayerState.queue;
  if (!chenfuQueue.length) {
    const chenfuData = await chenfuApi('/api/songs?size=20');
    chenfuQueue = chenfuData.list;
    chenfuPlayerState.queue = chenfuQueue;
  }
  const chenfuIndex = chenfuQueue.findIndex((chenfuSong) => chenfuSong.id === chenfuPlayerState.song?.id);
  const chenfuNextIndex = (chenfuIndex + chenfuDirection + chenfuQueue.length) % chenfuQueue.length;
  chenfuPlaySong(chenfuQueue[chenfuNextIndex], true, chenfuQueue);
}

export function chenfuSeek(chenfuRatio) {
  if (Number.isFinite(chenfuAudio.duration)) chenfuAudio.currentTime = Math.max(0, Math.min(1, chenfuRatio)) * chenfuAudio.duration;
}

export async function chenfuToggleFavorite(chenfuSongId) {
  if (!chenfuGetToken()) {
    chenfuToast('登录后即可收藏音乐');
    setTimeout(() => { location.href = `login.html?redirect=${encodeURIComponent(location.pathname.split('/').pop() + location.search)}`; }, 600);
    return null;
  }
  const chenfuButton = document.querySelector(`[data-chenfu-favorite="${chenfuSongId}"]`);
  const chenfuActive = chenfuButton?.classList.contains('chenfu-active');
  const chenfuData = await chenfuApi(`/api/favorites/${chenfuSongId}`, { method: chenfuActive ? 'DELETE' : 'POST' });
  document.querySelectorAll(`[data-chenfu-favorite="${chenfuSongId}"]`).forEach((chenfuElement) => {
    chenfuElement.classList.toggle('chenfu-active', chenfuData.favorited);
    const chenfuIconElement = chenfuElement.querySelector('.chenfu-icon');
    if (chenfuIconElement) chenfuIconElement.style.color = chenfuData.favorited ? '#20c878' : '';
  });
  chenfuToast(chenfuData.favorited ? '已添加到我喜欢的音乐' : '已取消收藏');
  return chenfuData.favorited;
}

export async function chenfuSyncFavoriteIcons() {
  if (!chenfuGetToken()) return;
  try {
    const chenfuIds = await chenfuApi('/api/favorites/ids');
    document.querySelectorAll('[data-chenfu-favorite]').forEach((chenfuElement) => {
      const chenfuActive = chenfuIds.includes(Number(chenfuElement.dataset.chenfuFavorite));
      chenfuElement.classList.toggle('chenfu-active', chenfuActive);
      const chenfuIconElement = chenfuElement.querySelector('.chenfu-icon');
      if (chenfuIconElement) chenfuIconElement.style.color = chenfuActive ? '#20c878' : '';
    });
  } catch (chenfuError) {}
}

export function chenfuMountChrome(chenfuActive = '') {
  const chenfuNavHost = document.querySelector('#chenfu-bottom-nav');
  if (chenfuNavHost) {
    const chenfuItems = [
      ['home', 'index', '首页', 'index.html'],
      ['play_circle', 'video', '视频', 'video.html'],
      ['music_note', 'shuage', '刷歌', 'shuage.html'],
      ['auto_awesome', 'xingguang', '星光', 'xingguang.html'],
      ['person', 'profile', '我的', 'profile.html']
    ];
    chenfuNavHost.innerHTML = `<footer class="chenfu-bottom-nav">${chenfuItems.map(([chenfuIconName, chenfuKey, chenfuLabel, chenfuHref]) => `<a class="chenfu-nav-item ${chenfuKey === 'ai' ? 'chenfu-nav-ai' : ''} ${chenfuActive === chenfuKey ? 'chenfu-active' : ''}" href="${chenfuHref}">${chenfuIcon(chenfuIconName)}<span>${chenfuLabel}</span></a>`).join('')}</footer>`;
  }
  if (!document.querySelector('#chenfu-mini-player') && !document.body.classList.contains('chenfu-no-mini')) {
    const chenfuMini = document.createElement('aside');
    chenfuMini.id = 'chenfu-mini-player';
    chenfuMini.className = 'chenfu-mini-player';
    chenfuMini.hidden = true;
    chenfuMini.innerHTML = `<a class="chenfu-mini-info-link" href="player.html"><img class="chenfu-mini-cover" src="images/chenfu-cover-01.jpg" alt="当前歌曲"></a><a class="chenfu-mini-info" href="player.html"><div class="chenfu-mini-title"></div><p class="chenfu-mini-artist"></p></a><button class="chenfu-mini-button" data-chenfu-toggle aria-label="播放或暂停">${chenfuIcon('play_arrow')}</button><button class="chenfu-mini-button" data-chenfu-next aria-label="下一首">${chenfuIcon('skip_next')}</button>`;
    document.body.appendChild(chenfuMini);
    chenfuMini.querySelector('.chenfu-mini-info-link').addEventListener('click', (chenfuEvent) => {
      if (chenfuPlayerState.song) chenfuEvent.currentTarget.href = `player.html?id=${chenfuPlayerState.song.id}`;
    });
    chenfuMini.querySelector('.chenfu-mini-info').addEventListener('click', (chenfuEvent) => {
      if (chenfuPlayerState.song) chenfuEvent.currentTarget.href = `player.html?id=${chenfuPlayerState.song.id}`;
    });
  }
  chenfuPlayerState.song = chenfuReadCurrentSong();
  if (chenfuPlayerState.song && !chenfuAudio.src) chenfuAudio.src = chenfuPlayerState.song.audio_url || 'assets/chenfu-preview.mp3';
  chenfuRenderMiniPlayer();
}

chenfuAudio.addEventListener('play', () => {
  chenfuPlayerState.playing = true;
  chenfuRenderMiniPlayer();
  chenfuPlayerEvent();
});
chenfuAudio.addEventListener('pause', () => {
  chenfuPlayerState.playing = false;
  chenfuRenderMiniPlayer();
  chenfuPlayerEvent();
});
chenfuAudio.addEventListener('timeupdate', chenfuPlayerEvent);
chenfuAudio.addEventListener('loadedmetadata', chenfuPlayerEvent);
chenfuAudio.addEventListener('ended', () => chenfuStepSong(1).catch(() => {}));

document.addEventListener('click', async (chenfuEvent) => {
  const chenfuPlayButton = chenfuEvent.target.closest('[data-chenfu-play]');
  const chenfuFavoriteButton = chenfuEvent.target.closest('[data-chenfu-favorite]');
  if (chenfuPlayButton) {
    chenfuEvent.preventDefault();
    chenfuEvent.stopPropagation();
    try {
      const chenfuSong = await chenfuApi(`/api/songs/${chenfuPlayButton.dataset.chenfuPlay}`);
      chenfuPlaySong(chenfuSong);
    } catch (chenfuError) {
      chenfuToast(chenfuError.message);
    }
  }
  if (chenfuFavoriteButton) {
    chenfuEvent.preventDefault();
    chenfuEvent.stopPropagation();
    try {
      await chenfuToggleFavorite(chenfuFavoriteButton.dataset.chenfuFavorite);
    } catch (chenfuError) {
      chenfuToast(chenfuError.message);
    }
  }
  if (chenfuEvent.target.closest('[data-chenfu-toggle]')) chenfuTogglePlay();
  if (chenfuEvent.target.closest('[data-chenfu-next]')) chenfuStepSong(1).catch((chenfuError) => chenfuToast(chenfuError.message));
});
