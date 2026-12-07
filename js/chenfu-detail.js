// 姓名：chenfu 学号：24001010609 时间：2026-12-07
import { chenfuApi, chenfuMountChrome, chenfuPlaylistCard, chenfuSongRow, chenfuPlaySong, chenfuEscape, chenfuFormatPlays, chenfuSyncFavoriteIcons, chenfuToast, chenfuGetToken } from './chenfu-api.js';

chenfuMountChrome('');
const chenfuPlaylistId = Number(new URLSearchParams(location.search).get('id')) || 1;
let chenfuDetail = null;

async function chenfuLoadDetail() {
  try {
    chenfuDetail = await chenfuApi(`/api/playlists/${chenfuPlaylistId}`);
    document.title = `${chenfuDetail.title} - QQ音乐`;
    document.querySelector('#chenfu-detail-hero').innerHTML = `<img class="chenfu-detail-backdrop" src="${chenfuEscape(chenfuDetail.cover)}" alt=""><div class="chenfu-detail-shade"></div><div class="chenfu-detail-content"><img class="chenfu-detail-cover" src="${chenfuEscape(chenfuDetail.cover)}" alt="${chenfuEscape(chenfuDetail.title)}"><div class="chenfu-detail-info"><h1 class="chenfu-detail-title">${chenfuEscape(chenfuDetail.title)}</h1><p class="chenfu-detail-subtitle">QQ音乐 · 编辑精选</p><p class="chenfu-detail-count">${chenfuFormatPlays(chenfuDetail.plays)} 次播放 · ${chenfuDetail.songs.length} 首歌曲</p></div></div><div class="chenfu-detail-actions"><button class="chenfu-detail-play" id="chenfu-detail-play"><span class="chenfu-icon">play_arrow</span>播放全部</button><button class="chenfu-detail-tool" id="chenfu-detail-download" aria-label="下载"><span class="chenfu-icon">download</span></button><button class="chenfu-detail-tool" id="chenfu-detail-more" aria-label="更多"><span class="chenfu-icon">more_horiz</span></button></div><p class="chenfu-detail-description">简介：${chenfuEscape(chenfuDetail.description || chenfuDetail.subtitle)}</p>`;
    document.querySelector('#chenfu-song-count').textContent = `共 ${chenfuDetail.songs.length} 首`;
    document.querySelector('#chenfu-detail-songs').innerHTML = chenfuDetail.songs.map((chenfuSong, chenfuIndex) => chenfuSongRow(chenfuSong, chenfuIndex)).join('');
    document.querySelector('#chenfu-related-playlists').innerHTML = chenfuDetail.related.map(chenfuPlaylistCard).join('');
    document.querySelector('#chenfu-detail-play').addEventListener('click', () => chenfuPlaySong(chenfuDetail.songs[0], true, chenfuDetail.songs));
    document.querySelector('#chenfu-detail-download').addEventListener('click', () => chenfuToast('已加入本地下载队列'));
    document.querySelector('#chenfu-detail-more').addEventListener('click', () => chenfuToast(`歌单分类：${chenfuDetail.category}`));
    chenfuSyncFavoriteIcons();
  } catch (chenfuError) {
    document.querySelector('#chenfu-detail-hero').innerHTML = `<div class="chenfu-empty" style="position:relative;z-index:2;color:#fff">${chenfuEscape(chenfuError.message)}<br><a href="list.html" style="text-decoration:underline">返回音乐馆</a></div>`;
  }
}

document.querySelector('#chenfu-share').addEventListener('click', async () => {
  try { await navigator.clipboard.writeText(location.href); chenfuToast('歌单链接已复制'); } catch (chenfuError) { chenfuToast('可复制浏览器地址分享歌单'); }
});
document.querySelector('#chenfu-batch-favorite').addEventListener('click', async () => {
  if (!chenfuGetToken()) { location.href = 'login.html?redirect=detail.html'; return; }
  if (!chenfuDetail?.songs.length) return;
  try { await Promise.all(chenfuDetail.songs.map((chenfuSong) => chenfuApi(`/api/favorites/${chenfuSong.id}`, { method: 'POST' }))); chenfuToast('整张歌单已收藏'); chenfuSyncFavoriteIcons(); } catch (chenfuError) { chenfuToast(chenfuError.message); }
});
chenfuLoadDetail();
