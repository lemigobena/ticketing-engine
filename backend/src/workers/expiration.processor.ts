import { Processor, Process } from '@nestjs/bull';
import { Job } from 'bullmq';
import { PrismaService } from '../prisma.service';
import { RedisService } from '../redis/redis.service';
import { TicketingGateway } from '../websocket/ticketing.gateway';

@Processor('expiration')
export class ExpirationProcessor {
  constructor(
    private readonly prisma: PrismaService,
    private readonly redisService: RedisService,
    private readonly gateway: TicketingGateway,
  ) {}

  @Process('cleanup')
  async handleCleanup(job: Job<{ reservationId: string }>) {
    const { reservationId } = job.data;
    
    const reservation = await this.prisma.reservation.findUnique({
      where: { id: reservationId },
      include: { seat: true },
    });

    if (!reservation) return;

    // Only cleanup if still in PENDING state (mock logic)
    // In real app, check if order was completed
    
    await this.prisma.$transaction(async (tx) => {
      await tx.seat.update({
        where: { id: reservation.seatId },
        data: { status: 'AVAILABLE' },
      });
      
      await tx.reservation.delete({ where: { id: reservationId } });
    });

    await this.redisService.incrementInventory(reservation.seat.eventId);
    this.gateway.broadcastSeatUpdate(reservation.seat.eventId, reservation.seatId, 'AVAILABLE');
    
    console.log(`Cleaned up expired reservation: ${reservationId}`);
  }
}
