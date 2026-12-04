import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { BorrowStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateBorrowRequestDto } from './dto/create-borrow-request.dto';
import { UpdateBorrowRequestDto } from './dto/update-borrow-request.dto';
import { calculateFine, DEFAULT_FINE_RATE_PER_DAY } from './fine-calculator';

@Injectable()
export class BorrowRequestsService {
  constructor(private readonly prisma: PrismaService) {}

  async createFromReadingList(userId: number, dto: CreateBorrowRequestDto) {
    let targetBookIds = dto.bookIds;

    if (!targetBookIds || targetBookIds.length === 0) {
      const readingListItems = await this.prisma.readingListItem.findMany({
        where: { userId },
        select: { bookId: true },
      });
      targetBookIds = readingListItems.map((item) => item.bookId);
    }

    if (!targetBookIds || targetBookIds.length === 0) {
      throw new BadRequestException(
        'Reading list is empty. Add at least one book before submitting a borrow request.',
      );
    }

    const dueDate = dto.dueDate
      ? new Date(dto.dueDate)
      : new Date(Date.now() + 14 * 24 * 60 * 60 * 1000);

    return this.prisma.$transaction(async (tx) => {
      const created = [];

      for (const bookId of targetBookIds) {
        const book = await tx.book.findUnique({ where: { id: bookId } });
        if (!book) {
          throw new NotFoundException(`Book with ID ${bookId} not found`);
        }
        if (book.copiesAvailable <= 0) {
          throw new BadRequestException(
            `"${book.title}" currently has no available copies`,
          );
        }

        const request = await tx.borrowRequest.create({
          data: {
            userId,
            bookId,
            dueDate,
            status: BorrowStatus.PENDING,
            notes: dto.notes?.trim() || null,
          },
          include: {
            book: { include: { genre: true } },
            user: { select: { id: true, name: true, email: true, role: true } },
          },
        });
        created.push(request);
      }

      await tx.readingListItem.deleteMany({
        where: { userId, bookId: { in: targetBookIds } },
      });

      return created;
    });
  }

  async findForUser(userId: number) {
    return this.prisma.borrowRequest.findMany({
      where: { userId },
      orderBy: { requestedAt: 'desc' },
      include: {
        book: { include: { genre: true } },
      },
    });
  }

  async findAll(status?: BorrowStatus) {
    return this.prisma.borrowRequest.findMany({
      where: status ? { status } : undefined,
      orderBy: { requestedAt: 'desc' },
      include: {
        user: { select: { id: true, name: true, email: true, role: true } },
        book: { include: { genre: true } },
      },
    });
  }

  async updateStatus(id: number, dto: UpdateBorrowRequestDto) {
    const existing = await this.prisma.borrowRequest.findUnique({
      where: { id },
      include: { book: true },
    });

    if (!existing) {
      throw new NotFoundException(`Borrow request with ID ${id} not found`);
    }

    return this.prisma.$transaction(async (tx) => {
      const isCheckoutTransition =
        existing.status === BorrowStatus.PENDING &&
        (dto.status === BorrowStatus.APPROVED ||
          dto.status === BorrowStatus.BORROWED);

      if (isCheckoutTransition) {
        if (existing.book.copiesAvailable <= 0) {
          throw new BadRequestException(
            `No available copies left for "${existing.book.title}"`,
          );
        }
        await tx.book.update({
          where: { id: existing.bookId },
          data: { copiesAvailable: { decrement: 1 } },
        });
      }

      let returnDate = existing.returnDate;
      let fineAmount = existing.fineAmount;

      if (dto.status === BorrowStatus.RETURNED) {
        returnDate = dto.returnDate ? new Date(dto.returnDate) : new Date();
        const rate = dto.ratePerDay ?? DEFAULT_FINE_RATE_PER_DAY;
        fineAmount = calculateFine(existing.dueDate, returnDate, rate);

        if (
          existing.status === BorrowStatus.APPROVED ||
          existing.status === BorrowStatus.BORROWED
        ) {
          await tx.book.update({
            where: { id: existing.bookId },
            data: { copiesAvailable: { increment: 1 } },
          });
        }
      }

      return tx.borrowRequest.update({
        where: { id },
        data: {
          status: dto.status,
          returnDate,
          fineAmount,
        },
        include: {
          user: { select: { id: true, name: true, email: true, role: true } },
          book: { include: { genre: true } },
        },
      });
    });
  }
}
