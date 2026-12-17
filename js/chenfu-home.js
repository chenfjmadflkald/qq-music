// 姓名：chenfu 学号：24001010609 时间：2026-12-07
import { chenfuApi, chenfuMountChrome, chenfuPlaylistCard, chenfuEscape, chenfuSyncFavoriteIcons, chenfuToast } from './chenfu-api.js';

chenfuMountChrome('home');

function chenfuHomePlays(chenfuValue) {
  const chenfuNumber = Number(chenfuValue) || 0;
  if (chenfuNumber >= 100000000) return `${(chenfuNumber / 100000000).toFixed(0)}亿`;
  if (chenfuNumber >= 10000) return `${(chenfuNumber / 10000).toFixed(0)}w+`;
  return String(chenfuNumber);
}

const CHENFU_DECK_INTERVAL = 4200;
let chenfuDeckTimer = null;

function chenfuDeckLink(chenfuPlaylist) {
  return chenfuPlaylist?.id ? `detail.html?id=${chenfuPlaylist.id}` : 'list.html';
}

function chenfuDeckFoot(chenfuSong, chenfuFallback = 'QQ音乐 · 为你精选') {
  if (!chenfuSong?.title) return chenfuFallback;
  return `${chenfuEscape(chenfuSong.title)}-${chenfuEscape(chenfuSong.artist)}`;
}

function chenfuDeckNext() {
  const chenfuDeck = document.querySelector('#chenfu-home-deck');
  if (!chenfuDeck) return;
  const chenfuCards = chenfuDeck.querySelectorAll('.chenfu-deck-card');
  if (chenfuCards.length < 2) return;
  const chenfuStep = chenfuCards[1].offsetLeft - chenfuCards[0].offsetLeft;
  const chenfuMax = chenfuDeck.scrollWidth - chenfuDeck.clientWidth;
  if (chenfuDeck.scrollLeft >= chenfuMax - 6) chenfuDeck.scrollTo({ left: 0, behavior: 'smooth' });
  else chenfuDeck.scrollBy({ left: chenfuStep, behavior: 'smooth' });
}

function chenfuStartDeck() {
  clearInterval(chenfuDeckTimer);
  chenfuDeckTimer = setInterval(chenfuDeckNext, CHENFU_DECK_INTERVAL);
  const chenfuDeck = document.querySelector('#chenfu-home-deck');
  if (!chenfuDeck) return;
  const chenfuResume = () => {
    clearInterval(chenfuDeckTimer);
    chenfuDeckTimer = setInterval(chenfuDeckNext, CHENFU_DECK_INTERVAL);
  };
  chenfuDeck.onpointerdown = () => clearInterval(chenfuDeckTimer);
  chenfuDeck.onpointerup = chenfuResume;
  chenfuDeck.onpointercancel = chenfuResume;
}

function chenfuRenderDeck(chenfuPlaylists = [], chenfuSongs = []) {
  const chenfuDeck = document.querySelector('#chenfu-home-deck');
  if (!chenfuDeck) return;
  const chenfuAt = (chenfuIndex) => chenfuPlaylists[chenfuIndex] || chenfuPlaylists[0] || null;
  const chenfuSongAt = (chenfuIndex) => chenfuSongs[chenfuIndex] || chenfuSongs[0] || null;
  const chenfuCards = [
    { tone: 'buddy', title: 'Music Buddy', sub: '音乐搭子', note: '越聊越懂你的听歌搭子', link: 'ai.html', pic: chenfuAt(0)?.cover || 'images/chenfu-cover-07.jpg' },
    { tone: 'neon', title: 'TOP Fav', sub: '百万收藏', link: chenfuDeckLink(chenfuAt(1)), foot: chenfuDeckFoot(chenfuSongAt(0)) },
    { tone: 'star', title: 'Star Mix', sub: '歌手漫游', link: chenfuDeckLink(chenfuAt(2)), pic: chenfuAt(2)?.cover || 'images/chenfu-cover-03.jpg', foot: chenfuDeckFoot(chenfuSongAt(1)) },
    { tone: 'vinyl', title: 'New Songs', sub: '新歌推荐', link: chenfuDeckLink(chenfuAt(3)), foot: chenfuDeckFoot(chenfuSongAt(2)) },
    { tone: 'daily', title: 'Daily 30', sub: '每日30首', link: chenfuDeckLink(chenfuAt(4)), pic: chenfuAt(4)?.cover || 'images/chenfu-cover-05.jpg', foot: '根据心情每日更新' },
    { tone: 'foryou', title: 'For You', sub: '私人推荐', link: chenfuDeckLink(chenfuAt(5)), pic: chenfuAt(5)?.cover || 'images/chenfu-cover-09.jpg', foot: '热门好歌立刻追随' }
  ];
  chenfuDeck.innerHTML = chenfuCards.map((chenfuCard) => `<a class="chenfu-deck-card chenfu-deck-${chenfuCard.tone}" href="${chenfuCard.link}">
    ${chenfuCard.pic ? `<img class="chenfu-deck-pic" src="${chenfuEscape(chenfuCard.pic)}" alt="${chenfuEscape(chenfuCard.title)}">` : ''}
    <span class="chenfu-deck-head"><strong>${chenfuCard.title}</strong><em>${chenfuCard.sub}</em></span>
    ${chenfuCard.tone === 'neon' ? '<span class="chenfu-deck-neon-mid"><em>10000000</em><i>Million Favorites</i></span>' : ''}
    ${chenfuCard.tone === 'vinyl' ? '<span class="chenfu-deck-disc"></span>' : ''}
    ${chenfuCard.note ? `<p class="chenfu-deck-note">${chenfuEscape(chenfuCard.note)}</p>` : ''}
    ${chenfuCard.foot ? `<p class="chenfu-deck-foot">${chenfuCard.foot}</p>` : ''}
    ${chenfuCard.tone === 'buddy' ? '' : '<span class="chenfu-deck-play"><span class="chenfu-icon">play_arrow</span></span>'}
  </a>`).join('');
  chenfuStartDeck();
}

