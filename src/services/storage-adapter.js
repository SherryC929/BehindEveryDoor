// Adapters may use asynchronous local or remote storage. No authentication is
// implied by visitorId. A future remote adapter implements these two methods.
export class StorageAdapter {
  async load() { throw new Error('load() is required'); }
  async save(_data) { throw new Error('save() is required'); }
}
