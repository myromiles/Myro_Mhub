/**
 * MyroVooTV playlist normalization.
 * One visible channel per logical station. Alternative URLs stay attached
 * and are ordered by device-tested playability. Only confirmed streams qualify.
 */
const clean = value => String(value ?? '').replace(/\\s+/g, ' ').trim();

export function normalizeChannelName(value = '') {
  return clean(value).normalize('NFD').replace(/[\\u0300-\\u036f]/g, '')
    .toLowerCase().replace(/\\b(hd|uhd|4k|full ?hd|sd|fhd|hevc|h265|h264)\\b/g, ' ')
    .replace(/[^a-z0-9]+/g, ' ').trim().replace(/\\s+/g, ' ');
}

function supports(stream, capabilities = {}) {
  if (stream.playable !== true) return false;
  const protocol = clean(stream.protocol || stream.type).toLowerCase();
  const codec = clean(stream.videoCodec || stream.codec).toLowerCase();
  const protocols = capabilities.protocols;
  const codecs = capabilities.videoCodecs;
  if (protocol && Array.isArray(protocols) && protocols.length &&
      !protocols.map(x => String(x).toLowerCase()).includes(protocol)) return false;
  if (codec && Array.isArray(codecs) && codecs.length &&
      !codecs.map(x => String(x).toLowerCase()).includes(codec)) return false;
  const maxHeight = Number(capabilities.maxHeight || 0);
  const height = Number(stream.height || stream.resolutionHeight || 0);
  if (maxHeight > 0 && height > maxHeight) return false;
  return true;
}

function qualityScore(stream) {
  return Number(stream.height || stream.resolutionHeight || 0) * 100000 +
    Number(stream.bitrate || 0);
}

export function buildChannelPlaylist(streams = [], capabilities = {}) {
  const groups = new Map();
  for (const raw of streams) {
    const name = clean(raw.channelName || raw.name || raw.title);
    const url = clean(raw.url || raw.streamUrl);
    if (!name || !url) continue;
    const key = clean(raw.channelId || raw.tvgId) || normalizeChannelName(name);
    if (!key) continue;
    if (!groups.has(key)) groups.set(key, {
      id: key,
      name: clean(raw.displayName || name).replace(/\\s+(HD|UHD|4K|SD)$/i, ''),
      logo: clean(raw.logo || raw.tvgLogo),
      category: clean(raw.category || raw.groupTitle || 'Sonstige'),
      sources: new Map()
    });
    const group = groups.get(key);
    if (!group.logo) group.logo = clean(raw.logo || raw.tvgLogo);
    const sourceKey = url.toLowerCase();
    const previous = group.sources.get(sourceKey);
    const candidate = {
      url, provider: clean(raw.provider || 'Vavoo'),
      protocol: clean(raw.protocol || raw.type),
      videoCodec: clean(raw.videoCodec || raw.codec),
      height: Number(raw.height || raw.resolutionHeight || 0),
      bitrate: Number(raw.bitrate || 0), playable: raw.playable === true,
      lastCheckedAt: raw.lastCheckedAt || null
    };
    if (!previous || qualityScore(candidate) > qualityScore(previous)) {
      group.sources.set(sourceKey, candidate);
    }
  }
  return [...groups.values()].map(group => {
    const sources = [...group.sources.values()].filter(source => supports(source, capabilities))
      .sort((a, b) => qualityScore(b) - qualityScore(a));
    if (!sources.length) return null;
    return { id: group.id, name: group.name, logo: group.logo || null,
      category: group.category, sources };
  }).filter(Boolean).sort((a, b) => a.name.localeCompare(b.name, 'de'));
}
