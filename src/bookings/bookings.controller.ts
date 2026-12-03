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
import { BookingsService } from './bookings.service';
import { CreateBookingDto } from './dto/create-booking.dto';

@Controller()
export class BookingsController {
  constructor(private readonly bookingsService: BookingsService) {}

  @Get('spaces')
  getSpaces() {
    return this.bookingsService.getSpaces();
  }

  @UseGuards(JwtAuthGuard)
  @Post('bookings')
  createBooking(@Req() req: Request, @Body() dto: CreateBookingDto) {
    const user = req.user as { id: number };
    return this.bookingsService.createBooking(user.id, dto);
  }

  @UseGuards(JwtAuthGuard)
  @Get('bookings')
  getMyBookings(@Req() req: Request) {
    const user = req.user as { id: number };
    return this.bookingsService.getMyBookings(user.id);
  }

  @UseGuards(JwtAuthGuard)
  @Delete('bookings/:id')
  cancelBooking(@Req() req: Request, @Param('id', ParseIntPipe) id: number) {
    const user = req.user as { id: number };
    return this.bookingsService.cancelBooking(user.id, id);
  }
}
