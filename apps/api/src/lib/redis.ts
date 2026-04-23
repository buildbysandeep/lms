import { env } from "../env.js";

type RedisCommand = string | number;

class UpstashRestClient {
  constructor(private readonly url: string, private readonly token: string) {}

  private async exec<T = unknown>(...command: RedisCommand[]): Promise<T> {
    const response = await fetch(this.url, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${this.token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(command),
    });

    if (!response.ok) {
      const text = await response.text();
      throw new Error(`Upstash error: ${response.status} ${text}`);
    }

    const json = (await response.json()) as { result: T; error?: string };
    if (json.error) {
      throw new Error(`Upstash error: ${json.error}`);
    }
    return json.result;
  }

  async get<T = string>(key: string): Promise<T | null> {
    const value = await this.exec<string | null>("GET", key);
    if (value === null) return null;
    try {
      return JSON.parse(value) as T;
    } catch {
      return value as unknown as T;
    }
  }

  async set(key: string, value: unknown, ttlSeconds?: number): Promise<void> {
    const serialized = typeof value === "string" ? value : JSON.stringify(value);
    if (ttlSeconds) {
      await this.exec("SET", key, serialized, "EX", ttlSeconds);
    } else {
      await this.exec("SET", key, serialized);
    }
  }

  async del(key: string): Promise<void> {
    await this.exec("DEL", key);
  }

  async incr(key: string): Promise<number> {
    return this.exec<number>("INCR", key);
  }

  async expire(key: string, ttlSeconds: number): Promise<void> {
    await this.exec("EXPIRE", key, ttlSeconds);
  }
}

class NoopRedis {
  async get<T>(_key: string): Promise<T | null> {
    return null;
  }
  async set(_key: string, _value: unknown, _ttl?: number): Promise<void> {}
  async del(_key: string): Promise<void> {}
  async incr(_key: string): Promise<number> {
    return 0;
  }
  async expire(_key: string, _ttl: number): Promise<void> {}
}

export type RedisClient = UpstashRestClient | NoopRedis;

export const redis: RedisClient =
  env.REDIS_REST_URL && env.REDIS_REST_TOKEN
    ? new UpstashRestClient(env.REDIS_REST_URL, env.REDIS_REST_TOKEN)
    : new NoopRedis();
