import * as cheerio from 'cheerio';
import { SourceProvider } from './base.js';

const UA = 'Mozilla/5.0 (compatible; mHub-Filmpalast-Addon/0.1)';
const clean = (s = '') => String(s).replace(/\s+/g, ' ').trim();
const absolute = (base, href) => { if (!href) return ''; try { return new URL(href, base).href; } catch { return ''; } };
const idFromHref = href => { try { return new URL(href).pathname.split('/').filter(Boolean).at(-1) || ''; } catch { return ''; } };

export class FilmpalastProvider extends SourceProvider {
  constructor(config) { super(config); this.base = config.baseUrl.endsWith('/') ? config.baseUrl : `${config.baseUrl}/`; }

  async document(pathOrUrl) {
    const url = /^https?:\/\//i.test(pathOrUrl) ? pathOrUrl : new URL(pathOrUrl, this.base).href;
    const response = await fetch(url, { headers: { 'user-agent': UA, 'accept-language': 'de-DE,de;q=0.9' }, signal: AbortSignal.timeout(20000) });
    if (!response.ok) throw new Error(`Filmpalast antwortete mit HTTP ${response.status}`);
    return { $: cheerio.load(await response.text()), url };
  }

  parseCards($, selector, type) {
    const cards = $(selector).map((_, el) => {
      const card = $(el); const a = card.find('h2 a').first();
      const href = absolute(this.base, a.attr('href') || '');
      const name = clean(a.text());
      if (!href || !name) return null;
      const poster = absolute(this.base, card.find('a img').first().attr('src') || '');
      const text = clean(card.text());
      const year = text.match(/\b(19|20)\d{2}\b/)?.[0];
      const quality = text.match(/\b(HD|SD|CAM|TS|HDRip)\b/i)?.[0];
      return { id: `fp:${idFromHref(href)}`, name, type, ids: {}, ...(poster ? { images: { poster } } : {}), ...(year ? { year: Number(year) } : {}), ...(quality ? { tags: [quality] } : {}), _sourcePage: href };
    }).get().filter(Boolean);

    if (type !== 'series') return cards;

    const grouped = new Map();
    for (const card of cards) {
      const slug = card.id.replace(/^fp:/, '');
      const seriesSlug = slug.replace(/-s\d{1,2}(?:e\d{1,2})?$/i, '');
      const seriesName = card.name.replace(/\s+S\d{1,2}(?:E\d{1,2})?$/i, '').trim();
      const key = seriesSlug || slug;

      if (!grouped.has(key)) {
        grouped.set(key, {
          ...card,
          id: `fp:${slug}`,
          name: seriesName || card.name
        });
      }
    }
    return [...grouped.values()];
  }

  async home() {
    const { $ } = await this.document('movies/new/page/1');
    const featured = $('div.headerslider ul#sliderDla li').map((_, el) => {
      const li = $(el); const href = absolute(this.base, li.find('a.moviSliderPlay').attr('href') || '');
      const name = clean(li.find('span.title.rb').text());
      if (!href || !name) return null;
      const poster = absolute(this.base, li.find('a img').attr('src') || '');
      return { id: `fp:${idFromHref(href)}`, name, type: 'video', description: clean(li.find('div.moviedescription').text()), ...(poster ? { images: { poster } } : {}), _sourcePage: href };
    }).get().filter(Boolean);
    const movies = this.parseCards($, 'div#content article', 'video');
    const showsDoc = await this.document('serien/view/page/1');
    const shows = this.parseCards(showsDoc.$, 'div#content article', 'series');
    return { featured, movies, shows };
  }

  async catalog(catalogId, { search = '', page = 1 } = {}) {
    let path;
    if (search) path = `search/title/${encodeURIComponent(search)}${page > 1 ? `/${page}` : ''}`;
    else if (catalogId === 'movies') path = `movies/new/page/${page}`;
    else if (catalogId === 'series') path = `serien/view/page/${page}`;
    else if (catalogId.startsWith('genre-')) path = `search/genre/${encodeURIComponent(catalogId.slice(6))}/${page}`;
    else if (catalogId === 'featured') return (await this.home()).featured;
    else throw new Error(`Unbekannter Filmpalast-Katalog: ${catalogId}`);
    const { $ } = await this.document(path);
    const type = catalogId === 'series' ? 'series' : 'video';
    return this.parseCards($, 'div#content article', type);
  }

  async item(id, type = 'video') {
    const rawId = id.replace(/^fp:/, '');
    const { $ } = await this.document(`stream/${encodeURIComponent(rawId)}`);
    const pageName = clean($('h2').first().text());
    const name = type === 'series'
      ? pageName.replace(/\s+S\d{1,2}(?:E\d{1,2})?$/i, '').trim()
      : pageName;
    if (!name) throw new Error(`Titel nicht gefunden: ${id}`);
    const poster = absolute(this.base, $('img.cover2').attr('src') || '');
    const description = clean($('span[itemprop="description"]').text());
    const rating = Number($('div#star-rate').attr('data-rating')) || undefined;
    const detailRows = $('ul#detail-content-list > li');
    const linksFor = pattern => detailRows.filter((_, li) => pattern.test(clean($(li).find('p').first().text()))).find('a').map((_, a) => clean($(a).text())).get();
    const genres = linksFor(/Kategorien|Genre/i);
    const people = pattern => linksFor(pattern).map(name => ({ name }));
    const result = { id, name, type, description, ...(poster ? { images: { poster } } : {}), ...(rating ? { ratings: { filmpalast: rating } } : {}), ...(genres.length ? { genres } : {}), director: people(/Regie/i), cast: people(/Schauspieler/i) };
    if (type === 'series') {
      const seasons = [];
      $('div#staffelWrapper div.staffelWrapperLoop').each((index, block) => {
        const episodes = $(block).find('ul.staffelEpisodenList li a.getStaffelStream').map((epIndex, a) => ({ id: `fp:${idFromHref(absolute(this.base, $(a).attr('href') || ''))}`, name: clean($(a).text()).match(/^.*?\bS\d{1,2}E\d{1,2}\b/i)?.[0] || `Episode ${epIndex + 1}`, type: 'video', season: index + 1, episode: epIndex + 1 })).get();
        seasons.push({ id: `season-${index + 1}`, name: `Staffel ${index + 1}`, type: 'video', season: index + 1, items: episodes });
      });
      result.children = seasons.flatMap(s => s.items);
      result['x-filmpalast-seasons'] = seasons.map(({ items, ...s }) => ({ ...s, episodeCount: items.length }));
    }
    return result;
  }

  async sources(id) {
    const rawId = id.replace(/^fp:/, '');
    const { $ } = await this.document(`stream/${encodeURIComponent(rawId)}`);
    const sources = [];
    $('ul.currentStreamLinks').each((_, block) => {
      const name = clean($(block).find('li.hostBg p.hostName').first().text()) || 'Unbekannter Hoster';
      let link = $(block).find('a[href]').first();
      if (!link.length) link = $(block).find('a[data-player-url]').first();
      const href = link.attr('href') || link.attr('data-player-url') || '';
      const url = absolute(this.base, href);
      if (url) sources.push({ url, kind: 'website', name });
    });
    return sources;
  }
}
