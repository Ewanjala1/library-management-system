import { BadRequestException, ConflictException } from '@nestjs/common';
import { BookingStatus, Role } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateBookingDto } from './dto/create-booking.dto';
import { BookingsService } from './bookings.service';

describe('BookingsService.createBooking', () => {
  let prisma: PrismaService;
  let service: BookingsService;

  const space = {
    id: 1,
    name: 'Quiet Study Room A',
    capacity: 4,
    location: null,
    description: null,
  };
  const dto: CreateBookingDto = {
    spaceId: 1,
    date: '2026-12-10',
    startTime: '10:00',
    endTime: '11:00',
    purpose: '  Study group  ',
  };

  beforeEach(() => {
    prisma = new PrismaService();
    service = new BookingsService(prisma);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('rejects invalid time ranges before querying the database', async () => {
    const findSpace = jest.spyOn(prisma.space, 'findUnique');

    await expect(
      service.createBooking(10, { ...dto, startTime: '11:00' }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(findSpace).not.toHaveBeenCalled();
  });

  it('rejects a time range that overlaps an active booking', async () => {
    jest.spyOn(prisma.space, 'findUnique').mockResolvedValue(space);
    jest.spyOn(prisma.booking, 'findFirst').mockResolvedValue({
      id: 42,
      date: dto.date,
      startTime: '10:30',
      endTime: '11:30',
      purpose: null,
      status: BookingStatus.CONFIRMED,
      createdAt: new Date('2026-12-01T00:00:00.000Z'),
      userId: 9,
      spaceId: dto.spaceId,
    });
    const createBooking = jest.spyOn(prisma.booking, 'create');

    await expect(service.createBooking(10, dto)).rejects.toBeInstanceOf(
      ConflictException,
    );
    expect(createBooking).not.toHaveBeenCalled();
  });

  it('allows an adjacent slot and trims the optional purpose', async () => {
    jest.spyOn(prisma.space, 'findUnique').mockResolvedValue(space);
    jest.spyOn(prisma.booking, 'findFirst').mockResolvedValue(null);
    jest.spyOn(prisma.booking, 'create').mockResolvedValue({
      id: 43,
      date: dto.date,
      startTime: dto.startTime,
      endTime: dto.endTime,
      purpose: 'Study group',
      status: BookingStatus.CONFIRMED,
      createdAt: new Date('2026-12-01T00:00:00.000Z'),
      userId: 10,
      spaceId: dto.spaceId,
      space,
      user: {
        id: 10,
        name: 'Patron',
        email: 'patron@example.com',
        role: Role.PATRON,
      },
    });

    await service.createBooking(10, dto);

    expect(prisma.booking.findFirst).toHaveBeenCalledWith({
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
    expect(prisma.booking.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          purpose: 'Study group',
          status: BookingStatus.CONFIRMED,
        }),
      }),
    );
  });
});
