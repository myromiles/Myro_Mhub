import { BaseResolver } from './base.js';

export class DirectResolver extends BaseResolver {
  supports(value) {
    try {
      const url = new URL(value);
      if (!['http:', 'https:'].includes(url.protocol)) return false;

      return /\.(m3u8|mp4|mpd)(?:$|[?#])/i.test(
        url.pathname + url.search
      );
    } catch {
      return false;
    }
  }

  async resolve(value) {
    if (!this.supports(value)) {
      throw new Error('Keine unterstützte direkte Medienquelle.');
    }

    return {
      url: value,
      format: /\.m3u8(?:$|[?#])/i.test(value)
        ? 'hls'
        : /\.mpd(?:$|[?#])/i.test(value)
          ? 'dash'
          : 'mp4'
    };
  }
}
