// 姓名：chenfu 学号：24001010609 时间：2026-12-07
import { chenfuApi, chenfuMountChrome, chenfuPlaylistCard, chenfuSongRow, chenfuEscape, chenfuSyncFavoriteIcons, chenfuToast } from './chenfu-api.js';

chenfuMountChrome('home');
let chenfuBannerIndex = 0;
let chenfuBannerTimer;
let chenfuBannerCount = 0;

function chenfuShowBanner(chenfuIndex) {
  const chenfuTrack = document.querySelector('#chenfu-banner-track');
  chenfuBannerIndex = (chenfuIndex + chenfuBannerCount) % chenfuBannerCount;
  chenfuTrack.style.transform = `translateX(-${chenfuBannerIndex * 100}%)`;
  document.querySelectorAll('.chenfu-banner-dot').forEach((chenfuDot, chenfuDotIndex) => chenfuDot.classList.toggle('chenfu-active', chenfuDotIndex === chenfuBannerIndex));
}

function chenfuStartBanner() {
  clearInterval(chenfuBannerTimer);
  if (chenfuBannerCount > 1) chenfuBannerTimer = setInterval(() => chenfuShowBanner(chenfuBannerIndex + 1), 4200);
}

function chenfuRenderBanners(chenfuPlaylists) {
  const chenfuSlides = chenfuPlaylists.slice(0, 3);
  chenfuBannerCount = chenfuSlides.length;
  document.querySelector('#chenfu-banner-track').innerHTML = chenfuSlides.map((chenfuItem, chenfuIndex) => `<a class="chenfu-banner" href="detail.html?id=${chenfuItem.id}"><span class="chenfu-banner-tag">${chenfuIndex === 0 ? '每日推荐' : '编辑精选'}<span class="chenfu-icon" style="font-size:12px">arrow_forward_ios</span></span><h2 class="chenfu-banner-title">${chenfuEscape(chenfuItem.title)}</h2><p class="chenfu-banner-subtitle">${chenfuEscape(chenfuItem.subtitle)}</p><img class="chenfu-banner-cover" src="${chenfuEscape(chenfuItem.cover)}" alt="推荐歌单封面"></a>`).join('');
  document.querySelector('#chenfu-banner-dots').innerHTML = chenfuSlides.map((chenfuItem, chenfuIndex) => `<button class="chenfu-banner-dot ${chenfuIndex === 0 ? 'chenfu-active' : ''}" data-banner="${chenfuIndex}" aria-label="第${chenfuIndex + 1}张推荐"></button>`).join('');
  document.querySelectorAll('[data-banner]').forEach((chenfuButton) => chenfuButton.addEventListener('click', () => { chenfuShowBanner(Number(chenfuButton.dataset.banner)); chenfuStartBanner(); }));
  const chenfuWrap = document.querySelector('.chenfu-banner-wrap');
  chenfuWrap.addEventListener('mouseenter', () => clearInterval(chenfuBannerTimer));
  chenfuWrap.addEventListener('mouseleave', chenfuStartBanner);
  let chenfuTouchStart = 0;
  chenfuWrap.addEventListener('touchstart', (chenfuEvent) => { chenfuTouchStart = chenfuEvent.touches[0].clientX; }, { passive: true });
  chenfuWrap.addEventListener('touchend', (chenfuEvent) => {
    const chenfuDistance = chenfuEvent.changedTouches[0].clientX - chenfuTouchStart;
    if (Math.abs(chenfuDistance) > 45) chenfuShowBanner(chenfuBannerIndex + (chenfuDistance < 0 ? 1 : -1));
    chenfuStartBanner();
  }, { passive: true });
  chenfuStartBanner();
}

function chenfuRenderPlaylists(chenfuPlaylists) {
  const chenfuHost = document.querySelector('#chenfu-recommend-list');
  chenfuHost.innerHTML = chenfuPlaylists.length ? chenfuPlaylists.map(chenfuPlaylistCard).join('') : '<div class="chenfu-empty">该分类正在准备中</div>';
}

async function chenfuLoadHome() {
  try {
    const chenfuData = await chenfuApi('/api/home');
    chenfuRenderBanners(chenfuData.playlists);
    chenfuRenderPlaylists(chenfuData.playlists.slice(0, 6));
    document.querySelector('#chenfu-hot-songs').innerHTML = chenfuData.songs.slice(0, 5).map((chenfuSong, chenfuIndex) => chenfuSongRow(chenfuSong, chenfuIndex)).join('');
    document.querySelector('#chenfu-latest-songs').innerHTML = chenfuData.latest.map((chenfuSong) => `<a class="chenfu-new-card" href="player.html?id=${chenfuSong.id}"><div class="chenfu-cover-wrap"><img class="chenfu-cover" src="${chenfuEscape(chenfuSong.cover)}" alt="${chenfuEscape(chenfuSong.title)}"><span class="chenfu-cover-play">${'<span class="chenfu-icon">play_arrow</span>'}</span></div><h3 class="chenfu-card-title">${chenfuEscape(chenfuSong.title)}</h3><p class="chenfu-card-subtitle">${chenfuEscape(chenfuSong.artist)}</p></a>`).join('');
    chenfuSyncFavoriteIcons();
  } catch (chenfuError) {
    chenfuToast(chenfuError.message);
    document.querySelector('#chenfu-recommend-list').innerHTML = '<div class="chenfu-empty"><p>暂时无法连接音乐服务</p><button class="chenfu-outline-button" id="chenfu-retry">重新加载</button></div>';
    document.querySelector('#chenfu-retry')?.addEventListener('click', chenfuLoadHome);
  }
}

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
