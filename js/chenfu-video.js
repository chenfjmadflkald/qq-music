// 姓名：chenfu 学号：24001010609 时间：2026-12-07
import { chenfuApi, chenfuAudio, chenfuPlayerState, chenfuPlaySong, chenfuTogglePlay, chenfuMountChrome, chenfuToast, chenfuToggleFavorite, chenfuGetToken } from './chenfu-api.js';

const CHENFU_VD_FEEDS = {
  discover: { query: '/api/songs?size=12', hint: '发现 · 热门 MV' },
  hear: { query: '/api/songs?size=12&genre=流行', hint: '听见 · 华语流行' },
  live: { query: '/api/songs?size=12&genre=说唱', hint: '直播 · 说唱现场' },
  friend: { query: '/api/songs?size=12&genre=民谣', hint: '交友 · 民谣分享' },
  see: { query: '/api/songs?size=12&genre=电子', hint: '看见 · 电子舞台' },
  interact: { query: '/api/songs?size=12&sort=latest', hint: '互动 · 新歌首发' },
  play: { query: '/api/songs?size=12&genre=摇滚', hint: '约玩 · 摇滚现场' }
};

const CHENFU_VD_FOLLOW_KEY = 'chenfu_video_follows';
let chenfuVdQueue = [];
let chenfuVdIndex = 0;
let chenfuVdLiked = false;
let chenfuVdStartY = 0;

chenfuMountChrome('video');

function chenfuVdFollows() {
  try {
    return JSON.parse(localStorage.getItem(CHENFU_VD_FOLLOW_KEY) || '[]');
  } catch (chenfuError) {
    return [];
  }
}

function chenfuVdFormat(chenfuValue) {
  const chenfuNumber = Number(chenfuValue) || 0;
  if (chenfuNumber >= 100000000) return `${(chenfuNumber / 100000000).toFixed(0)}亿`;
  if (chenfuNumber >= 10000) return `${(chenfuNumber / 10000).toFixed(0)}w`;
  return String(chenfuNumber);
}

function chenfuVdRender(chenfuSong) {
  if (!chenfuSong) return;
  document.querySelector('#chenfu-vd-cover').src = chenfuSong.cover;
  document.querySelector('#chenfu-vd-author').textContent = chenfuSong.artist;
  document.querySelector('#chenfu-vd-caption').textContent = `${chenfuSong.artist}《${chenfuSong.title}》MV`;
  document.querySelector('#chenfu-vd-desc').textContent = chenfuSong.description || '好音乐值得被看见，戴上耳机听完这一首。';
  document.querySelector('#chenfu-vd-note').textContent = `${chenfuSong.title}-${chenfuSong.artist}`;
  document.querySelector('#chenfu-vd-like-count').textContent = chenfuVdFormat(chenfuSong.plays);
  const chenfuSearch = document.querySelector('#chenfu-vd-search');
  chenfuSearch.href = `search.html?keyword=${encodeURIComponent(chenfuSong.artist)}`;
  document.querySelector('#chenfu-vd-search-text').textContent = `相关搜索 · ${chenfuSong.artist}更多相关视频`;
  const chenfuFollow = document.querySelector('#chenfu-vd-follow');
  const chenfuIsFollowed = chenfuVdFollows().includes(chenfuSong.artist);
  chenfuFollow.textContent = chenfuIsFollowed ? '已关注' : '关注';
  chenfuFollow.classList.toggle('chenfu-active', chenfuIsFollowed);
  chenfuVdLiked = false;
  document.querySelector('#chenfu-vd-like').classList.remove('chenfu-active');
  document.title = `${chenfuSong.title} MV - QQ音乐`;
  if (chenfuGetToken()) {
    chenfuApi('/api/favorites/ids').then((chenfuIds) => {
      document.querySelector('#chenfu-vd-collect').classList.toggle('chenfu-active', chenfuIds.includes(Number(chenfuSong.id)));
    }).catch(() => {});
  }
}

async function chenfuVdLoadFeed(chenfuFeedKey) {
  const chenfuFeed = CHENFU_VD_FEEDS[chenfuFeedKey];
  try {
    const chenfuData = await chenfuApi(chenfuFeed.query);
    chenfuVdQueue = chenfuData.list || [];
    const chenfuCurrentId = chenfuPlayerState.song?.id;
    chenfuVdIndex = chenfuCurrentId && chenfuVdQueue.length > 1 && chenfuVdQueue[0].id === chenfuCurrentId ? 1 : 0;
    if (!chenfuVdQueue.length) return chenfuToast('该频道暂时没有视频');
    document.querySelector('#chenfu-vd-stage').dataset.hint = chenfuFeed.hint;
    chenfuVdRender(chenfuVdQueue[chenfuVdIndex]);
    chenfuPlaySong(chenfuVdQueue[chenfuVdIndex], true, chenfuVdQueue);
  } catch (chenfuError) {
    chenfuToast(chenfuError.message);
  }
}

function chenfuVdStep(chenfuDirection) {
  if (!chenfuVdQueue.length) return;
  chenfuVdIndex = (chenfuVdIndex + chenfuDirection + chenfuVdQueue.length) % chenfuVdQueue.length;
  chenfuVdRender(chenfuVdQueue[chenfuVdIndex]);
  chenfuPlaySong(chenfuVdQueue[chenfuVdIndex], true, chenfuVdQueue);
}

