import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateReviewDto } from './dto/create-review.dto';
import { UpdateReviewDto } from './dto/update-review.dto';

@Injectable()
export class ReviewsService {
  constructor(private readonly prisma: PrismaService) {}

  create(dto: CreateReviewDto) {
    return this.prisma.review.create({ data: dto });
  }

  findAll(filters: { helperId?: number; clientId?: number }) {
    return this.prisma.review.findMany({
      where: {
        ...(filters.helperId && { helperId: filters.helperId }),
        ...(filters.clientId && { clientId: filters.clientId }),
      },
      include: {
        client: { select: { id: true, name: true } },
        helper: { select: { id: true, name: true } },
        job: { select: { id: true, title: true } },
      },
    });
  }

  async findOne(id: number) {
    const review = await this.prisma.review.findUnique({
      where: { id },
      include: {
        client: { select: { id: true, name: true } },
        helper: { select: { id: true, name: true } },
        job: { select: { id: true, title: true } },
      },
    });
    if (!review) throw new NotFoundException(`Review #${id} not found`);
    return review;
  }

  async update(id: number, dto: UpdateReviewDto) {
    await this.findOne(id);
    return this.prisma.review.update({ where: { id }, data: dto });
  }

  async remove(id: number) {
    await this.findOne(id);
    return this.prisma.review.delete({ where: { id } });
  }
}
