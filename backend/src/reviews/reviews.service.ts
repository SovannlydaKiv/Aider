import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateReviewDto } from './dto/create-review.dto';
import { UpdateReviewDto } from './dto/update-review.dto';
import { AuthenticatedUser } from '../auth/auth.types';

const REVIEW_INCLUDE = {
  client: { select: { id: true, name: true } },
  helper: { select: { id: true, name: true } },
  job: { select: { id: true, title: true } },
};

@Injectable()
export class ReviewsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateReviewDto, currentUser?: AuthenticatedUser) {
    const clientId =
      currentUser && currentUser.role !== 'admin'
        ? currentUser.id
        : (dto.clientId ?? currentUser?.id);

    const job = await this.prisma.jobPosting.findUnique({
      where: { id: dto.jobId },
    });
    if (!job) {
      throw new NotFoundException(`Job #${dto.jobId} not found`);
    }
    if (
      currentUser &&
      currentUser.role !== 'admin' &&
      job.clientId !== currentUser.id
    ) {
      throw new ForbiddenException('You can only review helpers for your own jobs');
    }

    const existing = await this.prisma.review.findUnique({
      where: { jobId: dto.jobId },
    });
    if (existing) {
      throw new ConflictException('A review for this job already exists');
    }

    const review = await this.prisma.review.create({
      data: {
        clientId: clientId as number,
        helperId: dto.helperId,
        jobId: dto.jobId,
        ratingScore: dto.ratingScore,
        comment: dto.comment?.trim() ?? '',
      },
      include: REVIEW_INCLUDE,
    });

    // Mark job as completed once reviewed
    await this.prisma.jobPosting.update({
      where: { id: dto.jobId },
      data: { status: 'completed' },
    });

    return review;
  }

  findAll(filters: { helperId?: number; clientId?: number }) {
    return this.prisma.review.findMany({
      where: {
        ...(filters.helperId && { helperId: filters.helperId }),
        ...(filters.clientId && { clientId: filters.clientId }),
      },
      include: REVIEW_INCLUDE,
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(id: number) {
    const review = await this.prisma.review.findUnique({
      where: { id },
      include: REVIEW_INCLUDE,
    });
    if (!review) throw new NotFoundException(`Review #${id} not found`);
    return review;
  }

  async update(
    id: number,
    dto: UpdateReviewDto,
    currentUser?: AuthenticatedUser,
  ) {
    const existing = await this.findOne(id);
    if (
      currentUser &&
      currentUser.role !== 'admin' &&
      existing.clientId !== currentUser.id
    ) {
      throw new ForbiddenException('You can only edit your own reviews');
    }
    return this.prisma.review.update({
      where: { id },
      data: dto,
      include: REVIEW_INCLUDE,
    });
  }

  async remove(id: number, currentUser?: AuthenticatedUser) {
    const existing = await this.findOne(id);
    if (
      currentUser &&
      currentUser.role !== 'admin' &&
      existing.clientId !== currentUser.id
    ) {
      throw new ForbiddenException('You can only delete your own reviews');
    }
    return this.prisma.review.delete({ where: { id } });
  }
}
