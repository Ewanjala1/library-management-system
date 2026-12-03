import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { BorrowStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class BorrowService {
  constructor(private readonly prisma: PrismaService) {}

  async borrowBooks(userId: number, bookIds: number[]) {
    return this.prisma.$transaction(async (tx) => {
      const dueAt = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000);
      const records = [];

      for (const bookId of bookIds) {
        const book = await tx.book.findUnique({ where: { id: bookId } });
        if (!book) {
          throw new NotFoundException(`Book with ID ${bookId} not found`);
        }
        if (book.copiesAvailable <= 0) {
          throw new BadRequestException(`"${book.title}" has no copies available`);
        }

        await tx.book.update({
          where: { id: bookId },
          data: { copiesAvailable: { decrement: 1 } },
        });

        const record = await tx.borrowRecord.create({
          data: { userId, bookId, dueAt },
          include: { book: { include: { genre: true } } },
        });
        records.push(record);
      }

      await tx.readingListItem.deleteMany({
        where: { userId, bookId: { in: bookIds } },
      });

      return records;
    });
  }

  async getMyBorrows(userId: number) {
    return this.prisma.borrowRecord.findMany({
      where: { userId },
      orderBy: { borrowedAt: 'desc' },
      include: {
        book: {
          include: { genre: true },
        },
      },
    });
  }

  async returnBook(userId: number, recordId: number) {
    return this.prisma.$transaction(async (tx) => {
      const record = await tx.borrowRecord.findUnique({
        where: { id: recordId },
      });

      if (!record || record.userId !== userId) {
        throw new NotFoundException(`Borrow record ${recordId} not found`);
      }

      if (record.status === BorrowStatus.RETURNED) {
        throw new BadRequestException('Book has already been returned');
      }

      await tx.book.update({
        where: { id: record.bookId },
        data: { copiesAvailable: { increment: 1 } },
      });

      return tx.borrowRecord.update({
        where: { id: recordId },
        data: { status: BorrowStatus.RETURNED, returnedAt: new Date() },
        include: { book: { include: { genre: true } } },
      });
    });
  }
}
