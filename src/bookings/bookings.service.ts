import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { BookingStatus, Role } from '@prisma/client';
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

    const conflict = await this.prisma.booking.findFirst({
      where: {
        spaceId: dto.spaceId,
        date: dto.date,
        status: { not: BookingStatus.CANCELLED },
        AND: [
          { startTime: { lt: dto.endTime } },
          { endTime: { gt: dto.startTime } },
        ],
      },
    });

    if (conflict) {
      throw new ConflictException(
        `${space.name} is already booked from ${conflict.startTime} to ${conflict.endTime} on ${dto.date}`,
      );
    }

    return this.prisma.booking.create({
      data: {
        userId,
        spaceId: dto.spaceId,
        date: dto.date,
        startTime: dto.startTime,
        endTime: dto.endTime,
        purpose: dto.purpose?.trim() || null,
        status: BookingStatus.CONFIRMED,
      },
      include: {
        space: true,
        user: { select: { id: true, name: true, email: true, role: true } },
      },
    });
  }

  async getMyBookings(userId: number) {
    return this.prisma.booking.findMany({
      where: { userId },
      orderBy: [{ date: 'asc' }, { startTime: 'asc' }],
      include: { space: true },
    });
  }

  async findAll(status?: BookingStatus) {
    return this.prisma.booking.findMany({
      where: status ? { status } : undefined,
      orderBy: [{ date: 'asc' }, { startTime: 'asc' }],
      include: {
        space: true,
        user: { select: { id: true, name: true, email: true, role: true } },
      },
    });
  }

  async cancelBooking(userId: number, role: Role | string, id: number) {
    const booking = await this.prisma.booking.findUnique({ where: { id } });
    if (!booking) {
      throw new NotFoundException(`Booking with ID ${id} not found`);
    }
    if (booking.userId !== userId && role !== Role.LIBRARIAN) {
      throw new ForbiddenException('You can only cancel your own bookings');
    }

    return this.prisma.booking.update({
      where: { id },
      data: { status: BookingStatus.CANCELLED },
      include: {
        space: true,
        user: { select: { id: true, name: true, email: true, role: true } },
      },
    });
  }
}
