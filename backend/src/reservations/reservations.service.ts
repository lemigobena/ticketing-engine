import { Injectable, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma.service';
import { RedisService } from '../redis/redis.service';
import { LockService } from '../redis/lock.service';

@Injectable()
export class ReservationService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly redisService: RedisService,
    private readonly lockService: LockService,
  ) {}

  async reserveSeat(userId: string, eventId: string, seatId: string) {
    // 1. Acquire distributed lock for the seat
    const lockTtl = 600000; // 10 minutes
    const lockValue = await this.lockService.acquireLock(seatId, lockTtl);
    
    if (!lockValue) {
      throw new BadRequestException('Seat is currently being reserved by another user');
    }

    try {
      // 2. Atomic inventory check in Redis
      const availableCount = await this.redisService.decrementInventory(eventId);
      
      if (availableCount < 0) {
        await this.redisService.incrementInventory(eventId);
        throw new BadRequestException('No tickets available for this event');
      }

      // 3. Create temporary reservation in DB
      const expiresAt = new Date(Date.now() + lockTtl);
      
      const reservation = await this.prisma.$transaction(async (tx) => {
        const seat = await tx.seat.findUnique({ where: { id: seatId } });
        if (seat.status !== 'AVAILABLE') {
          throw new Error('Seat is no longer available');
        }

        await tx.seat.update({
          where: { id: seatId },
          data: { status: 'LOCKED' },
        });

        return await tx.reservation.create({
          data: {
            userId,
            seatId,
            expiresAt,
          },
        });
      });

      return { reservation, lockValue };
    } catch (error) {
      // Release lock on failure
      await this.lockService.releaseLock(seatId, lockValue);
      throw error;
    }
  }
}
