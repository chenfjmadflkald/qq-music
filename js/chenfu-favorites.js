// 姓名：chenfu 学号：24001010609 时间：2026-12-07
import { chenfuApi, chenfuMountChrome, chenfuSongRow, chenfuGetToken, chenfuPlaySong, chenfuSyncFavoriteIcons, chenfuToast } from './chenfu-api.js';

chenfuMountChrome('');
let chenfuView = new URLSearchParams(location.search).get('view') === 'history' ? 'history' : 'favorites';
let chenfuCurrentList = [];
if (!chenfuGetToken()) location.replace(`login.html?redirect=${encodeURIComponent('favorites.html')}`);

async function chenfuLoadLibrary() {
  document.querySelectorAll('#chenfu-library-tabs .chenfu-tab').forEach((chenfuTab) => chenfuTab.classList.toggle('chenfu-active', chenfuTab.dataset.view === chenfuView));
  document.querySelector('#chenfu-library-title').textContent = chenfuView === 'favorites' ? '我喜欢的音乐' : '最近播放';
  const chenfuHost = document.querySelector('#chenfu-library-list');
  chenfuHost.innerHTML = '<div class="chenfu-loading">加载我的音乐</div>';
  try {
    const chenfuData = await chenfuApi(`/api/${chenfuView}`);
    chenfuCurrentList = chenfuData.list;
    document.querySelector('#chenfu-library-count').textContent = `${chenfuData.total} 首`;
    chenfuHost.innerHTML = chenfuCurrentList.length ? chenfuCurrentList.map((chenfuSong) => chenfuSongRow(chenfuSong)).join('') : `<div class="chenfu-empty"><span class="chenfu-icon">${chenfuView === 'favorites' ? 'favorite' : 'history'}</span><p class="chenfu-empty-title">${chenfuView === 'favorites' ? '还没有收藏歌曲' : '还没有播放记录'}</p><p class="chenfu-empty-text">去音乐馆发现好音乐吧</p><a class="chenfu-primary-button" href="list.html">去发现</a></div>`;
    chenfuSyncFavoriteIcons();
  } catch (chenfuError) {
    chenfuHost.innerHTML = `<div class="chenfu-empty">${chenfuError.message}</div>`;
  }
}

document.querySelectorAll('#chenfu-library-tabs .chenfu-tab').forEach((chenfuTab) => chenfuTab.addEventListener('click', () => { chenfuView = chenfuTab.dataset.view; chenfuLoadLibrary(); }));
document.querySelector('#chenfu-play-all').addEventListener('click', () => { if (chenfuCurrentList.length) chenfuPlaySong(chenfuCurrentList[0], true, chenfuCurrentList); else chenfuToast('暂时没有可播放的歌曲'); });
if (chenfuGetToken()) chenfuLoadLibrary();
