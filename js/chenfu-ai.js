// 姓名：chenfu 学号：24001010609 时间：2026-12-07
import { chenfuApi, chenfuMountChrome, chenfuSongRow, chenfuEscape, chenfuSyncFavoriteIcons, chenfuToast } from './chenfu-api.js';

chenfuMountChrome('ai');
const chenfuChat = document.querySelector('#chenfu-chat');
const chenfuInput = document.querySelector('#chenfu-ai-input');
let chenfuSending = false;

function chenfuScrollChat() {
  window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' });
}

function chenfuAppendMessage(chenfuText, chenfuUser = false) {
  const chenfuMessage = document.createElement('article');
  chenfuMessage.className = `chenfu-message ${chenfuUser ? 'chenfu-user' : ''}`;
  chenfuMessage.innerHTML = `<div class="chenfu-message-avatar"><span class="chenfu-icon">${chenfuUser ? 'person' : 'auto_awesome'}</span></div><div class="chenfu-message-content"><div class="chenfu-message-bubble">${chenfuEscape(chenfuText)}</div></div>`;
  chenfuChat.appendChild(chenfuMessage);
  chenfuScrollChat();
  return chenfuMessage;
}

async function chenfuSendPrompt(chenfuPrompt) {
  if (chenfuSending || !chenfuPrompt.trim()) return;
  chenfuSending = true;
  chenfuInput.value = '';
  chenfuAppendMessage(chenfuPrompt.trim(), true);
  const chenfuLoading = chenfuAppendMessage('正在理解你的心情…');
  chenfuLoading.querySelector('.chenfu-message-bubble').innerHTML = '<span class="chenfu-typing"><i></i><i></i><i></i></span>';
  try {
    const chenfuData = await chenfuApi('/api/ai/recommend', { method: 'POST', body: { prompt: chenfuPrompt.trim() } });
    chenfuLoading.remove();
    const chenfuMessage = chenfuAppendMessage(chenfuData.message);
    if (chenfuData.songs?.length) {
      const chenfuSongHost = document.createElement('div');
      chenfuSongHost.className = 'chenfu-ai-songs';
      chenfuSongHost.innerHTML = chenfuData.songs.map((chenfuSong) => chenfuSongRow(chenfuSong)).join('');
      chenfuMessage.querySelector('.chenfu-message-content').appendChild(chenfuSongHost);
      chenfuSyncFavoriteIcons();
    }
    if (chenfuData.mode === 'local') chenfuToast('当前为本地智能匹配，可配置模型密钥升级');
    chenfuScrollChat();
  } catch (chenfuError) {
    chenfuLoading.remove();
    chenfuAppendMessage(`暂时没有推荐成功：${chenfuError.message}。请稍后再试，或先去音乐馆看看。`);
  } finally {
    chenfuSending = false;
    chenfuInput.focus();
  }
}

document.querySelector('#chenfu-ai-form').addEventListener('submit', (chenfuEvent) => { chenfuEvent.preventDefault(); chenfuSendPrompt(chenfuInput.value); });
document.querySelectorAll('.chenfu-prompt-chip').forEach((chenfuChip) => chenfuChip.addEventListener('click', () => chenfuSendPrompt(chenfuChip.textContent)));
