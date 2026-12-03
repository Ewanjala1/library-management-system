import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { Request } from 'express';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { BorrowService } from './borrow.service';
import { CreateBorrowDto } from './dto/create-borrow.dto';

@Controller('borrow')
@UseGuards(JwtAuthGuard)
export class BorrowController {
  constructor(private readonly borrowService: BorrowService) {}

  @Post()
  borrowBooks(@Req() req: Request, @Body() dto: CreateBorrowDto) {
    const user = req.user as { id: number };
    return this.borrowService.borrowBooks(user.id, dto.bookIds);
  }

  @Get()
  getMyBorrows(@Req() req: Request) {
    const user = req.user as { id: number };
    return this.borrowService.getMyBorrows(user.id);
  }

  @Patch(':id/return')
  returnBook(
    @Req() req: Request,
    @Param('id', ParseIntPipe) id: number,
  ) {
    const user = req.user as { id: number };
    return this.borrowService.returnBook(user.id, id);
  }
}
