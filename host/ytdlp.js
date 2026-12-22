const VIDEO_ID = /^[\w-]{11}$/;
const MP3_BITRATES = [320, 192, 128];
const PROGRESS = /^dyt\|([^|]*)\|\s*([\d.]*)/;

function videoUrl(videoId) {
  if (!VIDEO_ID.test(videoId)) throw new Error('ID de video no válido');
  return `https://www.youtube.com/watch?v=${videoId}`;
}

function baseArgs() {
  return ['--ignore-config', '--no-playlist', '--js-runtimes', `node:${process.execPath}`];
}

export function qualitiesArgs({ videoId }) {
  return [...baseArgs(), '--dump-json', '--', videoUrl(videoId)];
}

export function parseQualities({ formats }) {
  const byHeight = new Map();
  for (const { vcodec, height, fps, format_note: note } of formats) {
    if (!height || !vcodec || vcodec === 'none') continue;
    const fastest = Math.max(fps ?? 0, byHeight.get(height)?.fps ?? 0);
    // YouTube names wide and vertical videos by tier, which differs from the pixel height.
    const tier = note?.match(/^\d+(?=p)/)?.[0] ?? byHeight.get(height)?.tier ?? height;
    byHeight.set(height, { fps: fastest, tier });
  }
  return [...byHeight]
    .sort(([a], [b]) => b - a)
    .map(([value, { fps, tier }]) => ({
      value,
      label: `${tier}p${fps > 30 ? Math.round(fps) : ''}`,
    }));
}

function mp4Args(height) {
  if (!Number.isInteger(height) || height <= 0) throw new Error('Calidad no válida');
  const video = `[height=${height}]`;
  return [
    '--format',
    `bv${video}+ba[ext=m4a]/bv${video}+ba/b${video}`,
    '--format-sort',
    'lang,fps,hdr:SDR,vcodec:h264',
    '--merge-output-format',
    'mp4',
    '--remux-video',
    'mp4',
    '--output',
    `%(title)s [${height}p].%(ext)s`,
  ];
}

function mp3Args(bitrate) {
  if (!MP3_BITRATES.includes(bitrate)) throw new Error('Calidad no válida');
  return [
    '--format',
    'ba/b',
    '--extract-audio',
    '--audio-format',
    'mp3',
    '--audio-quality',
    `${bitrate}K`,
    '--output',
    `%(title)s [${bitrate}k].%(ext)s`,
  ];
}

export function downloadArgs({ videoId, format, quality }, folder) {
  return [
    ...baseArgs(),
    ...(format === 'mp3' ? mp3Args(quality) : mp4Args(quality)),
    '--paths',
    folder,
    '--windows-filenames',
    '--embed-metadata',
    '--no-mtime',
    '--quiet',
    '--progress',
    '--newline',
    '--progress-template',
    'download:dyt|%(info.vcodec)s|%(progress._percent_str)s',
    '--progress-template',
    'postprocess:dyt||',
    '--',
    videoUrl(videoId),
  ];
}

export function parseProgress(line) {
  const match = line.match(PROGRESS);
  if (!match) return null;
  const [, vcodec, percent] = match;
  if (!vcodec) return { type: 'progress', phase: 'process' };
  const phase = vcodec === 'none' ? 'audio' : 'video';
  return { type: 'progress', phase, percent: Math.floor(Number(percent)) };
}
