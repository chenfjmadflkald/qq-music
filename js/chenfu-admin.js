// 姓名：chenfu 学号：24001010609 时间：2026-12-07
import { chenfuApi, chenfuEscape, chenfuFormatPlays, chenfuGetToken, chenfuClearAuth, chenfuIcon, chenfuToast } from './chenfu-api.js';

const chenfuState = { view: 'dashboard', page: 1, size: 6, keyword: '', editing: null };
const chenfuLabels = { dashboard: '数据仪表盘', songs: '歌曲管理', playlists: '歌单管理', users: '用户管理' };
const chenfuEntityLabels = { songs: '歌曲', playlists: '歌单', users: '用户' };
const chenfuFields = {
  songs: [
    ['title', '歌曲名称', 'text', true], ['artist', '歌手', 'text', true], ['album', '专辑', 'text'], ['genre', '流派', 'text'],
    ['cover', '本地封面路径', 'text'], ['audio_url', '本地音频路径', 'text'], ['duration', '时长（秒）', 'number'], ['plays', '播放量', 'number'],
    ['release_date', '发行日期', 'date'], ['status', '状态', 'status'], ['description', '歌曲简介', 'textarea', false, true], ['lyrics', '歌词（每行一句）', 'textarea', false, true]
  ],
  playlists: [
    ['title', '歌单名称', 'text', true], ['category', '分类', 'text'], ['subtitle', '副标题', 'text', false, true], ['cover', '本地封面路径', 'text', false, true], ['description', '歌单简介', 'textarea', false, true], ['plays', '播放量', 'number']
  ],
  users: [
    ['username', '登录账号', 'text', true], ['nickname', '用户昵称', 'text', true], ['password', '登录密码（编辑时留空则不修改）', 'password'], ['avatar', '本地头像路径', 'text'], ['role', '角色', 'role'], ['status', '状态', 'status']
  ]
};

function chenfuRedirectLogin() {
  chenfuClearAuth();
  location.replace('login.html?redirect=admin.html');
}

async function chenfuCheckAdmin() {
  if (!chenfuGetToken()) { chenfuRedirectLogin(); return false; }
  try {
    const chenfuUser = await chenfuApi('/api/auth/me');
    if (chenfuUser.role !== 'admin') {
      document.querySelector('#chenfu-admin-main').innerHTML = '<div class="chenfu-empty"><span class="chenfu-icon">lock</span><p class="chenfu-empty-title">当前账号没有管理员权限</p><a class="chenfu-primary-button" href="profile.html">返回个人中心</a></div>';
      return false;
    }
    document.querySelector('#chenfu-admin-name').textContent = chenfuUser.nickname;
    return true;
  } catch (chenfuError) {
    if (chenfuError.code === 401) chenfuRedirectLogin();
    return false;
  }
}

function chenfuResizeCanvas(chenfuCanvas) {
  const chenfuRatio = window.devicePixelRatio || 1;
  const chenfuWidth = chenfuCanvas.clientWidth;
  const chenfuHeight = chenfuCanvas.clientHeight;
  chenfuCanvas.width = chenfuWidth * chenfuRatio;
  chenfuCanvas.height = chenfuHeight * chenfuRatio;
  const chenfuContext = chenfuCanvas.getContext('2d');
  chenfuContext.setTransform(chenfuRatio, 0, 0, chenfuRatio, 0, 0);
  return { chenfuContext, chenfuWidth, chenfuHeight };
}

