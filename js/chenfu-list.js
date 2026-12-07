// 姓名：chenfu 学号：24001010609 时间：2026-12-07
import { chenfuApi, chenfuMountChrome, chenfuPlaylistCard, chenfuSongRow, chenfuSyncFavoriteIcons, chenfuToast } from './chenfu-api.js';

chenfuMountChrome('list');
const chenfuParams = new URLSearchParams(location.search);
const chenfuState = { view: chenfuParams.get('view') === 'playlists' ? 'playlists' : 'songs', page: 1, size: 8, genre: '全部', category: chenfuParams.get('category') || '全部', sort: chenfuParams.get('sort') === 'latest' ? 'latest' : 'popular' };

function chenfuPagination(chenfuHost, chenfuData, chenfuLoader) {
  const chenfuPages = Math.max(1, Math.ceil(chenfuData.total / chenfuData.size));
  chenfuHost.innerHTML = `<button class="chenfu-page-button" data-page="${chenfuData.page - 1}" ${chenfuData.page <= 1 ? 'disabled' : ''}><span class="chenfu-icon">chevron_left</span></button><span class="chenfu-page-label">${chenfuData.page} / ${chenfuPages} 页 · 共 ${chenfuData.total} 项</span><button class="chenfu-page-button" data-page="${chenfuData.page + 1}" ${chenfuData.page >= chenfuPages ? 'disabled' : ''}><span class="chenfu-icon">chevron_right</span></button>`;
  chenfuHost.querySelectorAll('[data-page]').forEach((chenfuButton) => chenfuButton.addEventListener('click', () => { chenfuState.page = Number(chenfuButton.dataset.page); chenfuLoader(); window.scrollTo({ top: 250, behavior: 'smooth' }); }));
}

async function chenfuLoadSongs() {
  const chenfuHost = document.querySelector('#chenfu-song-list');
  chenfuHost.innerHTML = '<div class="chenfu-loading">加载歌曲</div>';
  try {
    const chenfuData = await chenfuApi(`/api/songs?page=${chenfuState.page}&size=${chenfuState.size}&genre=${encodeURIComponent(chenfuState.genre)}&sort=${chenfuState.sort}`);
    chenfuHost.innerHTML = chenfuData.list.length ? chenfuData.list.map((chenfuSong, chenfuIndex) => chenfuSongRow(chenfuSong, (chenfuData.page - 1) * chenfuData.size + chenfuIndex)).join('') : '<div class="chenfu-empty"><span class="chenfu-icon">music_off</span><p class="chenfu-empty-title">没有找到相关歌曲</p></div>';
    chenfuPagination(document.querySelector('#chenfu-song-pagination'), chenfuData, chenfuLoadSongs);
    document.querySelector('#chenfu-song-list-title').textContent = chenfuState.genre === '全部' ? (chenfuState.sort === 'latest' ? '最新歌曲' : '热门歌曲') : `${chenfuState.genre}歌曲`;
    document.querySelector('#chenfu-sort-button').innerHTML = `${chenfuState.sort === 'popular' ? '按最新' : '按热度'}<span class="chenfu-icon">swap_vert</span>`;
    if (chenfuState.page === 1 && chenfuState.genre === '全部') document.querySelector('#chenfu-rank-songs').textContent = chenfuData.list.slice(0, 3).map((chenfuSong, chenfuIndex) => `${chenfuIndex + 1}. ${chenfuSong.title}`).join('  ');
    chenfuSyncFavoriteIcons();
  } catch (chenfuError) {
    chenfuHost.innerHTML = `<div class="chenfu-empty">${chenfuError.message}</div>`;
  }
}

async function chenfuLoadPlaylists() {
  const chenfuHost = document.querySelector('#chenfu-playlist-list');
  chenfuHost.innerHTML = '<div class="chenfu-loading">加载歌单</div>';
  try {
    const chenfuData = await chenfuApi(`/api/playlists?page=${chenfuState.page}&size=12&category=${encodeURIComponent(chenfuState.category)}`);
    chenfuHost.innerHTML = chenfuData.list.length ? chenfuData.list.map(chenfuPlaylistCard).join('') : '<div class="chenfu-empty">暂无该分类歌单</div>';
    chenfuPagination(document.querySelector('#chenfu-playlist-pagination'), chenfuData, chenfuLoadPlaylists);
  } catch (chenfuError) {
    chenfuHost.innerHTML = `<div class="chenfu-empty">${chenfuError.message}</div>`;
  }
}

function chenfuSwitchView(chenfuView) {
  chenfuState.view = chenfuView;
  chenfuState.page = 1;
  document.querySelectorAll('#chenfu-list-tabs .chenfu-tab').forEach((chenfuTab) => chenfuTab.classList.toggle('chenfu-active', chenfuTab.dataset.view === chenfuView));
  document.querySelector('#chenfu-songs-view').hidden = chenfuView !== 'songs';
  document.querySelector('#chenfu-playlists-view').hidden = chenfuView !== 'playlists';
  if (chenfuView === 'songs') chenfuLoadSongs(); else chenfuLoadPlaylists();
}

document.querySelectorAll('#chenfu-list-tabs .chenfu-tab').forEach((chenfuTab) => chenfuTab.addEventListener('click', () => chenfuSwitchView(chenfuTab.dataset.view)));
document.querySelectorAll('[data-genre]').forEach((chenfuChip) => chenfuChip.addEventListener('click', () => {
  document.querySelectorAll('[data-genre]').forEach((chenfuItem) => chenfuItem.classList.remove('chenfu-active'));
  chenfuChip.classList.add('chenfu-active');
  chenfuState.genre = chenfuChip.dataset.genre;
  chenfuState.page = 1;
  chenfuLoadSongs();
}));
document.querySelectorAll('[data-category]').forEach((chenfuChip) => {
  chenfuChip.classList.toggle('chenfu-active', chenfuChip.dataset.category === chenfuState.category);
  chenfuChip.addEventListener('click', () => {
    document.querySelectorAll('[data-category]').forEach((chenfuItem) => chenfuItem.classList.remove('chenfu-active'));
    chenfuChip.classList.add('chenfu-active');
    chenfuState.category = chenfuChip.dataset.category;
    chenfuState.page = 1;
    chenfuLoadPlaylists();
  });
});
document.querySelector('#chenfu-sort-button').addEventListener('click', () => { chenfuState.sort = chenfuState.sort === 'popular' ? 'latest' : 'popular'; chenfuState.page = 1; chenfuLoadSongs(); });
document.querySelector('#chenfu-rank-card').addEventListener('click', () => { chenfuState.sort = 'popular'; chenfuState.genre = '全部'; chenfuState.page = 1; chenfuLoadSongs(); chenfuToast('已为你更新巅峰热歌榜'); });
window.addEventListener('scroll', () => { document.querySelector('.chenfu-header').style.boxShadow = window.scrollY > 25 ? '0 4px 15px rgba(24,50,37,.06)' : ''; }, { passive: true });
chenfuSwitchView(chenfuState.view);
