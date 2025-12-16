/**
 * In-Memory Storage - Fallback when Redis is unavailable
 * Provides same interface as Redis for seamless fallback
 */

interface StorageEntry {
  data: Record<string, string>;
  expiresAt?: number;
}

class MemoryStorage {
  private store: Map<string, StorageEntry> = new Map();
  private cleanupInterval: NodeJS.Timeout | null = null;

  constructor() {
    // Cleanup expired entries every minute
    this.cleanupInterval = setInterval(() => this.cleanup(), 60000);
  }

  private cleanup(): void {
    const now = Date.now();
    for (const [key, entry] of this.store.entries()) {
      if (entry.expiresAt && entry.expiresAt < now) {
        this.store.delete(key);
      }
    }
  }

  async hset(key: string, data: Record<string, string>): Promise<number> {
    const existing = this.store.get(key);
    if (existing) {
      existing.data = { ...existing.data, ...data };
      return Object.keys(data).length;
    }
    this.store.set(key, { data });
    return Object.keys(data).length;
  }

  async hgetall(key: string): Promise<Record<string, string>> {
    const entry = this.store.get(key);
    if (!entry) return {};

    // Check if expired
    if (entry.expiresAt && entry.expiresAt < Date.now()) {
      this.store.delete(key);
      return {};
    }

    return { ...entry.data };
  }

  async hget(key: string, field: string): Promise<string | null> {
    const data = await this.hgetall(key);
    return data[field] || null;
  }

  async del(key: string): Promise<number> {
    const existed = this.store.has(key);
    this.store.delete(key);
    return existed ? 1 : 0;
  }

  async expire(key: string, seconds: number): Promise<number> {
    const entry = this.store.get(key);
    if (!entry) return 0;
    entry.expiresAt = Date.now() + seconds * 1000;
    return 1;
  }

  async keys(pattern: string): Promise<string[]> {
    const regex = new RegExp('^' + pattern.replace(/\*/g, '.*') + '$');
    const result: string[] = [];
    const now = Date.now();

    for (const [key, entry] of this.store.entries()) {
      // Skip expired entries
      if (entry.expiresAt && entry.expiresAt < now) {
        this.store.delete(key);
        continue;
      }
      if (regex.test(key)) {
        result.push(key);
      }
    }
    return result;
  }

  async get(key: string): Promise<string | null> {
    const entry = this.store.get(key);
    if (!entry) return null;

    if (entry.expiresAt && entry.expiresAt < Date.now()) {
      this.store.delete(key);
      return null;
    }

    return entry.data['_value'] || null;
  }

  async set(key: string, value: string, mode?: string, duration?: number): Promise<'OK'> {
    const entry: StorageEntry = { data: { _value: value } };
    if (mode === 'EX' && duration) {
      entry.expiresAt = Date.now() + duration * 1000;
    }
    this.store.set(key, entry);
    return 'OK';
  }

  async incr(key: string): Promise<number> {
    const entry = this.store.get(key);
    const current = entry?.data['_value'] ? parseInt(entry.data['_value'], 10) : 0;
    const newValue = current + 1;
    await this.set(key, newValue.toString());
    return newValue;
  }

  async xadd(stream: string, id: string, ...fields: string[]): Promise<string> {
    // Simplified stream implementation - just store the latest entries
    const entry = this.store.get(stream) || { data: { entries: '[]' } };
    const entries = JSON.parse(entry.data.entries || '[]');

    const fieldObj: Record<string, string> = {};
    for (let i = 0; i < fields.length; i += 2) {
      fieldObj[fields[i]] = fields[i + 1];
    }

    const entryId = id === '*' ? `${Date.now()}-0` : id;
    entries.push({ id: entryId, fields: fieldObj });

    // Keep only last 1000 entries
    while (entries.length > 1000) {
      entries.shift();
    }

    entry.data.entries = JSON.stringify(entries);
    this.store.set(stream, entry);

    return entryId;
  }

  async xlen(stream: string): Promise<number> {
    const entry = this.store.get(stream);
    if (!entry) return 0;
    const entries = JSON.parse(entry.data.entries || '[]');
    return entries.length;
  }

  async xrange(stream: string, start: string, end: string, countArg?: string, count?: number): Promise<Array<[string, string[]]>> {
    const entry = this.store.get(stream);
    if (!entry) return [];

    const entries = JSON.parse(entry.data.entries || '[]');
    let result = entries;

    if (count) {
      result = entries.slice(-count);
    }

    return result.map((e: { id: string; fields: Record<string, string> }) => {
      const fieldArray: string[] = [];
      for (const [k, v] of Object.entries(e.fields)) {
        fieldArray.push(k, v as string);
      }
      return [e.id, fieldArray] as [string, string[]];
    });
  }

  async xrevrange(stream: string, end: string, start: string, countArg?: string, count?: number): Promise<Array<[string, string[]]>> {
    const entry = this.store.get(stream);
    if (!entry) return [];

    const entries = JSON.parse(entry.data.entries || '[]');
    let result = [...entries].reverse();

    if (countArg === 'COUNT' && count) {
      result = result.slice(0, count);
    }

    return result.map((e: { id: string; fields: Record<string, string> }) => {
      const fieldArray: string[] = [];
      for (const [k, v] of Object.entries(e.fields)) {
        fieldArray.push(k, v as string);
      }
      return [e.id, fieldArray] as [string, string[]];
    });
  }

