import { Injectable, OnModuleDestroy } from '@nestjs/common';
import Redis from 'ioredis';

@Injectable()
export class RedisService implements OnModuleDestroy {
  private readonly client: Redis;

  constructor() {
    this.client = new Redis(process.env.REDIS_URL);
  }

  getClient(): Redis {
    return this.client;
  }

  async onModuleDestroy() {
    await this.client.quit();
  }

  // Atomic increment/decrement for inventory
  async decrementInventory(eventId: string): Promise<number> {
    return await this.client.decr(`event:${eventId}:inventory`);
  }

  async incrementInventory(eventId: string): Promise<number> {
    return await this.client.incr(`event:${eventId}:inventory`);
  }

  async setInventory(eventId: string, count: number): Promise<void> {
    await this.client.set(`event:${eventId}:inventory`, count);
  }
}
