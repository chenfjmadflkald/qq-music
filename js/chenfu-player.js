// 姓名：chenfu 学号：24001010609 时间：2026-12-07
import { chenfuApi, chenfuAudio, chenfuPlayerState, chenfuPlaySong, chenfuTogglePlay, chenfuStepSong, chenfuSeek, chenfuFormatTime, chenfuEscape, chenfuToast, chenfuSyncFavoriteIcons } from './chenfu-api.js';

let chenfuSong = null;
let chenfuLyrics = [];
let chenfuAudioContext = null;
let chenfuAnalyser = null;
let chenfuCanvasFrame = null;

async function chenfuLoadPlayer() {
  const chenfuParams = new URLSearchParams(location.search);
  const chenfuSongId = Number(chenfuParams.get('id')) || chenfuPlayerState.song?.id || 1;
  try {
    chenfuSong = await chenfuApi(`/api/songs/${chenfuSongId}`);
    document.title = `${chenfuSong.title} - ${chenfuSong.artist}`;
    document.querySelector('#chenfu-player-title').textContent = chenfuSong.title;
    document.querySelector('#chenfu-player-artist').textContent = `${chenfuSong.artist} · ${chenfuSong.album}`;
    document.querySelector('#chenfu-disc-cover').src = chenfuSong.cover;
    document.querySelector('#chenfu-player-favorite').dataset.chenfuFavorite = chenfuSong.id;
    chenfuLyrics = String(chenfuSong.lyrics || '音乐，让世界更近').split('\n').filter((chenfuLine) => chenfuLine.trim());
    document.querySelector('#chenfu-player-lyrics').innerHTML = chenfuLyrics.map((chenfuLine, chenfuIndex) => `<div class="chenfu-lyric-line ${chenfuIndex === 0 ? 'chenfu-active' : ''}">${chenfuEscape(chenfuLine)}</div>`).join('');
    chenfuPlaySong(chenfuSong, false, [chenfuSong, ...chenfuSong.related.map((chenfuItem) => ({ ...chenfuItem, audio_url: '/assets/chenfu-preview.mp3' }))]);
    chenfuSyncFavoriteIcons();
  } catch (chenfuError) {
    chenfuToast(chenfuError.message);
  }
}

function chenfuSetupVisualizer() {
  if (chenfuAudioContext) { chenfuAudioContext.resume(); return; }
  try {
    chenfuAudioContext = new (window.AudioContext || window.webkitAudioContext)();
    const chenfuSource = chenfuAudioContext.createMediaElementSource(chenfuAudio);
    chenfuAnalyser = chenfuAudioContext.createAnalyser();
    chenfuAnalyser.fftSize = 128;
    chenfuSource.connect(chenfuAnalyser);
    chenfuAnalyser.connect(chenfuAudioContext.destination);
  } catch (chenfuError) {
    chenfuAnalyser = null;
  }
}

function chenfuDrawVisualizer() {
  const chenfuCanvas = document.querySelector('#chenfu-visualizer');
  const chenfuRatio = window.devicePixelRatio || 1;
  const chenfuWidth = chenfuCanvas.clientWidth;
  const chenfuHeight = chenfuCanvas.clientHeight;
  if (chenfuCanvas.width !== chenfuWidth * chenfuRatio) { chenfuCanvas.width = chenfuWidth * chenfuRatio; chenfuCanvas.height = chenfuHeight * chenfuRatio; }
  const chenfuContext = chenfuCanvas.getContext('2d');
  chenfuContext.setTransform(chenfuRatio, 0, 0, chenfuRatio, 0, 0);
  chenfuContext.clearRect(0, 0, chenfuWidth, chenfuHeight);
  const chenfuFrequency = chenfuAnalyser ? new Uint8Array(chenfuAnalyser.frequencyBinCount) : new Uint8Array(64);
  if (chenfuAnalyser) chenfuAnalyser.getByteFrequencyData(chenfuFrequency);
  const chenfuBarWidth = chenfuWidth / chenfuFrequency.length;
  chenfuFrequency.forEach((chenfuValue, chenfuIndex) => {
    const chenfuAnimatedValue = chenfuAnalyser ? chenfuValue : (Math.sin(Date.now() / 500 + chenfuIndex) + 1) * 20;
    const chenfuBarHeight = Math.max(2, (chenfuAnimatedValue / 255) * chenfuHeight);
    chenfuContext.fillStyle = '#7ff0bb';
    chenfuContext.fillRect(chenfuIndex * chenfuBarWidth, chenfuHeight - chenfuBarHeight, Math.max(1, chenfuBarWidth - 2), chenfuBarHeight);
  });
  chenfuCanvasFrame = requestAnimationFrame(chenfuDrawVisualizer);
}

