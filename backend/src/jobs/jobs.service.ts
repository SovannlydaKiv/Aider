import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateJobDto } from './dto/create-job.dto';
import { UpdateJobDto } from './dto/update-job.dto';
import { Availability, Urgency } from '@prisma/client';

@Injectable()
export class JobsService {
  constructor(private readonly prisma: PrismaService) {}

  create(dto: CreateJobDto) {
    return this.prisma.jobPosting.create({ data: dto });
  }

  findAll(filters: {
    urgency?: Urgency;
    timeType?: Availability;
    district?: string;
  }) {
    return this.prisma.jobPosting.findMany({
      where: {
        ...(filters.urgency && { urgency: filters.urgency }),
        ...(filters.timeType && { timeType: filters.timeType }),
        ...(filters.district && {
          district: { contains: filters.district, mode: 'insensitive' },
        }),
      },
      include: {
        client: { select: { id: true, name: true } },
        _count: { select: { applications: true } },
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
        applications: true,
      },
    });
    if (!job) throw new NotFoundException(`Job #${id} not found`);
    return job;
  }

  async update(id: number, dto: UpdateJobDto) {
    await this.findOne(id);
    return this.prisma.jobPosting.update({ where: { id }, data: dto });
  }

  async remove(id: number) {
    await this.findOne(id);
    return this.prisma.jobPosting.delete({ where: { id } });
  }
}
