const MP3_OPTIONS = [320, 192, 128].map((value) => ({ value, label: `${value} kbps` }));
const PHASES = { video: 'Video', audio: 'Audio' };

function element(tag, className, text = '') {
  const node = document.createElement(tag);
  node.className = className;
  node.textContent = text;
  return node;
}

function currentVideoId() {
  if (location.pathname !== '/watch') return null;
  return new URLSearchParams(location.search).get('v');
}

function hostError(reason) {
  if (reason?.includes('has exited')) {
    return 'El programa auxiliar se cerró. Vuelve a ejecutar el instalador';
  }
  return 'Falta un paso: ejecuta el instalador de downloadyt y reintenta';
}

function request(message, onMessage) {
  const port = chrome.runtime.connect();
  let settled = false;
  port.onMessage.addListener((reply) => {
    if (settled) return;
    settled = reply.type !== 'progress';
    if (reply.type === 'closed') {
      onMessage({ type: 'error', error: hostError(reply.error) });
    } else {
      onMessage(reply);
    }
    if (settled) port.disconnect();
  });
  port.postMessage(message);
}

// The watch page already lists the qualities, which is much faster than starting yt-dlp.
async function pageQualities(videoId) {
  const response = await fetch(`/watch?v=${videoId}`, { signal: AbortSignal.timeout(5000) });
  const html = await response.text();
  const json = html.match(/ytInitialPlayerResponse\s*=\s*(\{.+?\});(?:var|<\/script)/s)?.[1];
  const player = JSON.parse(json);
  if (player.videoDetails.videoId !== videoId) throw new Error('Otro video');

  const byHeight = new Map();
  for (const { height, fps, qualityLabel } of player.streamingData.adaptiveFormats) {
    if (!height || !qualityLabel || fps <= byHeight.get(height)?.fps) continue;
    byHeight.set(height, { fps, label: qualityLabel.split(' ')[0] });
  }
  if (!byHeight.size) throw new Error('Sin calidades');
  return [...byHeight]
    .sort(([a], [b]) => b - a)
    .map(([value, { label }]) => ({ value, label }));
}

function hostQualities(videoId) {
  return new Promise((resolve, reject) => {
    request({ action: 'qualities', videoId }, (message) => {
      if (message.type === 'qualities') resolve(message.qualities);
      else reject(new Error(message.error));
    });
  });
}

function createMenu(videoId, onPick) {
  const menu = element('div', 'dyt-menu');
  const tabs = element('div', 'dyt-tabs');
  const list = element('div', 'dyt-list');
  menu.hidden = true;
  menu.append(tabs, list);

  let format = 'mp4';
  let mp4Options = null;
  let mp4Status = '';
  let loading = false;

  const optionButton = ({ value, label }) => {
    const item = element('button', 'dyt-option', label);
    item.addEventListener('click', () => onPick(format, value));
    return item;
  };

  const render = () => {
    for (const tab of tabs.children) {
      tab.setAttribute('aria-pressed', String(tab.dataset.format === format));
    }
    const options = format === 'mp3' ? MP3_OPTIONS : mp4Options;
    const items = options?.map(optionButton) ?? [element('p', 'dyt-status', mp4Status)];
    list.replaceChildren(...items);
  };

  for (const name of ['mp4', 'mp3']) {
    const tab = element('button', 'dyt-tab', name.toUpperCase());
    tab.dataset.format = name;
    tab.addEventListener('click', () => {
      format = name;
      render();
    });
    tabs.append(tab);
  }

  const load = async () => {
    if (mp4Options || loading) return;
    loading = true;
    mp4Status = 'Buscando calidades…';
    render();
    try {
      mp4Options = await pageQualities(videoId).catch(() => hostQualities(videoId));
    } catch (error) {
      mp4Status = error.message;
    }
    loading = false;
    render();
  };

  const showError = (error) => list.replaceChildren(element('p', 'dyt-status', error));

  return { menu, load, render, showError };
}

function showProgress(button, message) {
  if (message.type === 'progress') {
    const phase = PHASES[message.phase];
    button.textContent = phase ? `${phase} ${message.percent}%` : 'Procesando…';
    return;
  }
  button.disabled = false;
  button.textContent = message.type === 'done' ? 'Descargado' : 'Error, reintentar';
  button.title = message.error ?? '';
}

function createDownloader(videoId) {
  const root = element('div', 'dyt');
  const button = element('button', 'dyt-button', 'Descargar');
  root.dataset.videoId = videoId;

  const { menu, load, render, showError } = createMenu(videoId, (format, quality) => {
    setOpen(false);
    button.disabled = true;
    button.title = '';
    button.textContent = 'Iniciando…';
    request({ action: 'download', videoId, format, quality }, (message) => {
      showProgress(button, message);
      if (message.type !== 'error') return;
      showError(message.error);
      setOpen(true);
    });
  });

  function setOpen(open) {
    menu.hidden = !open;
    button.setAttribute('aria-expanded', String(open));
  }

  button.addEventListener('click', () => {
    if (menu.hidden) {
      render();
      load();
    }
    setOpen(menu.hidden);
  });
  button.addEventListener('pointerenter', load);
  root.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || menu.hidden) return;
    setOpen(false);
    button.focus();
  });
  document.addEventListener('click', (event) => {
    if (!event.composedPath().includes(root)) setOpen(false);
  });

  setOpen(false);
  root.append(button, menu);
  return root;
}

function mount() {
  const videoId = currentVideoId();
  const title = document.querySelector('ytd-watch-metadata #title');
  const existing = document.querySelector('.dyt');
  if (!videoId || !title) return;
  if (existing?.dataset.videoId === videoId) return;
  existing?.remove();
  title.after(createDownloader(videoId));
}

new MutationObserver(mount).observe(document.documentElement, { childList: true, subtree: true });
document.addEventListener('yt-navigate-finish', mount);
mount();
