/** Contract for every source adapter. IDs are namespaced to avoid collisions. */
export class SourceProvider {
  constructor(config) { this.config = config; }
  async home() { throw new Error('home() not implemented'); }
  async catalog(_catalogId, _options = {}) { throw new Error('catalog() not implemented'); }
  async item(_id, _type) { throw new Error('item() not implemented'); }
  async sources(_id, _type) { throw new Error('sources() not implemented'); }
}
