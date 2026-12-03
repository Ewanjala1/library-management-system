import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateBookingDto } from './dto/create-booking.dto';

@Injectable()
export class BookingsService {
  constructor(private readonly prisma: PrismaService) {}

  async getSpaces() {
    return this.prisma.space.findMany({
      orderBy: { name: 'asc' },
    });
  }

  async createBooking(userId: number, dto: CreateBookingDto) {
    if (dto.startTime >= dto.endTime) {
      throw new BadRequestException('End time must be after start time');
    }

    const space = await this.prisma.space.findUnique({
      where: { id: dto.spaceId },
    });
    if (!space) {
      throw new NotFoundException(`Space with ID ${dto.spaceId} not found`);
    }

    const overlap = await this.prisma.spaceBooking.findFirst({
      where: {
        spaceId: dto.spaceId,
        date: dto.date,
        AND: [
          { startTime: { lt: dto.endTime } },
          { endTime: { gt: dto.startTime } },
        ],
      },
    });

    if (overlap) {
      throw new ConflictException(
        `${space.name} is already booked from ${overlap.startTime} to ${overlap.endTime} on ${dto.date}`,
      );
    }

    return this.prisma.spaceBooking.create({
      data: {
        userId,
        spaceId: dto.spaceId,
        date: dto.date,
        startTime: dto.startTime,
        endTime: dto.endTime,
        purpose: dto.purpose?.trim() || null,
      },
      include: { space: true },
    });
  }

  async getMyBookings(userId: number) {
    return this.prisma.spaceBooking.findMany({
      where: { userId },
      orderBy: [{ date: 'asc' }, { startTime: 'asc' }],
      include: { space: true },
    });
  }

  async cancelBooking(userId: number, id: number) {
    const booking = await this.prisma.spaceBooking.findUnique({ where: { id } });
    if (!booking) {
      throw new NotFoundException(`Booking with ID ${id} not found`);
    }
    if (booking.userId !== userId) {
      throw new ForbiddenException('You can only cancel your own bookings');
    }

    return this.prisma.spaceBooking.delete({ where: { id } });
  }
}