function chenfuDrawDailyChart(chenfuRows) {
  const chenfuCanvas = document.querySelector('#chenfu-daily-chart');
  if (!chenfuCanvas) return;
  const { chenfuContext, chenfuWidth, chenfuHeight } = chenfuResizeCanvas(chenfuCanvas);
  const chenfuDays = Array.from({ length: 7 }, (chenfuValue, chenfuIndex) => {
    const chenfuDate = new Date(); chenfuDate.setDate(chenfuDate.getDate() - (6 - chenfuIndex));
    const chenfuKey = `${chenfuDate.getFullYear()}-${String(chenfuDate.getMonth() + 1).padStart(2, '0')}-${String(chenfuDate.getDate()).padStart(2, '0')}`;
    const chenfuRow = chenfuRows.find((chenfuItem) => String(chenfuItem.date).slice(0, 10) === chenfuKey);
    return { label: `${chenfuDate.getMonth() + 1}/${chenfuDate.getDate()}`, value: Number(chenfuRow?.value || 0) };
  });
  const chenfuMax = Math.max(4, ...chenfuDays.map((chenfuDay) => chenfuDay.value));
  const chenfuChartHeight = chenfuHeight - 52;
  chenfuContext.strokeStyle = '#edf2ef'; chenfuContext.lineWidth = 1;
  for (let chenfuIndex = 0; chenfuIndex < 4; chenfuIndex += 1) { const chenfuY = 20 + (chenfuChartHeight / 3) * chenfuIndex; chenfuContext.beginPath(); chenfuContext.moveTo(25, chenfuY); chenfuContext.lineTo(chenfuWidth - 15, chenfuY); chenfuContext.stroke(); }
  const chenfuStep = (chenfuWidth - 50) / 7;
  const chenfuPoints = chenfuDays.map((chenfuDay, chenfuIndex) => ({ x: 30 + chenfuStep * chenfuIndex + chenfuStep / 2, y: 20 + chenfuChartHeight - (chenfuDay.value / chenfuMax) * (chenfuChartHeight - 20), ...chenfuDay }));
  const chenfuGradient = chenfuContext.createLinearGradient(0, 20, 0, chenfuChartHeight + 20); chenfuGradient.addColorStop(0, 'rgba(32,200,120,.28)'); chenfuGradient.addColorStop(1, 'rgba(32,200,120,0)');
  chenfuContext.beginPath(); chenfuContext.moveTo(chenfuPoints[0].x, chenfuChartHeight + 20); chenfuPoints.forEach((chenfuPoint) => chenfuContext.lineTo(chenfuPoint.x, chenfuPoint.y)); chenfuContext.lineTo(chenfuPoints.at(-1).x, chenfuChartHeight + 20); chenfuContext.closePath(); chenfuContext.fillStyle = chenfuGradient; chenfuContext.fill();
  chenfuContext.beginPath(); chenfuPoints.forEach((chenfuPoint, chenfuIndex) => chenfuIndex ? chenfuContext.lineTo(chenfuPoint.x, chenfuPoint.y) : chenfuContext.moveTo(chenfuPoint.x, chenfuPoint.y)); chenfuContext.strokeStyle = '#20c878'; chenfuContext.lineWidth = 3; chenfuContext.lineJoin = 'round'; chenfuContext.stroke();
  chenfuContext.font = '11px Microsoft YaHei'; chenfuContext.textAlign = 'center';
  chenfuPoints.forEach((chenfuPoint) => { chenfuContext.beginPath(); chenfuContext.arc(chenfuPoint.x, chenfuPoint.y, 4, 0, Math.PI * 2); chenfuContext.fillStyle = '#fff'; chenfuContext.fill(); chenfuContext.strokeStyle = '#20c878'; chenfuContext.lineWidth = 2; chenfuContext.stroke(); chenfuContext.fillStyle = '#87958d'; chenfuContext.fillText(chenfuPoint.label, chenfuPoint.x, chenfuHeight - 9); chenfuContext.fillStyle = '#4e6156'; chenfuContext.fillText(String(chenfuPoint.value), chenfuPoint.x, chenfuPoint.y - 11); });
}

