import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class ReadingListService {
  constructor(private readonly prisma: PrismaService) {}

  async getForUser(userId: number) {
    const items = await this.prisma.readingListItem.findMany({
      where: { userId },
      orderBy: { createdAt: 'asc' },
      include: {
        book: {
          include: { genre: true },
        },
      },
    });
    return items.map((item) => item.book);
  }

  async addBook(userId: number, bookId: number) {
    const book = await this.prisma.book.findUnique({ where: { id: bookId } });
    if (!book) {
      throw new NotFoundException(`Book with ID ${bookId} not found`);
    }

    await this.prisma.readingListItem.upsert({
      where: { userId_bookId: { userId, bookId } },
      update: {},
      create: { userId, bookId },
    });

    return this.getForUser(userId);
  }

  async removeBook(userId: number, bookId: number) {
    await this.prisma.readingListItem.deleteMany({
      where: { userId, bookId },
    });
    return this.getForUser(userId);
  }

  async clearList(userId: number) {
    await this.prisma.readingListItem.deleteMany({
      where: { userId },
    });
    return [];
  }

  async mergeBooks(userId: number, bookIds: number[]) {
    if (bookIds.length > 0) {
      const existingBooks = await this.prisma.book.findMany({
        where: { id: { in: bookIds } },
        select: { id: true },
      });
      const validIds = existingBooks.map((b) => b.id);

      for (const bookId of validIds) {
        await this.prisma.readingListItem.upsert({
          where: { userId_bookId: { userId, bookId } },
          update: {},
          create: { userId, bookId },
        });
      }
    }

    return this.getForUser(userId);
  }
}