function chenfuRenderPlaylists(chenfuPlaylists) {
  const chenfuHost = document.querySelector('#chenfu-recommend-list');
  chenfuHost.innerHTML = chenfuPlaylists.length ? chenfuPlaylists.map(chenfuPlaylistCard).join('') : '<div class="chenfu-empty">该分类正在准备中</div>';
}

function chenfuRenderListen(chenfuSongs) {
  if (!chenfuSongs.length) return;
  document.querySelector('#chenfu-listen-title').textContent = `听「${chenfuSongs[0].artist}」的也在听`;
  document.querySelector('#chenfu-hot-songs').innerHTML = chenfuSongs.map((chenfuSong) => `<article class="chenfu-home-song">
    <a class="chenfu-home-song-main" href="player.html?id=${chenfuSong.id}">
      <img class="chenfu-home-song-cover" src="${chenfuEscape(chenfuSong.cover)}" alt="${chenfuEscape(chenfuSong.title)}">
      <span class="chenfu-home-song-info"><strong>${chenfuEscape(chenfuSong.title)}</strong><em>${chenfuEscape(chenfuSong.artist)}</em></span>
    </a>
    <button class="chenfu-home-song-like" data-chenfu-favorite="${chenfuSong.id}" aria-label="收藏"><span class="chenfu-icon">favorite</span><em>${chenfuHomePlays(chenfuSong.plays)}</em></button>
  </article>`).join('');
  chenfuSyncFavoriteIcons();
}

async function chenfuRefreshListen() {
  const chenfuPage = 1 + Math.floor(Math.random() * 5);
  try {
    const chenfuData = await chenfuApi(`/api/songs?size=3&page=${chenfuPage}`);
    if (chenfuData.list?.length) chenfuRenderListen(chenfuData.list);
  } catch (chenfuError) {
    chenfuToast(chenfuError.message);
  }
}

async function chenfuLoadHome() {
  try {
    const chenfuData = await chenfuApi('/api/home');
    chenfuRenderDeck(chenfuData.playlists, chenfuData.songs);
    chenfuRenderPlaylists(chenfuData.playlists.slice(0, 6));
    chenfuRenderListen(chenfuData.songs.slice(0, 3));
    document.querySelector('#chenfu-latest-songs').innerHTML = chenfuData.latest.map((chenfuSong) => `<a class="chenfu-new-card" href="player.html?id=${chenfuSong.id}"><div class="chenfu-cover-wrap"><img class="chenfu-cover" src="${chenfuEscape(chenfuSong.cover)}" alt="${chenfuEscape(chenfuSong.title)}"><span class="chenfu-cover-play"><span class="chenfu-icon">play_arrow</span></span></div><h3 class="chenfu-card-title">${chenfuEscape(chenfuSong.title)}</h3><p class="chenfu-card-subtitle">${chenfuEscape(chenfuSong.artist)}</p></a>`).join('');
    chenfuSyncFavoriteIcons();
  } catch (chenfuError) {
    chenfuToast(chenfuError.message);
    document.querySelector('#chenfu-recommend-list').innerHTML = '<div class="chenfu-empty"><p>暂时无法连接音乐服务</p><button class="chenfu-outline-button" id="chenfu-retry">重新加载</button></div>';
    document.querySelector('#chenfu-retry')?.addEventListener('click', chenfuLoadHome);
  }
}

document.querySelector('#chenfu-refresh-listen').addEventListener('click', chenfuRefreshListen);

document.querySelectorAll('#chenfu-recommend-tabs .chenfu-tab').forEach((chenfuTab) => chenfuTab.addEventListener('click', async () => {
  document.querySelectorAll('#chenfu-recommend-tabs .chenfu-tab').forEach((chenfuItem) => chenfuItem.classList.remove('chenfu-active'));
  chenfuTab.classList.add('chenfu-active');
  document.querySelector('#chenfu-recommend-list').innerHTML = '<div class="chenfu-loading">正在切换推荐</div>';
  try {
    const chenfuCategory = chenfuTab.dataset.category;
    const chenfuData = await chenfuApi(`/api/playlists?size=6${chenfuCategory === '全部' ? '' : `&category=${encodeURIComponent(chenfuCategory)}`}`);
    chenfuRenderPlaylists(chenfuData.list);
  } catch (chenfuError) {
    chenfuToast(chenfuError.message);
  }
}));

window.addEventListener('scroll', () => {
  const chenfuHeader = document.querySelector('.chenfu-header');
  chenfuHeader.style.boxShadow = window.scrollY > 20 ? '0 5px 18px rgba(24,50,37,.06)' : '';
}, { passive: true });

chenfuLoadHome();