function chenfuDrawGenreChart(chenfuRows) {
  const chenfuCanvas = document.querySelector('#chenfu-genre-chart');
  if (!chenfuCanvas) return;
  const { chenfuContext, chenfuWidth, chenfuHeight } = chenfuResizeCanvas(chenfuCanvas);
  const chenfuTotal = chenfuRows.reduce((chenfuSum, chenfuRow) => chenfuSum + Number(chenfuRow.value), 0) || 1;
  const chenfuColors = ['#20c878', '#5c8ee6', '#f6b756', '#ef7e75', '#9b7bd1', '#56b8bd', '#91a098'];
  let chenfuAngle = -Math.PI / 2;
  const chenfuCenterX = chenfuWidth / 2, chenfuCenterY = chenfuHeight / 2 - 4, chenfuRadius = Math.min(chenfuWidth, chenfuHeight) * .31;
  chenfuRows.forEach((chenfuRow, chenfuIndex) => {
    const chenfuNext = chenfuAngle + (Number(chenfuRow.value) / chenfuTotal) * Math.PI * 2;
    chenfuContext.beginPath(); chenfuContext.arc(chenfuCenterX, chenfuCenterY, chenfuRadius, chenfuAngle, chenfuNext); chenfuContext.arc(chenfuCenterX, chenfuCenterY, chenfuRadius * .62, chenfuNext, chenfuAngle, true); chenfuContext.closePath(); chenfuContext.fillStyle = chenfuColors[chenfuIndex % chenfuColors.length]; chenfuContext.fill(); chenfuAngle = chenfuNext;
  });
  chenfuContext.textAlign = 'center'; chenfuContext.fillStyle = '#26372e'; chenfuContext.font = '700 25px Microsoft YaHei'; chenfuContext.fillText(String(chenfuTotal), chenfuCenterX, chenfuCenterY + 3); chenfuContext.fillStyle = '#92a098'; chenfuContext.font = '10px Microsoft YaHei'; chenfuContext.fillText('歌曲总数', chenfuCenterX, chenfuCenterY + 21);
  const chenfuLegendWidth = chenfuWidth / 3;
  chenfuRows.slice(0, 6).forEach((chenfuRow, chenfuIndex) => { const chenfuX = (chenfuIndex % 3) * chenfuLegendWidth + chenfuLegendWidth / 2; const chenfuY = chenfuHeight - 29 + Math.floor(chenfuIndex / 3) * 17; chenfuContext.fillStyle = chenfuColors[chenfuIndex]; chenfuContext.fillRect(chenfuX - 29, chenfuY - 6, 7, 7); chenfuContext.fillStyle = '#75867c'; chenfuContext.font = '10px Microsoft YaHei'; chenfuContext.textAlign = 'left'; chenfuContext.fillText(`${chenfuRow.name} ${chenfuRow.value}`, chenfuX - 17, chenfuY + 1); });
}

