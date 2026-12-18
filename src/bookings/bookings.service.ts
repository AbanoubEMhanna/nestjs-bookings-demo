import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma.service';
import { CreateBookingDto, ListBookingsDto, UpdateBookingDto } from './bookings.dto';

@Injectable()
export class BookingsService {
  constructor(private readonly prisma: PrismaService) {}

  create(dto: CreateBookingDto) {
    return this.prisma.booking.create({ data: dto }).catch(toHttpError);
  }

  async list({ room, page, limit }: ListBookingsDto) {
    const where = { room };
    const [data, total] = await this.prisma.$transaction([
      this.prisma.booking.findMany({
        where,
        orderBy: [{ startsAt: 'asc' }, { id: 'asc' }],
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.booking.count({ where }),
    ]);
    return { data, total, page, limit };
  }

  findOne(id: string) {
    return this.prisma.booking.findUniqueOrThrow({ where: { id } }).catch(toHttpError);
  }

  update(id: string, dto: UpdateBookingDto) {
    return this.prisma.booking.update({ where: { id }, data: dto }).catch(toHttpError);
  }

  async remove(id: string) {
    await this.prisma.booking.delete({ where: { id } }).catch(toHttpError);
  }
}

// The database enforces the rules, so parallel requests cannot slip past a check made in code.
function toHttpError(error: unknown): never {
  if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025') {
    throw new NotFoundException('Booking not found');
  }
  const message = error instanceof Error ? error.message : '';
  if (message.includes('bookings_no_overlap')) {
    throw new ConflictException('This room is already booked at that time');
  }
  if (message.includes('bookings_time_order')) {
    throw new BadRequestException('endsAt must be after startsAt');
  }
  throw error;
}
