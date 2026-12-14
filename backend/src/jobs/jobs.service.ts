import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateJobDto } from './dto/create-job.dto';
import { UpdateJobDto } from './dto/update-job.dto';
import { Availability, Urgency } from '@prisma/client';
import { AuthenticatedUser } from '../auth/auth.types';

@Injectable()
export class JobsService {
  constructor(private readonly prisma: PrismaService) {}

  create(dto: CreateJobDto, currentUser?: AuthenticatedUser) {
    const ownerClientId =
      currentUser && currentUser.role !== 'admin'
        ? currentUser.id
        : (dto.clientId ?? currentUser?.id);

    return this.prisma.jobPosting.create({
      data: {
        clientId: ownerClientId as number,
        title: dto.title.trim(),
        description: dto.description.trim(),
        timeType: dto.timeType,
        urgency: dto.urgency ?? 'normal',
        district: dto.district.trim(),
      },
      include: {
        client: { select: { id: true, name: true } },
        _count: { select: { applications: true } },
      },
    });
  }

  findAll(
    filters: {
      urgency?: Urgency;
      timeType?: Availability;
      district?: string;
      mine?: boolean;
    },
    currentUser?: AuthenticatedUser,
  ) {
    const clientScope =
      filters.mine && currentUser?.role === 'client'
        ? { clientId: currentUser.id }
        : {};

    return this.prisma.jobPosting.findMany({
      where: {
        ...clientScope,
        ...(filters.urgency && { urgency: filters.urgency }),
        ...(filters.timeType && { timeType: filters.timeType }),
        ...(filters.district && {
          district: { contains: filters.district, mode: 'insensitive' },
        }),
      },
      include: {
        client: { select: { id: true, name: true } },
        _count: { select: { applications: true } },
        applications: {
          include: {
            helper: {
              select: { id: true, name: true, email: true, helperProfile: true },
            },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(id: number) {
    const job = await this.prisma.jobPosting.findUnique({
      where: { id },
      include: {
        client: { select: { id: true, name: true } },
        _count: { select: { applications: true } },
        applications: {
          include: {
            helper: {
              select: { id: true, name: true, email: true, helperProfile: true },
            },
          },
        },
      },
    });
    if (!job) throw new NotFoundException(`Job #${id} not found`);
    return job;
  }

  async update(
    id: number,
    dto: UpdateJobDto,
    currentUser?: AuthenticatedUser,
  ) {
    const job = await this.findOne(id);
    if (
      currentUser &&
      currentUser.role !== 'admin' &&
      job.clientId !== currentUser.id
    ) {
      throw new ForbiddenException('You can only edit your own job postings');
    }
    const { clientId: _ignored, ...safeData } = dto;
    return this.prisma.jobPosting.update({
      where: { id },
      data: safeData,
      include: {
        client: { select: { id: true, name: true } },
        _count: { select: { applications: true } },
      },
    });
  }

  async remove(id: number, currentUser?: AuthenticatedUser) {
    const job = await this.findOne(id);
    if (
      currentUser &&
      currentUser.role !== 'admin' &&
      job.clientId !== currentUser.id
    ) {
      throw new ForbiddenException('You can only delete your own job postings');
    }
    return this.prisma.jobPosting.delete({ where: { id } });
  }
}