async function chenfuLoadDashboard() {
  const chenfuHost = document.querySelector('#chenfu-admin-main');
  chenfuHost.innerHTML = '<div class="chenfu-loading">加载仪表盘数据</div>';
  try {
    const chenfuData = await chenfuApi('/api/admin/stats');
    const chenfuCards = [['歌曲总数', chenfuData.counts.songs, 'library_music', '覆盖前台列表与播放器'], ['歌单总数', chenfuData.counts.playlists, 'queue_music', '包含完整详情歌曲关联'], ['注册用户', chenfuData.counts.users, 'group', '账号密码均加密存储'], ['累计播放', chenfuFormatPlays(chenfuData.counts.plays), 'play_circle', `${chenfuData.counts.favorites} 次用户收藏`]];
    chenfuHost.innerHTML = `<div class="chenfu-admin-page-head"><div><h1 class="chenfu-admin-page-title">早上好，chenfu</h1><p class="chenfu-admin-page-subtitle">欢迎回来，这里是 QQ 音乐项目的实时数据概览。</p></div><button class="chenfu-outline-button" id="chenfu-refresh-dashboard">${chenfuIcon('refresh')}刷新数据</button></div><section class="chenfu-stat-grid">${chenfuCards.map(([chenfuLabel, chenfuValue, chenfuIconName, chenfuTrend]) => `<article class="chenfu-stat-card"><span class="chenfu-icon chenfu-stat-icon">${chenfuIconName}</span><p class="chenfu-stat-label">${chenfuLabel}</p><p class="chenfu-stat-value">${chenfuValue}</p><p class="chenfu-stat-trend">${chenfuTrend}</p></article>`).join('')}</section><div class="chenfu-dashboard-grid"><section class="chenfu-panel"><div class="chenfu-panel-head"><h2 class="chenfu-panel-title">近 7 天用户增长</h2><span class="chenfu-panel-note">数据来源 /api/admin/stats</span></div><canvas class="chenfu-chart" id="chenfu-daily-chart"></canvas></section><section class="chenfu-panel"><div class="chenfu-panel-head"><h2 class="chenfu-panel-title">歌曲流派分布</h2><span class="chenfu-panel-note">实时统计</span></div><canvas class="chenfu-chart" id="chenfu-genre-chart"></canvas></section></div><div class="chenfu-dashboard-grid"><section class="chenfu-panel"><div class="chenfu-panel-head"><h2 class="chenfu-panel-title">热门歌曲 TOP 5</h2><button class="chenfu-section-more" data-go="songs">管理歌曲${chenfuIcon('chevron_right')}</button></div>${chenfuData.popular.map((chenfuSong, chenfuIndex) => `<div class="chenfu-popular-item"><span class="chenfu-popular-rank">${String(chenfuIndex + 1).padStart(2, '0')}</span><div class="chenfu-popular-info"><p class="chenfu-popular-title">${chenfuEscape(chenfuSong.title)}</p><p class="chenfu-popular-artist">${chenfuEscape(chenfuSong.artist)}</p></div><span class="chenfu-popular-plays">${chenfuFormatPlays(chenfuSong.plays)} 次播放</span></div>`).join('')}</section><section class="chenfu-panel"><div class="chenfu-panel-head"><h2 class="chenfu-panel-title">项目运行状态</h2></div><div class="chenfu-popular-item"><span class="chenfu-icon" style="color:#20c878">check_circle</span><div class="chenfu-popular-info"><p class="chenfu-popular-title">MySQL 数据库</p><p class="chenfu-popular-artist">chenfu_qqmusic 连接正常</p></div><span class="chenfu-status">运行中</span></div><div class="chenfu-popular-item"><span class="chenfu-icon" style="color:#20c878">check_circle</span><div class="chenfu-popular-info"><p class="chenfu-popular-title">JWT 接口鉴权</p><p class="chenfu-popular-artist">管理员权限校验已开启</p></div><span class="chenfu-status">已保护</span></div></section></div>`;
    chenfuDrawDailyChart(chenfuData.daily); chenfuDrawGenreChart(chenfuData.genres);
    document.querySelector('#chenfu-refresh-dashboard').addEventListener('click', chenfuLoadDashboard);
    document.querySelector('[data-go="songs"]').addEventListener('click', () => chenfuSwitchView('songs'));
  } catch (chenfuError) { chenfuHandleError(chenfuError); }
}

function chenfuTableRow(chenfuEntity, chenfuItem) {
  const chenfuTitle = chenfuEntity === 'users' ? chenfuItem.nickname : chenfuItem.title;
  const chenfuSubtitle = chenfuEntity === 'users' ? chenfuItem.username : chenfuEntity === 'songs' ? chenfuItem.artist : chenfuItem.subtitle;
  const chenfuCover = chenfuEntity === 'users' ? chenfuItem.avatar : chenfuItem.cover;
  const chenfuSecond = chenfuEntity === 'songs' ? chenfuItem.genre : chenfuEntity === 'playlists' ? chenfuItem.category : chenfuItem.role === 'admin' ? '管理员' : '普通用户';
  const chenfuThird = chenfuEntity === 'users' ? chenfuItem.created_at : `${chenfuFormatPlays(chenfuItem.plays)} 次播放`;
  const chenfuStatus = chenfuEntity === 'playlists' ? '<span class="chenfu-status">已发布</span>' : `<span class="chenfu-status ${Number(chenfuItem.status) === 1 ? '' : 'chenfu-off'}">${Number(chenfuItem.status) === 1 ? '正常' : '停用'}</span>`;
  return `<tr><td><img class="chenfu-table-cover" src="${chenfuEscape(chenfuCover)}" alt=""><span class="chenfu-table-title">${chenfuEscape(chenfuTitle)}</span><div class="chenfu-table-sub" style="margin-left:52px">${chenfuEscape(chenfuSubtitle || '')}</div></td><td>${chenfuEscape(chenfuSecond)}</td><td>${chenfuEscape(chenfuThird)}</td><td>${chenfuStatus}</td><td><div class="chenfu-table-actions"><button class="chenfu-table-action" data-edit="${chenfuItem.id}" title="编辑">${chenfuIcon('edit')}</button><button class="chenfu-table-action chenfu-danger" data-delete="${chenfuItem.id}" title="删除">${chenfuIcon('delete')}</button></div></td></tr>`;
}

