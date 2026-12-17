// 姓名：chenfu 学号：24001010609 时间：2026-12-07
import { chenfuApi, chenfuAudio, chenfuPlayerState, chenfuPlaySong, chenfuTogglePlay, chenfuStepSong, chenfuSeek, chenfuFormatTime, chenfuEscape, chenfuToast, chenfuToggleFavorite, chenfuGetToken } from './chenfu-api.js';

const CHENFU_SG_MOODS = {
  familiar: { text: '熟悉的旋律，选首常听的歌慢慢听', query: '/api/songs?size=20&genre=流行' },
  dj: { text: '动感 DJ 时间，把节奏拉满', query: '/api/songs?size=20&genre=电子' },
  walk: { text: '散步模式，来点松弛的民谣', query: '/api/songs?size=20&genre=民谣' },
  hot: { text: '热门歌曲，大家都在听', query: '/api/songs?size=20&sort=popular' }
};

let chenfuSgQueue = [];
let chenfuSgSeeking = false;

function chenfuSgNumber(chenfuValue) {
  const chenfuNumber = Number(chenfuValue) || 0;
  if (chenfuNumber >= 100000000) return `${(chenfuNumber / 100000000).toFixed(0)}亿`;
  if (chenfuNumber >= 10000) return `${(chenfuNumber / 10000).toFixed(0)}w+`;
  return String(chenfuNumber);
}

function chenfuSgRender(chenfuSong) {
  if (!chenfuSong) return;
  document.querySelector('#chenfu-sg-bg').style.backgroundImage = `url("${chenfuEscape(chenfuSong.cover)}")`;
  document.querySelector('#chenfu-sg-title').textContent = chenfuSong.title;
  document.querySelector('#chenfu-sg-artist').textContent = chenfuSong.artist;
  document.querySelector('#chenfu-sg-album').textContent = chenfuSong.album ? `专辑：${chenfuSong.album}` : '曲：课程演示音频';
  document.querySelector('#chenfu-sg-desc').textContent = chenfuSong.description || '我的 QQ 音乐';
  document.querySelector('#chenfu-sg-vertical').innerHTML = [...chenfuSong.title.slice(0, 6)].map((chenfuChar) => `<span>${chenfuEscape(chenfuChar)}</span>`).join('');
  document.querySelector('#chenfu-sg-like-count').textContent = chenfuSgNumber(chenfuSong.plays);
  document.title = `${chenfuSong.title} - ${chenfuSong.artist}`;
  chenfuSgSyncLike(chenfuSong.id);
}

async function chenfuSgSyncLike(chenfuSongId) {
  const chenfuLike = document.querySelector('#chenfu-sg-like');
  let chenfuActive = false;
  if (chenfuGetToken()) {
    try {
      const chenfuIds = await chenfuApi('/api/favorites/ids');
      chenfuActive = chenfuIds.includes(Number(chenfuSongId));
    } catch (chenfuError) {}
  }
  chenfuLike.classList.toggle('chenfu-active', chenfuActive);
}

async function chenfuSgLoadQueue(chenfuQuery, chenfuPlay) {
  try {
    const chenfuData = await chenfuApi(chenfuQuery);
    chenfuSgQueue = chenfuData.list || [];
    if (!chenfuSgQueue.length) return chenfuToast('这个分类暂时没有歌曲');
    chenfuPlayerState.queue = chenfuSgQueue;
    if (chenfuPlay) chenfuPlaySong(chenfuSgQueue[0], true, chenfuSgQueue);
  } catch (chenfuError) {
    chenfuToast(chenfuError.message);
  }
}

async function chenfuSgInit() {
  if (chenfuPlayerState.song) {
    chenfuSgRender(chenfuPlayerState.song);
    if (!chenfuPlayerState.queue.length) await chenfuSgLoadQueue('/api/songs?size=20', false);
    if (chenfuAudio.paused) chenfuAudio.play().catch(() => {});
    return;
  }
  await chenfuSgLoadQueue('/api/songs?size=20', true);
}