  async setex(key: string, seconds: number, value: string): Promise<'OK'> {
    const entry: StorageEntry = {
      data: { _value: value },
      expiresAt: Date.now() + seconds * 1000
    };
    this.store.set(key, entry);
    return 'OK';
  }

  async xtrim(stream: string, strategy: string, approx: string, maxLen: number): Promise<number> {
    const entry = this.store.get(stream);
    if (!entry) return 0;

    const entries = JSON.parse(entry.data.entries || '[]');
    const trimmed = entries.length > maxLen ? entries.length - maxLen : 0;

    if (trimmed > 0) {
      entry.data.entries = JSON.stringify(entries.slice(-maxLen));
      this.store.set(stream, entry);
    }

    return trimmed;
  }

  async xread(...args: (string | number)[]): Promise<Array<[string, Array<[string, string[]]>]> | null> {
    // Simple implementation - just return recent entries
    // In real Redis, XREAD blocks and waits for new entries
    const streamsIdx = args.findIndex(a => a === 'STREAMS');
    if (streamsIdx === -1) return null;

    const stream = args[streamsIdx + 1] as string;
    const entry = this.store.get(stream);
    if (!entry) return null;

    const entries = JSON.parse(entry.data.entries || '[]');
    if (entries.length === 0) return null;

    const result = entries.slice(-5).map((e: { id: string; fields: Record<string, string> }) => {
      const fieldArray: string[] = [];
      for (const [k, v] of Object.entries(e.fields)) {
        fieldArray.push(k, v as string);
      }
      return [e.id, fieldArray] as [string, string[]];
    });

    return [[stream, result]];
  }

  async sadd(key: string, ...members: string[]): Promise<number> {
    const entry = this.store.get(key) || { data: { _set: '[]' } };
    const set = new Set<string>(JSON.parse(entry.data._set || '[]'));
    let added = 0;

    for (const member of members) {
      if (!set.has(member)) {
        set.add(member);
        added++;
      }
    }

    entry.data._set = JSON.stringify([...set]);
    this.store.set(key, entry);
    return added;
  }

  async smembers(key: string): Promise<string[]> {
    const entry = this.store.get(key);
    if (!entry) return [];
    return JSON.parse(entry.data._set || '[]');
  }

  async scard(key: string): Promise<number> {
    const members = await this.smembers(key);
    return members.length;
  }

  async zincrby(key: string, increment: number, member: string): Promise<string> {
    const entry = this.store.get(key) || { data: { _zset: '{}' } };
    const zset: Record<string, number> = JSON.parse(entry.data._zset || '{}');

    zset[member] = (zset[member] || 0) + increment;
    entry.data._zset = JSON.stringify(zset);
    this.store.set(key, entry);

    return zset[member].toString();
  }

  async zrevrange(key: string, start: number, stop: number, withScores?: string): Promise<string[]> {
    const entry = this.store.get(key);
    if (!entry) return [];

    const zset: Record<string, number> = JSON.parse(entry.data._zset || '{}');
    const sorted = Object.entries(zset)
      .sort((a, b) => b[1] - a[1])
      .slice(start, stop === -1 ? undefined : stop + 1);

    const result: string[] = [];
    for (const [member, score] of sorted) {
      result.push(member);
      if (withScores === 'WITHSCORES') {
        result.push(score.toString());
      }
    }

    return result;
  }

  async ping(): Promise<string> {
    return 'PONG';
  }

  async incrby(key: string, increment: number): Promise<number> {
    const entry = this.store.get(key);
    const current = entry?.data['_value'] ? parseInt(entry.data['_value'], 10) : 0;
    const newValue = current + increment;
    await this.set(key, newValue.toString());
    return newValue;
  }

  async memory(cmd: string, key: string): Promise<number | null> {
    // Simulate memory usage - return approximate size
    const entry = this.store.get(key);
    if (!entry) return null;
    return JSON.stringify(entry.data).length;
  }

  async quit(): Promise<void> {
    if (this.cleanupInterval) {
      clearInterval(this.cleanupInterval);
    }
    this.store.clear();
  }

  // Event handlers (no-op for memory storage)
  on(event: string, callback: (...args: unknown[]) => void): void {
    if (event === 'connect' || event === 'ready') {
      // Immediately trigger connect/ready for memory storage
      setTimeout(callback, 0);
    }
  }
}

// Use globalThis to ensure singleton across all modules and hot reloads
declare global {
  // eslint-disable-next-line no-var
  var __memoryStorage: MemoryStorage | undefined;
}

export function getMemoryStorage(): MemoryStorage {
  if (!globalThis.__memoryStorage) {
    globalThis.__memoryStorage = new MemoryStorage();
    console.log('[MemoryStorage] Initialized global in-memory fallback storage');
  }
  return globalThis.__memoryStorage;
}

export function clearMemoryStorage(): void {
  if (globalThis.__memoryStorage) {
    globalThis.__memoryStorage.quit();
    globalThis.__memoryStorage = undefined;
  }
}