async function chenfuLoadEntity() {
  const chenfuEntity = chenfuState.view;
  const chenfuHost = document.querySelector('#chenfu-admin-main');
  chenfuHost.innerHTML = `<div class="chenfu-admin-page-head"><div><h1 class="chenfu-admin-page-title">${chenfuLabels[chenfuEntity]}</h1><p class="chenfu-admin-page-subtitle">管理前台展示的${chenfuEntityLabels[chenfuEntity]}数据，支持搜索、分页与完整增删改查。</p></div></div><div class="chenfu-admin-toolbar"><div class="chenfu-admin-search">${chenfuIcon('search')}<input id="chenfu-admin-keyword" value="${chenfuEscape(chenfuState.keyword)}" placeholder="搜索${chenfuEntityLabels[chenfuEntity]}名称…"></div><button class="chenfu-outline-button" id="chenfu-admin-search-button" style="min-height:38px;border-radius:9px;font-size:12px">搜索</button><button class="chenfu-primary-button chenfu-admin-add" id="chenfu-admin-add">${chenfuIcon('add')}新增${chenfuEntityLabels[chenfuEntity]}</button></div><div class="chenfu-table-wrap"><div class="chenfu-loading">加载数据</div></div>`;
  document.querySelector('#chenfu-admin-add').addEventListener('click', () => chenfuOpenModal());
  document.querySelector('#chenfu-admin-search-button').addEventListener('click', () => { chenfuState.keyword = document.querySelector('#chenfu-admin-keyword').value.trim(); chenfuState.page = 1; chenfuLoadEntity(); });
  document.querySelector('#chenfu-admin-keyword').addEventListener('keydown', (chenfuEvent) => { if (chenfuEvent.key === 'Enter') document.querySelector('#chenfu-admin-search-button').click(); });
  try {
    const chenfuData = await chenfuApi(`/api/admin/${chenfuEntity}?page=${chenfuState.page}&size=${chenfuState.size}&keyword=${encodeURIComponent(chenfuState.keyword)}`);
    const chenfuHeaders = chenfuEntity === 'songs' ? ['歌曲信息', '流派', '播放量', '状态', '操作'] : chenfuEntity === 'playlists' ? ['歌单信息', '分类', '播放量', '状态', '操作'] : ['用户信息', '角色', '注册时间', '状态', '操作'];
    const chenfuPages = Math.max(1, Math.ceil(chenfuData.total / chenfuData.size));
    document.querySelector('.chenfu-table-wrap').innerHTML = `<table class="chenfu-table"><colgroup><col style="width:35%"><col style="width:14%"><col style="width:20%"><col style="width:14%"><col style="width:17%"></colgroup><thead><tr>${chenfuHeaders.map((chenfuHeader) => `<th>${chenfuHeader}</th>`).join('')}</tr></thead><tbody>${chenfuData.list.length ? chenfuData.list.map((chenfuItem) => chenfuTableRow(chenfuEntity, chenfuItem)).join('') : `<tr><td class="chenfu-admin-empty" colspan="5">没有找到匹配数据</td></tr>`}</tbody></table><div class="chenfu-pagination"><button class="chenfu-page-button" data-page="${chenfuData.page - 1}" ${chenfuData.page <= 1 ? 'disabled' : ''}>${chenfuIcon('chevron_left')}</button><span class="chenfu-page-label">第 ${chenfuData.page} / ${chenfuPages} 页 · 共 ${chenfuData.total} 条</span><button class="chenfu-page-button" data-page="${chenfuData.page + 1}" ${chenfuData.page >= chenfuPages ? 'disabled' : ''}>${chenfuIcon('chevron_right')}</button></div>`;
    document.querySelectorAll('[data-page]').forEach((chenfuButton) => chenfuButton.addEventListener('click', () => { chenfuState.page = Number(chenfuButton.dataset.page); chenfuLoadEntity(); }));
    document.querySelectorAll('[data-edit]').forEach((chenfuButton) => chenfuButton.addEventListener('click', async () => { try { const chenfuItem = await chenfuApi(`/api/admin/${chenfuEntity}/${chenfuButton.dataset.edit}`); chenfuOpenModal(chenfuItem); } catch (chenfuError) { chenfuHandleError(chenfuError); } }));
    document.querySelectorAll('[data-delete]').forEach((chenfuButton) => chenfuButton.addEventListener('click', () => chenfuDeleteItem(chenfuButton.dataset.delete)));
  } catch (chenfuError) { chenfuHandleError(chenfuError); }
}

