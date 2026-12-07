// 姓名：chenfu 学号：24001010609 时间：2026-12-07
import { chenfuApi, chenfuSaveAuth, chenfuToast } from './chenfu-api.js';

function chenfuSetError(chenfuForm, chenfuName, chenfuMessage = '') {
  const chenfuError = chenfuForm.querySelector(`[data-error="${chenfuName}"]`);
  if (chenfuError) chenfuError.textContent = chenfuMessage;
}

function chenfuRedirect() {
  const chenfuTarget = new URLSearchParams(location.search).get('redirect') || 'profile.html';
  location.href = /^[a-zA-Z0-9_-]+\.html(\?.*)?$/.test(chenfuTarget) ? chenfuTarget : 'profile.html';
}

const chenfuLoginForm = document.querySelector('#chenfu-login-form');
if (chenfuLoginForm) {
  chenfuLoginForm.addEventListener('submit', async (chenfuEvent) => {
    chenfuEvent.preventDefault();
    const chenfuUsername = chenfuLoginForm.username.value.trim();
    const chenfuPassword = chenfuLoginForm.password.value;
    chenfuSetError(chenfuLoginForm, 'username', chenfuUsername ? '' : '请输入账号');
    chenfuSetError(chenfuLoginForm, 'password', chenfuPassword.length >= 6 ? '' : '密码至少 6 位');
    if (!chenfuUsername || chenfuPassword.length < 6) return;
    const chenfuSubmit = document.querySelector('#chenfu-login-submit');
    chenfuSubmit.disabled = true;
    chenfuSubmit.textContent = '登录中…';
    try {
      const chenfuData = await chenfuApi('/api/auth/login', { method: 'POST', body: { username: chenfuUsername, password: chenfuPassword } });
      chenfuSaveAuth(chenfuData.token, chenfuData.user);
      chenfuToast(`欢迎回来，${chenfuData.user.nickname}`);
      setTimeout(chenfuRedirect, 350);
    } catch (chenfuError) {
      chenfuSetError(chenfuLoginForm, 'password', chenfuError.message);
    } finally {
      chenfuSubmit.disabled = false;
      chenfuSubmit.textContent = '登录';
    }
  });
  document.querySelector('#chenfu-password-toggle').addEventListener('click', (chenfuEvent) => {
    const chenfuPassword = chenfuLoginForm.password;
    chenfuPassword.type = chenfuPassword.type === 'password' ? 'text' : 'password';
    chenfuEvent.currentTarget.textContent = chenfuPassword.type === 'password' ? 'visibility' : 'visibility_off';
  });
}

const chenfuRegisterForm = document.querySelector('#chenfu-register-form');
if (chenfuRegisterForm) {
  chenfuRegisterForm.addEventListener('submit', async (chenfuEvent) => {
    chenfuEvent.preventDefault();
    const chenfuNickname = chenfuRegisterForm.nickname.value.trim();
    const chenfuUsername = chenfuRegisterForm.username.value.trim();
    const chenfuPassword = chenfuRegisterForm.password.value;
    const chenfuConfirm = chenfuRegisterForm.confirm.value;
    const chenfuAgreement = document.querySelector('#chenfu-agreement').checked;
    chenfuSetError(chenfuRegisterForm, 'nickname', chenfuNickname.length >= 2 && chenfuNickname.length <= 20 ? '' : '昵称需为 2–20 个字符');
    chenfuSetError(chenfuRegisterForm, 'username', /^[A-Za-z0-9_]{4,20}$/.test(chenfuUsername) ? '' : '请输入 4–20 位字母、数字或下划线');
    chenfuSetError(chenfuRegisterForm, 'password', /^(?=.*[A-Za-z])(?=.*\d).{6,20}$/.test(chenfuPassword) ? '' : '密码需包含字母和数字，长度 6–20 位');
    chenfuSetError(chenfuRegisterForm, 'confirm', chenfuConfirm === chenfuPassword ? '' : '两次输入的密码不一致');
    chenfuSetError(chenfuRegisterForm, 'agreement', chenfuAgreement ? '' : '请先阅读并同意协议');
    if (chenfuNickname.length < 2 || !/^[A-Za-z0-9_]{4,20}$/.test(chenfuUsername) || !/^(?=.*[A-Za-z])(?=.*\d).{6,20}$/.test(chenfuPassword) || chenfuConfirm !== chenfuPassword || !chenfuAgreement) return;
    const chenfuSubmit = document.querySelector('#chenfu-register-submit');
    chenfuSubmit.disabled = true;
    chenfuSubmit.textContent = '正在创建账号…';
    try {
      const chenfuData = await chenfuApi('/api/auth/register', { method: 'POST', body: { nickname: chenfuNickname, username: chenfuUsername, password: chenfuPassword } });
      chenfuSaveAuth(chenfuData.token, chenfuData.user);
      chenfuToast('注册成功，已自动登录');
      setTimeout(() => { location.href = 'profile.html'; }, 400);
    } catch (chenfuError) {
      chenfuSetError(chenfuRegisterForm, 'username', chenfuError.message);
    } finally {
      chenfuSubmit.disabled = false;
      chenfuSubmit.textContent = '注册并登录';
    }
  });
}
