// 姓名：chenfu 学号：24001010609 时间：2026-12-07
import { chenfuApi, chenfuMountChrome, chenfuPlaylistCard, chenfuEscape, chenfuGetUser, chenfuSyncFavoriteIcons, chenfuToast } from './chenfu-api.js';

chenfuMountChrome('home');

function chenfuHomePlays(chenfuValue) {
  const chenfuNumber = Number(chenfuValue) || 0;
  if (chenfuNumber >= 100000000) return `${(chenfuNumber / 100000000).toFixed(0)}亿`;
  if (chenfuNumber >= 10000) return `${(chenfuNumber / 10000).toFixed(0)}w+`;
  return String(chenfuNumber);
}

function chenfuRenderDeck(chenfuPlaylists) {
  const chenfuUser = chenfuGetUser();
  const chenfuFirst = chenfuPlaylists[0];
  const chenfuSecond = chenfuPlaylists[1];
  document.querySelector('#chenfu-home-deck').innerHTML = `
    <article class="chenfu-deck-card chenfu-deck-weather">
      <div class="chenfu-deck-weather-top"><strong>3°</strong><span>大连晴</span></div>
      <span class="chenfu-deck-cloud"></span>
      <div class="chenfu-deck-user"><span>${chenfuEscape(chenfuUser?.nickname || 'chenfu')}</span><em>VIP6</em></div>
    </article>
    ${chenfuFirst ? `<a class="chenfu-deck-card chenfu-deck-foryou" href="detail.html?id=${chenfuFirst.id}">
      <span class="chenfu-deck-kicker">For You</span>
      <p class="chenfu-deck-title">热门好歌立刻追随</p>
      <span class="chenfu-deck-cover" style="background-image:url('${chenfuEscape(chenfuFirst.cover)}')"></span>
      <span class="chenfu-deck-play"><span class="chenfu-icon">play_arrow</span></span>
      <p class="chenfu-deck-foot">${chenfuEscape(chenfuFirst.title)}</p>
    </a>` : ''}
    ${chenfuSecond ? `<a class="chenfu-deck-card chenfu-deck-daily" href="detail.html?id=${chenfuSecond.id}">
      <span class="chenfu-deck-kicker">Daily 30</span>
      <p class="chenfu-deck-title">每日30首</p>
      <span class="chenfu-deck-cover" style="background-image:url('${chenfuEscape(chenfuSecond.cover)}')"></span>
      <span class="chenfu-deck-play"><span class="chenfu-icon">play_arrow</span></span>
      <p class="chenfu-deck-foot">${chenfuEscape(chenfuSecond.subtitle || '根据心情每日更新')}</p>
    </a>` : ''}`;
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
    chenfuRenderDeck(chenfuData.playlists);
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