function chenfuOpenModal(chenfuItem = null) {
  chenfuState.editing = chenfuItem;
  const chenfuEntity = chenfuState.view;
  document.querySelector('#chenfu-modal-title').textContent = `${chenfuItem ? '编辑' : '新增'}${chenfuEntityLabels[chenfuEntity]}`;
  document.querySelector('#chenfu-modal-body').innerHTML = chenfuFields[chenfuEntity].map(([chenfuName, chenfuLabel, chenfuType, chenfuRequired, chenfuFull]) => {
    let chenfuValue = chenfuItem?.[chenfuName] ?? '';
    if (chenfuName === 'release_date') chenfuValue = String(chenfuValue).slice(0, 10);
    let chenfuControl;
    if (chenfuType === 'textarea') chenfuControl = `<textarea class="chenfu-modal-control" name="${chenfuName}" ${chenfuRequired ? 'required' : ''}>${chenfuEscape(chenfuValue)}</textarea>`;
    else if (['status', 'role'].includes(chenfuType)) { const chenfuOptions = chenfuType === 'role' ? [['user', '普通用户'], ['admin', '管理员']] : [[1, '正常'], [0, '停用']]; chenfuControl = `<select class="chenfu-modal-control" name="${chenfuName}">${chenfuOptions.map(([chenfuOptionValue, chenfuOptionLabel]) => `<option value="${chenfuOptionValue}" ${String(chenfuValue === '' ? (chenfuType === 'status' ? 1 : 'user') : chenfuValue) === String(chenfuOptionValue) ? 'selected' : ''}>${chenfuOptionLabel}</option>`).join('')}</select>`; }
    else chenfuControl = `<input class="chenfu-modal-control" type="${chenfuType}" name="${chenfuName}" value="${chenfuEscape(chenfuValue)}" ${chenfuRequired ? 'required' : ''}>`;
    return `<div class="chenfu-modal-field ${chenfuFull ? 'chenfu-full' : ''}"><label class="chenfu-modal-label">${chenfuLabel}${chenfuRequired ? ' *' : ''}</label>${chenfuControl}</div>`;
  }).join('');
  document.querySelector('#chenfu-edit-modal').classList.add('chenfu-open');
}

function chenfuCloseModal() { document.querySelector('#chenfu-edit-modal').classList.remove('chenfu-open'); chenfuState.editing = null; }