document.addEventListener('chenfu:player', (chenfuEvent) => {
  const { song, playing, currentTime, duration } = chenfuEvent.detail;
  if (!song) return;
  if (chenfuPlayerState.song?.id !== Number(document.querySelector('#chenfu-sg-title').dataset.songId)) chenfuSgRender(song);
  document.querySelector('#chenfu-sg-title').dataset.songId = song.id;
  document.querySelector('#chenfu-sg-play').innerHTML = `<span class="chenfu-icon">${playing ? 'pause' : 'play_arrow'}</span>`;
  document.querySelector('#chenfu-sg-play').classList.toggle('chenfu-active', playing);
  document.querySelector('#chenfu-sg-current').textContent = chenfuFormatTime(currentTime || 0);
  document.querySelector('#chenfu-sg-duration').textContent = chenfuFormatTime(duration || 0);
  if (!chenfuSgSeeking && Number.isFinite(duration) && duration > 0) {
    document.querySelector('#chenfu-sg-range').value = String(Math.round((currentTime / duration) * 1000));
  }
});

document.querySelector('#chenfu-sg-play').addEventListener('click', () => chenfuTogglePlay());
document.querySelector('#chenfu-sg-prev').addEventListener('click', () => chenfuStepSong(-1));
document.querySelector('#chenfu-sg-next').addEventListener('click', () => chenfuStepSong(1));
document.querySelector('#chenfu-sg-list').addEventListener('click', () => {
  const chenfuSong = chenfuPlayerState.song;
  location.href = chenfuSong ? `player.html?id=${chenfuSong.id}` : 'player.html';
});
document.querySelector('#chenfu-sg-back').addEventListener('click', () => {
  if (history.length > 1) history.back(); else location.href = 'index.html';
});
document.querySelector('#chenfu-sg-more').addEventListener('click', () => chenfuToast('课程演示：更多功能暂未开放'));
document.querySelector('#chenfu-sg-comment').addEventListener('click', () => chenfuToast('课程演示：评论功能暂未开放'));

document.querySelector('#chenfu-sg-like').addEventListener('click', async () => {
  if (!chenfuPlayerState.song) return;
  if (!chenfuGetToken()) {
    chenfuToast('请先登录后再收藏');
    return;
  }
  try {
    const chenfuFavorited = await chenfuToggleFavorite(chenfuPlayerState.song.id);
    document.querySelector('#chenfu-sg-like').classList.toggle('chenfu-active', chenfuFavorited);
  } catch (chenfuError) {
    chenfuToast(chenfuError.message);
  }
});

document.querySelector('#chenfu-sg-repeat').addEventListener('click', (chenfuEvent) => {
  chenfuAudio.loop = !chenfuAudio.loop;
  chenfuEvent.currentTarget.classList.toggle('chenfu-active', chenfuAudio.loop);
  chenfuToast(chenfuAudio.loop ? '已开启单曲循环' : '已关闭单曲循环');
});

const chenfuSgRange = document.querySelector('#chenfu-sg-range');
chenfuSgRange.addEventListener('input', (chenfuEvent) => {
  chenfuSgSeeking = true;
  chenfuSeek(Number(chenfuEvent.target.value) / 1000);
});
chenfuSgRange.addEventListener('change', () => { chenfuSgSeeking = false; });

document.querySelectorAll('[data-mood]').forEach((chenfuButton) => chenfuButton.addEventListener('click', async () => {
  const chenfuMood = CHENFU_SG_MOODS[chenfuButton.dataset.mood];
  document.querySelector('#chenfu-sg-mood-text').textContent = chenfuMood.text;
  document.querySelectorAll('[data-mood]').forEach((chenfuItem) => chenfuItem.classList.toggle('chenfu-active', chenfuItem === chenfuButton));
  await chenfuSgLoadQueue(chenfuMood.query, true);
}));

document.querySelector('#chenfu-sg-mood-close').addEventListener('click', () => {
  document.querySelector('#chenfu-sg-mood').hidden = true;
});

let chenfuSgStartY = 0;
const chenfuSgApp = document.querySelector('.chenfu-sg-app');
chenfuSgApp.addEventListener('touchstart', (chenfuEvent) => { chenfuSgStartY = chenfuEvent.touches[0].clientY; }, { passive: true });
chenfuSgApp.addEventListener('touchend', (chenfuEvent) => {
  const chenfuDistance = chenfuEvent.changedTouches[0].clientY - chenfuSgStartY;
  if (chenfuDistance < -70) chenfuStepSong(1);
  else if (chenfuDistance > 70) chenfuStepSong(-1);
}, { passive: true });

document.querySelector('.chenfu-sg-app').addEventListener('pointerdown', function chenfuSgResume() {
  if (chenfuPlayerState.song && chenfuAudio.paused) chenfuAudio.play().catch(() => {});
}, { once: true });

chenfuSgInit();
