// 姓名：chenfu 学号：24001010609 时间：2026-12-07
import { chenfuMountChrome, chenfuEscape, chenfuIcon } from './chenfu-api.js';

const CHENFU_XG_SLIDES = [
  { tag: 'QQ音乐 | 歌词卡', title: '《是名王菲》<br>歌词卡上线', note: '歌词卡｜《是名王菲》歌词卡上线，来收藏全新卡面', tone: 'purple', href: 'player.html' },
  { tag: 'QQ音乐 | 星光卡', title: '2026 年度<br>星光卡限时领取', note: '星光卡｜年度听歌报告已生成，去看看你的专属卡面', tone: 'indigo', href: 'vip.html' },
  { tag: 'QQ音乐 | 小游戏', title: '音浪消消乐<br>新关卡开启', note: '小游戏｜音浪消消乐新关卡开启，连击可解锁限定卡', tone: 'violet', href: 'xingguang.html?channel=game' }
];

const CHENFU_XG_CARDS = [
  { title: '立即写诗', desc: 'AI 生成你的年度音乐诗集', button: '立即写诗', tone: 'chenfu-xg-poster-a', href: 'ai.html' },
  { title: '立即颁奖', desc: 'Q莱美年度音乐盛典', button: '立即颁奖', tone: 'chenfu-xg-poster-b', href: 'list.html?sort=popular' }
];

const CHENFU_XG_CHANNELS = {
  star: { tag: '星光', title: '星光', desc: '' },
  bubble: {
    tag: 'bubble', title: 'bubble 广场', desc: '发现同好们的音乐动态',
    entries: [
      { title: '推荐歌单', desc: '按心情挑选歌单', icon: 'queue_music', href: 'list.html?view=playlists' },
      { title: '热门榜单', desc: '看看大家都在听', icon: 'leaderboard', href: 'list.html?sort=popular' },
      { title: '搜索音乐', desc: '找到想听的那首歌', icon: 'search', href: 'search.html' }
    ]
  },
  dm: {
    tag: 'DM', title: 'DM 私信', desc: '和同好聊聊最近在听的歌',
    entries: [
      { title: '我的主页', desc: '收藏与播放记录', icon: 'person', href: 'profile.html' },
      { title: '我喜欢的音乐', desc: '收藏歌曲都在这里', icon: 'favorite', href: 'favorites.html' },
      { title: '关于项目', desc: '项目与 AI 实现说明', icon: 'info', href: 'about.html' }
    ]
  },
  game: {
    tag: '小游戏', title: '音浪小游戏', desc: '听歌闯关，边玩边发现新歌',
    entries: [
      { title: '节奏试听', desc: '打开播放器跟着节拍', icon: 'play_circle', href: 'player.html' },
      { title: '猜歌挑战', desc: '从热门榜单开始', icon: 'leaderboard', href: 'list.html?sort=popular' },
      { title: 'AI 互动', desc: '让 AI 按心情推荐', icon: 'auto_awesome', href: 'ai.html' }
    ]
  },
  ai: {
    tag: 'AI互动', title: 'AI 互动', desc: '说出心情，AI 帮你选歌',
    entries: [
      { title: '心情推荐', desc: '一句话生成歌单', icon: 'auto_awesome', href: 'ai.html' },
      { title: '每日推荐', desc: '今天也要好心情', icon: 'calendar_today', href: 'detail.html?id=1' },
      { title: '会员权益', desc: '开通会员解锁更多', icon: 'badge', href: 'vip.html' }
    ]
  },
  party: {
    tag: '派对', title: '一起听派对', desc: '和好友同步听歌不冷场',
    entries: [
      { title: '派对热歌', desc: '气氛拉满的节奏', icon: 'local_fire_department', href: 'list.html?sort=popular' },
      { title: '歌单广场', desc: '挑一张派对背景歌单', icon: 'queue_music', href: 'list.html?view=playlists' },
      { title: '我的收藏', desc: '从喜欢的歌开始', icon: 'favorite', href: 'favorites.html' }
    ]
  }
};

let chenfuXgIndex = 0;
let chenfuXgTimer;
let chenfuXgSwiped = false;

chenfuMountChrome('xingguang');

function chenfuXgRenderBanners() {
  document.querySelector('#chenfu-xg-track').innerHTML = CHENFU_XG_SLIDES.map((chenfuSlide) => `<a class="chenfu-xg-slide chenfu-xg-tone-${chenfuSlide.tone}" href="${chenfuSlide.href}"><span class="chenfu-xg-slide-tag">${chenfuEscape(chenfuSlide.tag)}</span><h2 class="chenfu-xg-slide-title">${chenfuSlide.title}</h2><div class="chenfu-xg-cards-art"><span class="chenfu-xg-art chenfu-xg-art-1"></span><span class="chenfu-xg-art chenfu-xg-art-2"></span><span class="chenfu-xg-art chenfu-xg-art-3"></span></div></a>`).join('');
  document.querySelector('#chenfu-xg-dots').innerHTML = CHENFU_XG_SLIDES.map((chenfuSlide, chenfuIndex) => `<button class="chenfu-xg-dot ${chenfuIndex === 0 ? 'chenfu-active' : ''}" data-xg-dot="${chenfuIndex}" aria-label="第${chenfuIndex + 1}张"></button>`).join('');
  document.querySelectorAll('[data-xg-dot]').forEach((chenfuDot) => chenfuDot.addEventListener('click', () => {
    chenfuXgShow(Number(chenfuDot.dataset.xgDot));
    chenfuXgStart();
  }));
  document.querySelector('#chenfu-xg-track').addEventListener('click', (chenfuEvent) => {
    if (chenfuXgSwiped) chenfuEvent.preventDefault();
  });
}

