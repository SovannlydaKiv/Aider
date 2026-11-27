import {
  Injectable,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateApplicationDto } from './dto/create-application.dto';
import { UpdateApplicationDto } from './dto/update-application.dto';

@Injectable()
export class ApplicationsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateApplicationDto) {
    // Prevent duplicate applications
    const existing = await this.prisma.application.findUnique({
      where: { jobId_helperId: { jobId: dto.jobId, helperId: dto.helperId } },
    });
    if (existing) {
      throw new ConflictException('You have already applied to this job');
    }
    return this.prisma.application.create({ data: dto });
  }

  findAll(filters: { jobId?: number; helperId?: number }) {
    return this.prisma.application.findMany({
      where: {
        ...(filters.jobId && { jobId: filters.jobId }),
        ...(filters.helperId && { helperId: filters.helperId }),
      },
      include: {
        job: { select: { id: true, title: true } },
        helper: { select: { id: true, name: true } },
      },
    });
  }

  async findOne(id: number) {
    const app = await this.prisma.application.findUnique({
      where: { id },
      include: {
        job: { select: { id: true, title: true } },
        helper: { select: { id: true, name: true } },
      },
    });
    if (!app) throw new NotFoundException(`Application #${id} not found`);
    return app;
  }

  async update(id: number, dto: UpdateApplicationDto) {
    await this.findOne(id);
    return this.prisma.application.update({ where: { id }, data: dto });
  }

  async remove(id: number) {
    await this.findOne(id);
    return this.prisma.application.delete({ where: { id } });
  }
}
