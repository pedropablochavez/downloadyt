import assert from 'node:assert/strict';
import { test } from 'node:test';
import { decode, encode } from '../host/messaging.js';
import { downloadArgs, parseProgress, parseQualities } from '../host/ytdlp.js';

const videoId = 'aqz-KE-bpKQ';

test('messages survive a round trip and wait for missing bytes', () => {
  const message = { title: 'canción' };
  const encoded = encode(message);
  assert.deepEqual(decode(encoded), message);
  assert.equal(decode(encoded.subarray(0, 2)), null);
  assert.equal(decode(encoded.subarray(0, -1)), null);
});

test('qualities are unique, sorted and named by YouTube tier', () => {
  const formats = [
    { vcodec: 'none', format_note: 'medium' },
    { vcodec: 'avc1', height: 360, fps: 30, format_note: '360p' },
    { vcodec: 'avc1', height: 800, fps: 24, format_note: '1080p' },
    { vcodec: 'vp9', height: 800, fps: 24 },
    { vcodec: 'vp9', height: 2160, fps: 60, format_note: '2160p60' },
  ];
  assert.deepEqual(parseQualities({ formats }), [
    { value: 2160, label: '2160p60' },
    { value: 800, label: '1080p' },
    { value: 360, label: '360p' },
  ]);
});

test('download requests are validated', () => {
  const valid = { videoId, format: 'mp4', quality: 1080 };
  assert.ok(downloadArgs(valid, 'out').includes('--remux-video'));
  assert.throws(() => downloadArgs({ ...valid, videoId: '--exec=calc' }, 'out'));
  assert.throws(() => downloadArgs({ ...valid, quality: '1080]' }, 'out'));
  assert.throws(() => downloadArgs({ ...valid, format: 'mp3', quality: 999 }, 'out'));
});

test('progress lines are parsed by phase', () => {
  assert.deepEqual(parseProgress('dyt|vp9| 42.7%'), { type: 'progress', phase: 'video', percent: 42 });
  assert.deepEqual(parseProgress('dyt|none|100.0%'), { type: 'progress', phase: 'audio', percent: 100 });
  assert.deepEqual(parseProgress('dyt||'), { type: 'progress', phase: 'process' });
  assert.equal(parseProgress('otra cosa'), null);
});