function chenfuXgShow(chenfuIndex) {
  chenfuXgIndex = (chenfuIndex + CHENFU_XG_SLIDES.length) % CHENFU_XG_SLIDES.length;
  document.querySelector('#chenfu-xg-track').style.transform = `translateX(-${chenfuXgIndex * 100}%)`;
  document.querySelector('#chenfu-xg-note').textContent = CHENFU_XG_SLIDES[chenfuXgIndex].note;
  document.querySelectorAll('.chenfu-xg-dot').forEach((chenfuDot, chenfuDotIndex) => chenfuDot.classList.toggle('chenfu-active', chenfuDotIndex === chenfuXgIndex));
}

function chenfuXgStart() {
  clearInterval(chenfuXgTimer);
  chenfuXgTimer = setInterval(() => chenfuXgShow(chenfuXgIndex + 1), 5000);
}

function chenfuXgBindSwipe() {
  const chenfuWrap = document.querySelector('#chenfu-xg-banner');
  let chenfuStartX = 0;
  chenfuWrap.addEventListener('touchstart', (chenfuEvent) => {
    chenfuStartX = chenfuEvent.touches[0].clientX;
    chenfuXgSwiped = false;
  }, { passive: true });
  chenfuWrap.addEventListener('touchmove', () => { chenfuXgSwiped = true; }, { passive: true });
  chenfuWrap.addEventListener('touchend', (chenfuEvent) => {
    const chenfuDistance = chenfuEvent.changedTouches[0].clientX - chenfuStartX;
    if (Math.abs(chenfuDistance) > 45) chenfuXgShow(chenfuXgIndex + (chenfuDistance < 0 ? 1 : -1));
    chenfuXgStart();
    setTimeout(() => { chenfuXgSwiped = false; }, 300);
  }, { passive: true });
}

function chenfuXgRenderCards() {
  document.querySelector('#chenfu-xg-cards').innerHTML = CHENFU_XG_CARDS.map((chenfuCard) => `<a class="chenfu-xg-poster ${chenfuCard.tone}" href="${chenfuCard.href}"><p class="chenfu-xg-poster-desc">${chenfuEscape(chenfuCard.desc)}</p><h3 class="chenfu-xg-poster-title">${chenfuEscape(chenfuCard.title)}</h3><span class="chenfu-xg-poster-button">${chenfuEscape(chenfuCard.button)}</span></a>`).join('');
}

function chenfuXgSwitchChannel(chenfuChannel, chenfuPush) {
  const chenfuConfig = CHENFU_XG_CHANNELS[chenfuChannel];
  if (!chenfuConfig) return;
  document.querySelectorAll('#chenfu-xg-tabs .chenfu-xg-tab').forEach((chenfuTab) => {
    const chenfuActive = chenfuTab.dataset.channel === chenfuChannel;
    chenfuTab.classList.toggle('chenfu-active', chenfuActive);
    if (chenfuActive) chenfuTab.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' });
  });
  const chenfuStarView = document.querySelector('#chenfu-xg-star-view');
  const chenfuChannelView = document.querySelector('#chenfu-xg-channel-view');
  const chenfuIsStar = chenfuChannel === 'star';
  chenfuStarView.hidden = !chenfuIsStar;
  chenfuChannelView.hidden = chenfuIsStar;
  if (!chenfuIsStar) {
    document.querySelector('#chenfu-xg-channel-tag').textContent = chenfuConfig.tag;
    document.querySelector('#chenfu-xg-channel-title').textContent = chenfuConfig.title;
    document.querySelector('#chenfu-xg-channel-desc').textContent = chenfuConfig.desc;
    document.querySelector('#chenfu-xg-entries').innerHTML = chenfuConfig.entries.map((chenfuEntry) => `<a class="chenfu-xg-entry" href="${chenfuEntry.href}"><span class="chenfu-icon chenfu-xg-entry-icon">${chenfuIcon(chenfuEntry.icon)}</span><span class="chenfu-xg-entry-text"><strong>${chenfuEscape(chenfuEntry.title)}</strong><em>${chenfuEscape(chenfuEntry.desc)}</em></span><span class="chenfu-icon chenfu-xg-entry-arrow">chevron_right</span></a>`).join('');
  }
  window.scrollTo({ top: 0, behavior: 'smooth' });
  if (chenfuPush) history.replaceState(null, '', `xingguang.html?channel=${chenfuChannel}`);
}

document.querySelectorAll('#chenfu-xg-tabs .chenfu-xg-tab').forEach((chenfuTab) => chenfuTab.addEventListener('click', (chenfuEvent) => {
  chenfuEvent.preventDefault();
  chenfuXgSwitchChannel(chenfuTab.dataset.channel, true);
}));

chenfuXgRenderBanners();
chenfuXgRenderCards();
chenfuXgBindSwipe();
chenfuXgStart();

const chenfuChannel = new URLSearchParams(location.search).get('channel');
if (chenfuChannel && chenfuChannel !== 'star') chenfuXgSwitchChannel(chenfuChannel, false);
