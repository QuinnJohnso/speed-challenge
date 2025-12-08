export class GenericStringStorage {
  #map = new Map<string, string>();
  async getItem(key: string): Promise<string | null> {
    return this.#map.has(key) ? (this.#map.get(key) as string) : null;
  }
  async setItem(key: string, value: string): Promise<void> {
    this.#map.set(key, value);
  }
}

