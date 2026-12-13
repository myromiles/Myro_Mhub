/**
 * Gemeinsame Schnittstelle für alle Hoster-Resolver.
 * Ein Resolver darf nur frei zugängliche, direkt abspielbare
 * Medienquellen zurückgeben.
 */
export class BaseResolver {
  constructor(options = {}) {
    this.options = options;
  }

  supports(_url) {
    return false;
  }

  async resolve(_url) {
    throw new Error('resolve() nicht implementiert');
  }
}
