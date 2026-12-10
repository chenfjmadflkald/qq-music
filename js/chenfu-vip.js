// 姓名：chenfu 学号：24001010609 时间：2026-12-07
import { chenfuGetToken, chenfuGetUser, chenfuToast } from './chenfu-api.js';

const CHENFU_VIP_PLANS = {
  green: {
    action: '开通豪华绿钻',
    tip: '连续包月更划算，开通后可随时取消',
    plans: [
      { price: 15, months: 1, desc: '1个月' },
      { price: 45, original: 60, months: 3, desc: '3个月' },
      { price: 168, original: 240, months: 12, desc: '12个月', tag: '立省72元' }
    ]
  },
  super: {
    action: '升级超级会员',
    tip: '您的豪华绿钻时长可享5元/月升级为超级会员',
    plans: [
      { price: 5, original: 40, months: 1, desc: '升级1个月', tag: '升级特惠' },
      { price: 45, original: 60, months: 3, desc: '3个月' },
      { price: 168, original: 240, months: 12, desc: '12个月', tag: '立省72元' }
    ]
  },
  family: {
    action: '开通家庭会员',
    tip: '一份会员最多可与 3 位家人共享',
    plans: [
      { price: 30, months: 1, desc: '1个月' },
      { price: 88, original: 110, months: 3, desc: '3个月' },
      { price: 298, original: 360, months: 12, desc: '12个月', tag: '立省62元' }
    ]
  },
  star: {
    action: '开通星悦会员',
    tip: '含演出购票优先权与专属应援权益',
    plans: [
      { price: 18, months: 1, desc: '1个月' },
      { price: 48, original: 54, months: 3, desc: '3个月' },
      { price: 168, original: 216, months: 12, desc: '12个月', tag: '立省48元' }
    ]
  }
};

const CHENFU_VIP_MORE = [
  { title: '绿豪+移动', sub: '首月优惠', price: '¥0.01', original: '¥15', icon: 'music_note', tone: 'chenfu-tone-blue' },
  { title: '送视频VIP季卡', sub: '年卡', price: '¥180', original: '¥318', icon: 'play_arrow', tone: 'chenfu-tone-orange' },
  { title: '绿豪+京东PLUS', sub: '年卡', price: '¥198', original: '¥414', icon: 'check_circle', tone: 'chenfu-tone-red' }
];

const chenfuState = { tab: 'super', index: 0 };

const chenfuName = document.querySelector('#chenfu-vip-name');
const chenfuPlansHost = document.querySelector('#chenfu-vip-plans');
const chenfuTip = document.querySelector('#chenfu-vip-tip');
const chenfuSubmitText = document.querySelector('#chenfu-vip-submit-text');
const chenfuSubmitOld = document.querySelector('#chenfu-vip-submit-old');

const chenfuUser = chenfuGetUser();
if (chenfuUser?.nickname) chenfuName.textContent = chenfuUser.nickname;

function chenfuRenderPlans() {
  const chenfuConfig = CHENFU_VIP_PLANS[chenfuState.tab];
  chenfuPlansHost.innerHTML = chenfuConfig.plans.map((chenfuPlan, chenfuIndex) => `
    <button class="chenfu-vip-plan ${chenfuIndex === chenfuState.index ? 'chenfu-active' : ''}" data-index="${chenfuIndex}">
      ${chenfuPlan.tag ? `<span class="chenfu-vip-plan-tag">${chenfuPlan.tag}</span>` : ''}
      <span class="chenfu-vip-plan-price"><small>¥</small>${chenfuPlan.price}</span>
      <span class="chenfu-vip-plan-original">${chenfuPlan.original ? `原价¥${chenfuPlan.original}` : '连续包月'}</span>
      <span class="chenfu-vip-plan-desc">${chenfuPlan.desc}</span>
    </button>`).join('');
  chenfuPlansHost.querySelectorAll('[data-index]').forEach((chenfuButton) => {
    chenfuButton.addEventListener('click', () => {
      chenfuState.index = Number(chenfuButton.dataset.index);
      chenfuRenderPlans();
      chenfuRenderSubmit();
    });
  });
  chenfuTip.textContent = chenfuConfig.tip;
}

function chenfuRenderSubmit() {
  const chenfuConfig = CHENFU_VIP_PLANS[chenfuState.tab];
  const chenfuPlan = chenfuConfig.plans[chenfuState.index];
  chenfuSubmitText.textContent = `¥${chenfuPlan.price} ${chenfuConfig.action}`;
  chenfuSubmitOld.textContent = chenfuPlan.original ? `¥${chenfuPlan.original}` : '';
}

function chenfuRenderMore() {
  document.querySelector('#chenfu-vip-more').innerHTML = CHENFU_VIP_MORE.map((chenfuItem) => `
    <article class="chenfu-vip-more-card">
      <div class="chenfu-vip-more-mark ${chenfuItem.tone}"><span class="chenfu-icon">${chenfuItem.icon}</span></div>
      <h3 class="chenfu-vip-more-title">${chenfuItem.title}</h3>
      <p class="chenfu-vip-more-sub">${chenfuItem.sub}</p>
      <p class="chenfu-vip-more-price">${chenfuItem.price}<del>${chenfuItem.original}</del></p>
    </article>`).join('');
}

document.querySelectorAll('#chenfu-vip-tabs [data-plan]').forEach((chenfuTab) => {
  chenfuTab.addEventListener('click', () => {
    if (chenfuState.tab === chenfuTab.dataset.plan) return;
    chenfuState.tab = chenfuTab.dataset.plan;
    chenfuState.index = 0;
    document.querySelectorAll('#chenfu-vip-tabs [data-plan]').forEach((chenfuItem) => chenfuItem.classList.toggle('chenfu-active', chenfuItem === chenfuTab));
    chenfuRenderPlans();
    chenfuRenderSubmit();
  });
});

document.querySelector('#chenfu-vip-submit').addEventListener('click', () => {
  const chenfuConfig = CHENFU_VIP_PLANS[chenfuState.tab];
  const chenfuPlan = chenfuConfig.plans[chenfuState.index];
  if (!chenfuGetToken()) {
    chenfuToast('请先登录后开通会员');
    setTimeout(() => { location.href = 'login.html?redirect=vip.html'; }, 600);
    return;
  }
  chenfuToast(`课程演示：已选择${chenfuConfig.action} ${chenfuPlan.desc}，支付流程未接入`);
});

document.querySelector('#chenfu-vip-rule').addEventListener('click', () => {
  chenfuToast('活动规则：本页为课程演示，套餐价格与权益仅作界面还原');
});

document.querySelector('#chenfu-vip-back').addEventListener('click', () => {
  if (history.length > 1) history.back();
  else location.href = 'profile.html';
});

document.querySelectorAll('#chenfu-vip-tabs [data-plan]').forEach((chenfuItem) => chenfuItem.classList.toggle('chenfu-active', chenfuItem.dataset.plan === chenfuState.tab));
chenfuRenderPlans();
chenfuRenderSubmit();
chenfuRenderMore();
