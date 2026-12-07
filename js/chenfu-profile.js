// 姓名：chenfu 学号：24001010609 时间：2026-12-07
import { chenfuApi, chenfuMountChrome, chenfuSongRow, chenfuGetToken, chenfuClearAuth, chenfuSyncFavoriteIcons, chenfuToast } from './chenfu-api.js';

chenfuMountChrome('profile');
const CHENFU_THEME_KEY = 'chenfu_dark_mode';

function chenfuApplyTheme(chenfuDark) {
  document.body.classList.toggle('chenfu-dark', chenfuDark);
  document.querySelector('#chenfu-theme-switch').classList.toggle('chenfu-active', chenfuDark);
  localStorage.setItem(CHENFU_THEME_KEY, chenfuDark ? '1' : '0');
}

async function chenfuLoadProfile() {
  if (!chenfuGetToken()) return;
  try {
    const chenfuUser = await chenfuApi('/api/auth/me');
    const [chenfuFavorites, chenfuHistory] = await Promise.all([chenfuApi('/api/favorites'), chenfuApi('/api/history')]);
    document.querySelector('#chenfu-profile-name').innerHTML = `${chenfuUser.nickname}<span class="chenfu-profile-badge">${chenfuUser.role === 'admin' ? '管理员' : 'LV.6'}</span>`;
    document.querySelector('#chenfu-profile-id').textContent = `ID：${chenfuUser.username} · 绿钻体验用户`;
    document.querySelector('#chenfu-profile-avatar').src = chenfuUser.avatar;
    document.querySelector('#chenfu-favorite-count').textContent = chenfuFavorites.total;
    document.querySelector('#chenfu-history-count').textContent = chenfuHistory.total;
    document.querySelector('#chenfu-logout').hidden = false;
    document.querySelector('#chenfu-admin-entry').hidden = chenfuUser.role !== 'admin';
    document.querySelector('#chenfu-profile-songs').innerHTML = chenfuFavorites.list.length ? chenfuFavorites.list.slice(0, 3).map((chenfuSong) => chenfuSongRow(chenfuSong)).join('') : '<div class="chenfu-empty" style="padding:28px"><span class="chenfu-icon">favorite</span><p class="chenfu-empty-text">还没有喜欢的音乐，去发现一页听听吧</p><a class="chenfu-outline-button" href="list.html">去发现</a></div>';
    chenfuSyncFavoriteIcons();
  } catch (chenfuError) {
    if (chenfuError.code !== 401) chenfuToast(chenfuError.message);
  }
}

document.querySelector('#chenfu-logout').addEventListener('click', () => { chenfuClearAuth(); chenfuToast('已退出登录'); setTimeout(() => location.reload(), 400); });
document.querySelector('#chenfu-dark-mode').addEventListener('click', () => { const chenfuDark = !document.body.classList.contains('chenfu-dark'); chenfuApplyTheme(chenfuDark); chenfuToast(chenfuDark ? '夜间模式已开启' : '已恢复日间模式'); });
document.querySelector('#chenfu-vip-button').addEventListener('click', () => chenfuToast('本项目为课程演示，会员功能仅作界面展示'));
chenfuApplyTheme(localStorage.getItem(CHENFU_THEME_KEY) === '1');
chenfuLoadProfile();
