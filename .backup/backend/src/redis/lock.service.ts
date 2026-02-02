import { Injectable } from '@nestjs/common';
import { RedisService } from './redis.service';
import { v4 as uuidv4 } from 'uuid';

@Injectable()
export class LockService {
  constructor(private readonly redisService: RedisService) {}

  async acquireLock(resource: string, ttl: number): Promise<string | null> {
    const lockValue = uuidv4();
    const redis = this.redisService.getClient();
    
    // NX: Set only if key does not exist
    // PX: Set expiry in milliseconds
    const result = await redis.set(`lock:${resource}`, lockValue, 'PX', ttl, 'NX');
    
    return result === 'OK' ? lockValue : null;
  }

  async releaseLock(resource: string, lockValue: string): Promise<boolean> {
    const redis = this.redisService.getClient();
    const script = `
      if redis.call("get", KEYS[1]) == ARGV[1] then
        return redis.call("del", KEYS[1])
      else
        return 0
      end
    `;
    
    const result = await redis.eval(script, 1, `lock:${resource}`, lockValue);
    return result === 1;
  }
}
