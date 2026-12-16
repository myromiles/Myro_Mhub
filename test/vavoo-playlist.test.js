import test from 'node:test';
import assert from 'node:assert/strict';
import { buildChannelPlaylist, normalizeChannelName } from '../src/live/vavoo-playlist.js';

test('normalizes channel names independent of quality labels', () => {
  assert.equal(normalizeChannelName('Das Erste HD'), normalizeChannelName('Das Erste'));
  assert.equal(normalizeChannelName('ZDF UHD'), normalizeChannelName('ZDF'));
});

test('shows a station once and keeps only device-playable variants', () => {
  const playlist = buildChannelPlaylist([
    { name: 'Das Erste HD', channelId: 'ard.de', url: 'https://one.test/hd.m3u8', height: 1080, playable: true, protocol: 'hls' },
    { name: 'ARD', channelId: 'ard.de', url: 'https://two.test/stream.m3u8', height: 720, playable: true, protocol: 'hls' },
    { name: 'Das Erste SD', channelId: 'ard.de', url: 'https://three.test/sd.m3u8', height: 576, playable: false, protocol: 'hls' },
    { name: 'ZDF HD', channelId: 'zdf.de', url: 'https://zdf.test/live.m3u8', height: 1080, playable: false, protocol: 'hls' }
  ], { protocols: ['hls'], maxHeight: 1080 });
  assert.equal(playlist.length, 1);
  assert.equal(playlist[0].name, 'Das Erste');
  assert.equal(playlist[0].sources.length, 2);
  assert.equal(playlist[0].sources[0].height, 1080);
});

test('filters streams unsupported by the device', () => {
  const playlist = buildChannelPlaylist([
    { name: 'ARD', url: 'https://a.test/live.m3u8', playable: true, protocol: 'hls', videoCodec: 'h265', height: 2160 }
  ], { protocols: ['hls'], videoCodecs: ['h264'], maxHeight: 1080 });
  assert.equal(playlist.length, 0);
});

test('deduplicates identical stream URLs', () => {
  const playlist = buildChannelPlaylist([
    { name: 'ARD', url: 'https://a.test/live.m3u8', playable: true, height: 720 },
    { name: 'ARD HD', url: 'https://a.test/live.m3u8', playable: true, height: 1080 }
  ]);
  assert.equal(playlist.length, 1);
  assert.equal(playlist[0].sources.length, 1);
});
