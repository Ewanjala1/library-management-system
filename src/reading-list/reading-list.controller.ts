import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { Request } from 'express';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { AddReadingListItemDto } from './dto/add-reading-list-item.dto';
import { MergeReadingListDto } from './dto/merge-reading-list.dto';
import { ReadingListService } from './reading-list.service';

@Controller('reading-list')
@UseGuards(JwtAuthGuard)
export class ReadingListController {
  constructor(private readonly readingListService: ReadingListService) {}

  @Get()
  getForUser(@Req() req: Request) {
    const user = req.user as { id: number };
    return this.readingListService.getForUser(user.id);
  }

  @Post()
  addBook(@Req() req: Request, @Body() dto: AddReadingListItemDto) {
    const user = req.user as { id: number };
    return this.readingListService.addBook(user.id, dto.bookId);
  }

  @Post('merge')
  mergeBooks(@Req() req: Request, @Body() dto: MergeReadingListDto) {
    const user = req.user as { id: number };
    return this.readingListService.mergeBooks(user.id, dto.bookIds);
  }

  @Delete(':bookId')
  removeBook(
    @Req() req: Request,
    @Param('bookId', ParseIntPipe) bookId: number,
  ) {
    const user = req.user as { id: number };
    return this.readingListService.removeBook(user.id, bookId);
  }

  @Delete()
  clearList(@Req() req: Request) {
    const user = req.user as { id: number };
    return this.readingListService.clearList(user.id);
  }
}
