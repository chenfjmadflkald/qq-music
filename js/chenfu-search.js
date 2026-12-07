// 姓名：chenfu 学号：24001010609 时间：2026-12-07
import { chenfuApi, chenfuMountChrome, chenfuPlaylistCard, chenfuSongRow, chenfuEscape, chenfuSyncFavoriteIcons, chenfuToast } from './chenfu-api.js';

chenfuMountChrome('search');
const CHENFU_HISTORY_KEY = 'chenfu_search_history';
const chenfuInput = document.querySelector('#chenfu-search-input');
let chenfuSearchTimer;
let chenfuRequestId = 0;

function chenfuGetHistory() {
  try { return JSON.parse(localStorage.getItem(CHENFU_HISTORY_KEY) || '[]'); } catch (chenfuError) { return []; }
}

function chenfuRenderHistory() {
  const chenfuHistory = chenfuGetHistory();
  const chenfuHost = document.querySelector('#chenfu-search-history');
  chenfuHost.innerHTML = chenfuHistory.length ? chenfuHistory.map((chenfuWord) => `<button class="chenfu-history-tag" data-history="${chenfuEscape(chenfuWord)}"><span class="chenfu-icon">history</span>${chenfuEscape(chenfuWord)}</button>`).join('') : '<p style="color:#a0aaa4;font-size:12px">暂无搜索历史，去找一首喜欢的歌吧</p>';
  chenfuHost.querySelectorAll('[data-history]').forEach((chenfuButton) => chenfuButton.addEventListener('click', () => { chenfuInput.value = chenfuButton.dataset.history; chenfuPerformSearch(); }));
}

function chenfuSaveHistory(chenfuKeyword) {
  const chenfuHistory = [chenfuKeyword, ...chenfuGetHistory().filter((chenfuWord) => chenfuWord !== chenfuKeyword)].slice(0, 8);
  localStorage.setItem(CHENFU_HISTORY_KEY, JSON.stringify(chenfuHistory));
  chenfuRenderHistory();
}

async function chenfuPerformSearch() {
  const chenfuKeyword = chenfuInput.value.trim();
  if (!chenfuKeyword) {
    document.querySelector('#chenfu-search-home').hidden = false;
    document.querySelector('#chenfu-search-results').hidden = true;
    return;
  }
  const chenfuCurrentRequest = ++chenfuRequestId;
  document.querySelector('#chenfu-search-home').hidden = true;
  document.querySelector('#chenfu-search-results').hidden = false;
  document.querySelector('#chenfu-search-summary').textContent = `正在搜索“${chenfuKeyword}”…`;
  document.querySelector('#chenfu-result-songs').innerHTML = '<div class="chenfu-loading">搜索中</div>';
  document.querySelector('#chenfu-result-playlists').innerHTML = '';
  try {
    const chenfuData = await chenfuApi(`/api/search?keyword=${encodeURIComponent(chenfuKeyword)}`);
    if (chenfuCurrentRequest !== chenfuRequestId) return;
    chenfuSaveHistory(chenfuKeyword);
    document.querySelector('#chenfu-search-summary').textContent = `“${chenfuKeyword}”的搜索结果 · 共 ${chenfuData.total} 项`;
    document.querySelector('#chenfu-result-songs').innerHTML = chenfuData.songs.length ? chenfuData.songs.map((chenfuSong) => chenfuSongRow(chenfuSong)).join('') : '<div class="chenfu-empty"><span class="chenfu-icon">music_off</span><p class="chenfu-empty-text">没有找到匹配歌曲</p></div>';
    document.querySelector('#chenfu-result-playlist-section').hidden = !chenfuData.playlists.length;
    document.querySelector('#chenfu-result-playlists').innerHTML = chenfuData.playlists.map(chenfuPlaylistCard).join('');
    chenfuSyncFavoriteIcons();
  } catch (chenfuError) {
    document.querySelector('#chenfu-search-summary').textContent = chenfuError.message;
  }
}

chenfuInput.addEventListener('input', () => { clearTimeout(chenfuSearchTimer); chenfuSearchTimer = setTimeout(chenfuPerformSearch, 450); });
chenfuInput.addEventListener('keydown', (chenfuEvent) => { if (chenfuEvent.key === 'Enter') { clearTimeout(chenfuSearchTimer); chenfuPerformSearch(); } });
document.querySelectorAll('.chenfu-hot-tag').forEach((chenfuTag) => chenfuTag.addEventListener('click', () => { chenfuInput.value = chenfuTag.textContent; chenfuPerformSearch(); }));
document.querySelector('#chenfu-clear-history').addEventListener('click', () => { localStorage.removeItem(CHENFU_HISTORY_KEY); chenfuRenderHistory(); chenfuToast('搜索历史已清空'); });
document.querySelector('#chenfu-search-clear').addEventListener('click', () => { if (chenfuInput.value) { chenfuInput.value = ''; chenfuPerformSearch(); } else history.back(); });
chenfuRenderHistory();
const chenfuInitialKeyword = new URLSearchParams(location.search).get('keyword');
if (chenfuInitialKeyword) { chenfuInput.value = chenfuInitialKeyword; chenfuPerformSearch(); }