async function chenfuDeleteItem(chenfuId) {
  if (!confirm(`确定删除这条${chenfuEntityLabels[chenfuState.view]}记录吗？该操作不可撤销。`)) return;
  try {
    const chenfuResult = await chenfuApi(`/api/admin/${chenfuState.view}/${chenfuId}`, { method: 'DELETE' });
    chenfuToast(chenfuResult?.githubSync?.ok === false ? '删除成功，但 GitHub 同步失败' : chenfuResult?.githubSync?.ok ? '删除成功，已同步 GitHub' : '删除成功');
    chenfuLoadEntity();
  } catch (chenfuError) { chenfuHandleError(chenfuError); }
}

function chenfuHandleError(chenfuError) { if (chenfuError.code === 401) chenfuRedirectLogin(); else chenfuToast(chenfuError.message); }

function chenfuSwitchView(chenfuView) {
  chenfuState.view = chenfuView; chenfuState.page = 1; chenfuState.keyword = '';
  document.querySelectorAll('[data-view]').forEach((chenfuButton) => chenfuButton.classList.toggle('chenfu-active', chenfuButton.dataset.view === chenfuView));
  document.querySelector('#chenfu-admin-breadcrumb').textContent = chenfuLabels[chenfuView];
  if (chenfuView === 'dashboard') chenfuLoadDashboard(); else chenfuLoadEntity();
}

document.querySelectorAll('#chenfu-admin-nav [data-view]').forEach((chenfuButton) => chenfuButton.addEventListener('click', () => chenfuSwitchView(chenfuButton.dataset.view)));
document.querySelector('#chenfu-modal-close').addEventListener('click', chenfuCloseModal);
document.querySelector('#chenfu-modal-cancel').addEventListener('click', chenfuCloseModal);
document.querySelector('#chenfu-edit-modal').addEventListener('click', (chenfuEvent) => { if (chenfuEvent.target.id === 'chenfu-edit-modal') chenfuCloseModal(); });
document.querySelector('#chenfu-edit-form').addEventListener('submit', async (chenfuEvent) => {
  chenfuEvent.preventDefault();
  const chenfuBody = Object.fromEntries(new FormData(chenfuEvent.currentTarget).entries());
  if (!chenfuState.editing) Object.keys(chenfuBody).forEach((chenfuField) => { if (chenfuBody[chenfuField] === '') delete chenfuBody[chenfuField]; });
  ['duration', 'plays', 'status'].forEach((chenfuField) => {
    if (chenfuBody[chenfuField] === '') delete chenfuBody[chenfuField];
    else if (chenfuBody[chenfuField] !== undefined) chenfuBody[chenfuField] = Number(chenfuBody[chenfuField]);
  });
  if (!chenfuBody.password) delete chenfuBody.password;
  const chenfuSubmit = document.querySelector('#chenfu-modal-submit'); chenfuSubmit.disabled = true; chenfuSubmit.textContent = '保存中…';
  try {
    const chenfuResult = await chenfuApi(`/api/admin/${chenfuState.view}${chenfuState.editing ? `/${chenfuState.editing.id}` : ''}`, { method: chenfuState.editing ? 'PUT' : 'POST', body: chenfuBody });
    chenfuToast(chenfuResult?.githubSync?.ok === false ? '保存成功，但 GitHub 同步失败' : chenfuResult?.githubSync?.ok ? '保存成功，已同步 GitHub' : '保存成功');
    chenfuCloseModal();
    chenfuLoadEntity();
  } catch (chenfuError) { chenfuHandleError(chenfuError); } finally { chenfuSubmit.disabled = false; chenfuSubmit.textContent = '保存'; }
});
document.querySelector('#chenfu-admin-logout').addEventListener('click', () => { chenfuClearAuth(); location.href = 'login.html'; });
window.addEventListener('resize', () => { if (chenfuState.view === 'dashboard') chenfuLoadDashboard(); });

chenfuCheckAdmin().then((chenfuAllowed) => { if (chenfuAllowed) chenfuLoadDashboard(); });
