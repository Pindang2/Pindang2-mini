(() => {
  const audio = document.querySelector('#ambience');
  const button = document.querySelector('#sound');
  const label = button.querySelector('span');
  const status = document.querySelector('#sound-status');
  const preference = 'pindang2-mini:audio';
  const volume = 0.3;

  let wanted = true;
  try {
    wanted = localStorage.getItem(preference) !== 'off';
  } catch {
    // Local files and private windows may disallow storage.
  }

  const update = () => {
    const playing = !audio.paused && !audio.error;
    button.setAttribute('aria-pressed', String(playing));
    label.textContent = playing ? '소리 끄기' : '소리 켜기';
    button.title = playing ? '공사장 소리 끄기 (30%)' : '공사장 소리 켜기 (30%)';
  };

  async function play() {
    status.textContent = '';
    try {
      await audio.play();
    } catch (error) {
      if (error.name === 'NotAllowedError') {
        wanted = false;
      } else if (error.name !== 'AbortError') {
        status.textContent = '현장음을 재생하지 못했습니다.';
      }
      update();
    }
  }

  audio.volume = volume;
  audio.addEventListener('playing', update);
  audio.addEventListener('pause', update);
  audio.addEventListener('error', () => {
    status.textContent = '현장음을 불러오지 못했습니다.';
    update();
  });
  button.addEventListener('click', () => {
    wanted = audio.paused || Boolean(audio.error);
    if (wanted) {
      if (audio.error) audio.load();
      play();
    } else {
      audio.pause();
    }
    try {
      localStorage.setItem(preference, wanted ? 'on' : 'off');
    } catch {
      // This visit still has a working switch.
    }
  });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) audio.pause();
    else if (wanted) play();
  });
  button.hidden = false;
  update();
  if (wanted && !document.hidden) play();
})();