document.addEventListener('chenfu:player', (chenfuEvent) => {
  const { playing } = chenfuEvent.detail;
  document.querySelector('#chenfu-vd-play').innerHTML = `<span class="chenfu-icon">${playing ? 'pause' : 'play_arrow'}</span>`;
  document.querySelector('.chenfu-vd-media').classList.toggle('chenfu-playing', Boolean(playing));
});

document.querySelector('#chenfu-vd-play').addEventListener('click', () => chenfuTogglePlay());
document.querySelector('#chenfu-vd-cover').addEventListener('click', () => chenfuTogglePlay());

document.querySelector('#chenfu-vd-like').addEventListener('click', () => {
  chenfuVdLiked = !chenfuVdLiked;
  const chenfuButton = document.querySelector('#chenfu-vd-like');
  chenfuButton.classList.toggle('chenfu-active', chenfuVdLiked);
  const chenfuCount = chenfuButton.querySelector('em');
  const chenfuBase = Number(chenfuVdQueue[chenfuVdIndex]?.plays) || 0;
  chenfuCount.textContent = chenfuVdFormat(chenfuBase + (chenfuVdLiked ? 1 : 0));
});

document.querySelector('#chenfu-vd-collect').addEventListener('click', async () => {
  if (!chenfuVdQueue[chenfuVdIndex]) return;
  if (!chenfuGetToken()) return chenfuToast('请先登录后再收藏');
  try {
    const chenfuFavorited = await chenfuToggleFavorite(chenfuVdQueue[chenfuVdIndex].id);
    document.querySelector('#chenfu-vd-collect').classList.toggle('chenfu-active', chenfuFavorited);
  } catch (chenfuError) {
    chenfuToast(chenfuError.message);
  }
});

document.querySelector('#chenfu-vd-follow').addEventListener('click', () => {
  const chenfuArtist = chenfuVdQueue[chenfuVdIndex]?.artist;
  if (!chenfuArtist) return;
  const chenfuList = chenfuVdFollows();
  const chenfuExists = chenfuList.includes(chenfuArtist);
  const chenfuNext = chenfuExists ? chenfuList.filter((chenfuItem) => chenfuItem !== chenfuArtist) : [...chenfuList, chenfuArtist];
  localStorage.setItem(CHENFU_VD_FOLLOW_KEY, JSON.stringify(chenfuNext));
  document.querySelector('#chenfu-vd-follow').textContent = chenfuExists ? '关注' : '已关注';
  document.querySelector('#chenfu-vd-follow').classList.toggle('chenfu-active', !chenfuExists);
  chenfuToast(chenfuExists ? '已取消关注' : `已关注 ${chenfuArtist}`);
});

document.querySelector('#chenfu-vd-comment').addEventListener('click', () => chenfuToast('课程演示：评论功能暂未开放'));
document.querySelector('#chenfu-vd-ring').addEventListener('click', () => chenfuToast('课程演示：铃声设置暂未开放'));
document.querySelector('#chenfu-vd-share').addEventListener('click', async () => {
  const chenfuSong = chenfuVdQueue[chenfuVdIndex];
  const chenfuLink = chenfuSong ? `${location.origin}${location.pathname.replace('video.html', 'player.html')}?id=${chenfuSong.id}` : location.href;
  try {
    await navigator.clipboard.writeText(chenfuLink);
    chenfuToast('链接已复制，去分享吧');
  } catch (chenfuError) {
    chenfuToast('分享链接：' + chenfuLink);
  }
});

document.querySelectorAll('#chenfu-vd-tabs .chenfu-vd-tab').forEach((chenfuTab) => chenfuTab.addEventListener('click', () => {
  document.querySelectorAll('#chenfu-vd-tabs .chenfu-vd-tab').forEach((chenfuItem) => chenfuItem.classList.toggle('chenfu-active', chenfuItem === chenfuTab));
  document.querySelector('#chenfu-vd-stage').classList.add('chenfu-vd-switching');
  setTimeout(() => document.querySelector('#chenfu-vd-stage').classList.remove('chenfu-vd-switching'), 260);
  chenfuVdLoadFeed(chenfuTab.dataset.feed);
}));

const chenfuVdStage = document.querySelector('#chenfu-vd-stage');
chenfuVdStage.addEventListener('touchstart', (chenfuEvent) => { chenfuVdStartY = chenfuEvent.touches[0].clientY; }, { passive: true });
chenfuVdStage.addEventListener('touchend', (chenfuEvent) => {
  const chenfuDistance = chenfuEvent.changedTouches[0].clientY - chenfuVdStartY;
  if (chenfuDistance < -70) chenfuVdStep(1);
  else if (chenfuDistance > 70) chenfuVdStep(-1);
}, { passive: true });

chenfuVdStage.addEventListener('wheel', (chenfuEvent) => {
  if (Math.abs(chenfuEvent.deltaY) < 40) return;
  chenfuVdStep(chenfuEvent.deltaY > 0 ? 1 : -1);
}, { passive: true });

chenfuVdStage.addEventListener('pointerdown', function chenfuVdResume() {
  if (chenfuPlayerState.song && chenfuAudio.paused) chenfuAudio.play().catch(() => {});
}, { once: true });

chenfuVdLoadFeed('discover');