document.querySelector('#chenfu-main-play').addEventListener('click', () => { chenfuSetupVisualizer(); chenfuTogglePlay(); });
document.querySelector('#chenfu-previous').addEventListener('click', () => chenfuStepSong(-1).then(chenfuLoadNextFromState).catch((chenfuError) => chenfuToast(chenfuError.message)));
document.querySelector('#chenfu-next').addEventListener('click', () => chenfuStepSong(1).then(chenfuLoadNextFromState).catch((chenfuError) => chenfuToast(chenfuError.message)));
function chenfuLoadNextFromState() {
  if (chenfuPlayerState.song?.id && chenfuPlayerState.song.id !== chenfuSong?.id) {
    history.replaceState(null, '', `player.html?id=${chenfuPlayerState.song.id}`);
    chenfuLoadPlayer();
  }
}
document.querySelector('#chenfu-progress').addEventListener('input', (chenfuEvent) => chenfuSeek(Number(chenfuEvent.target.value) / 1000));
document.querySelector('#chenfu-play-mode').addEventListener('click', (chenfuEvent) => { chenfuAudio.loop = !chenfuAudio.loop; chenfuEvent.currentTarget.innerHTML = `<span class="chenfu-icon">${chenfuAudio.loop ? 'repeat_one' : 'repeat'}</span>`; chenfuToast(chenfuAudio.loop ? '单曲循环' : '列表循环'); });
document.querySelector('#chenfu-player-back').addEventListener('click', () => history.length > 1 ? history.back() : location.href = 'index.html');
document.querySelector('#chenfu-player-share').addEventListener('click', async () => { try { await navigator.clipboard.writeText(location.href); chenfuToast('歌曲链接已复制'); } catch (chenfuError) { chenfuToast('可复制浏览器地址分享歌曲'); } });
document.querySelector('#chenfu-download').addEventListener('click', () => { const chenfuLink = document.createElement('a'); chenfuLink.href = chenfuSong?.audio_url || '/assets/chenfu-preview.mp3'; chenfuLink.download = `${chenfuSong?.title || 'chenfu-music'}.mp3`; chenfuLink.click(); chenfuToast('已开始下载本地试听音频'); });
document.querySelector('#chenfu-song-info').addEventListener('click', () => chenfuToast(chenfuSong ? `${chenfuSong.album} · ${chenfuSong.genre} · ${chenfuSong.release_date || '未知日期'}` : '歌曲信息加载中'));
document.querySelector('#chenfu-comment').addEventListener('click', () => chenfuToast('把此刻的心情留在音乐里吧'));
document.querySelector('#chenfu-queue').addEventListener('click', () => chenfuToast(`当前播放队列共 ${chenfuPlayerState.queue.length || 1} 首歌曲`));

document.addEventListener('chenfu:player', () => {
  const chenfuPlaying = chenfuPlayerState.playing;
  document.querySelector('#chenfu-main-play').innerHTML = `<span class="chenfu-icon">${chenfuPlaying ? 'pause' : 'play_arrow'}</span>`;
  document.querySelector('#chenfu-disc').classList.toggle('chenfu-is-playing', chenfuPlaying);
  const chenfuDuration = Number.isFinite(chenfuAudio.duration) ? chenfuAudio.duration : chenfuSong?.duration || 0;
  document.querySelector('#chenfu-current-time').textContent = chenfuFormatTime(chenfuAudio.currentTime);
  document.querySelector('#chenfu-total-time').textContent = chenfuFormatTime(chenfuDuration);
  if (!document.querySelector('#chenfu-progress').matches(':active')) document.querySelector('#chenfu-progress').value = chenfuDuration ? Math.round((chenfuAudio.currentTime / chenfuDuration) * 1000) : 0;
  const chenfuLyricIndex = Math.min(chenfuLyrics.length - 1, Math.floor((chenfuAudio.currentTime / (chenfuDuration || 1)) * chenfuLyrics.length));
  document.querySelectorAll('.chenfu-lyric-line').forEach((chenfuLine, chenfuIndex) => chenfuLine.classList.toggle('chenfu-active', chenfuIndex === chenfuLyricIndex));
  const chenfuLyricHost = document.querySelector('#chenfu-player-lyrics');
  if (chenfuLyricIndex >= 0) chenfuLyricHost.scrollTop = Math.max(0, chenfuLyricIndex * 27 - 13);
});
window.addEventListener('beforeunload', () => cancelAnimationFrame(chenfuCanvasFrame));
chenfuLoadPlayer();
chenfuDrawVisualizer();
