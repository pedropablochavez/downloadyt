import { spawn } from 'node:child_process';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { createInterface } from 'node:readline';
import { text } from 'node:stream/consumers';
import { decode, encode } from './messaging.js';
import { downloadArgs, parseProgress, parseQualities, qualitiesArgs } from './ytdlp.js';

let child;

function send(message) {
  process.stdout.write(encode(message));
}

async function runYtdlp(args, readOutput) {
  child = spawn('yt-dlp', args, { windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] });
  const exit = new Promise((resolve, reject) => {
    child.on('error', reject);
    child.on('close', resolve);
  });
  const [code, output, errors] = await Promise.all([
    exit,
    readOutput(child.stdout),
    text(child.stderr),
  ]);
  if (code !== 0) {
    const reason = errors.split('\n').find((line) => line.startsWith('ERROR:'));
    throw new Error(reason?.trim() ?? `yt-dlp terminó con código ${code}`);
  }
  return output;
}

async function reportProgress(stream) {
  for await (const line of createInterface({ input: stream })) {
    const progress = parseProgress(line);
    if (progress) send(progress);
  }
}

async function handle(request) {
  if (request.action === 'qualities') {
    const info = await runYtdlp(qualitiesArgs(request), text);
    return { type: 'qualities', qualities: parseQualities(JSON.parse(info)) };
  }
  if (request.action === 'download') {
    await runYtdlp(downloadArgs(request, join(homedir(), 'Downloads')), reportProgress);
    return { type: 'done' };
  }
  throw new Error('Acción desconocida');
}

async function respond(request) {
  try {
    send(await handle(request));
  } catch (error) {
    send({ type: 'error', error: error.message });
  }
  process.stdin.destroy();
}

let received = Buffer.alloc(0);
process.stdin.on('data', (chunk) => {
  received = Buffer.concat([received, chunk]);
  const request = decode(received);
  if (!request) return;
  received = Buffer.alloc(0);
  respond(request);
});
process.stdin.on('end', () => child?.kill());
