import {
  Injectable,
  NotFoundException,
  ConflictException,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateApplicationDto } from './dto/create-application.dto';
import { UpdateApplicationDto } from './dto/update-application.dto';
import { AuthenticatedUser } from '../auth/auth.types';

const APPLICATION_INCLUDE = {
  job: {
    select: {
      id: true,
      title: true,
      description: true,
      timeType: true,
      urgency: true,
      clientId: true,
      status: true,
      district: true,
      client: { select: { id: true, name: true, email: true } },
    },
  },
  helper: {
    select: {
      id: true,
      name: true,
      email: true,
      helperProfile: true,
    },
  },
};

@Injectable()
export class ApplicationsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateApplicationDto, currentUser?: AuthenticatedUser) {
    const helperId =
      currentUser && currentUser.role !== 'admin'
        ? currentUser.id
        : (dto.helperId ?? currentUser?.id);

    const job = await this.prisma.jobPosting.findUnique({
      where: { id: dto.jobId },
    });
    if (!job) {
      throw new NotFoundException(`Job #${dto.jobId} not found`);
    }
    if (job.status !== 'open') {
      throw new BadRequestException('This job is no longer open for applications');
    }

    const existing = await this.prisma.application.findUnique({
      where: {
        jobId_helperId: { jobId: dto.jobId, helperId: helperId as number },
      },
    });
    if (existing) {
      throw new ConflictException('You have already applied to this job');
    }

    return this.prisma.application.create({
      data: {
        jobId: dto.jobId,
        helperId: helperId as number,
        status: 'pending',
      },
      include: APPLICATION_INCLUDE,
    });
  }

  findAll(
    filters: { jobId?: number; helperId?: number },
    currentUser?: AuthenticatedUser,
  ) {
    const roleScope =
      currentUser?.role === 'helper'
        ? { helperId: currentUser.id }
        : currentUser?.role === 'client'
          ? { job: { clientId: currentUser.id } }
          : {};

    return this.prisma.application.findMany({
      where: {
        ...roleScope,
        ...(filters.jobId && { jobId: filters.jobId }),
        ...(filters.helperId && currentUser?.role === 'admin' && { helperId: filters.helperId }),
      },
      include: APPLICATION_INCLUDE,
      orderBy: { appliedAt: 'desc' },
    });
  }

  async findOne(id: number, currentUser?: AuthenticatedUser) {
    const app = await this.prisma.application.findUnique({
      where: { id },
      include: APPLICATION_INCLUDE,
    });
    if (!app) throw new NotFoundException(`Application #${id} not found`);

    if (
      currentUser &&
      currentUser.role !== 'admin' &&
      app.helperId !== currentUser.id &&
      app.job.clientId !== currentUser.id
    ) {
      throw new ForbiddenException('You do not have access to this application');
    }
    return app;
  }

  async update(
    id: number,
    dto: UpdateApplicationDto,
    currentUser?: AuthenticatedUser,
  ) {
    const app = await this.findOne(id);
    if (
      currentUser &&
      currentUser.role !== 'admin' &&
      app.job.clientId !== currentUser.id
    ) {
      throw new ForbiddenException(
        'Only the job owner or an admin can approve or decline applications',
      );
    }

    const updated = await this.prisma.application.update({
      where: { id },
      data: { status: dto.status },
      include: APPLICATION_INCLUDE,
    });

    // When a client accepts a helper, mark the job posting as filled and decline other pending applicants
    if (dto.status === 'accepted') {
      await this.prisma.jobPosting.update({
        where: { id: app.jobId },
        data: { status: 'filled' },
      });
      await this.prisma.application.updateMany({
        where: {
          jobId: app.jobId,
          id: { not: id },
          status: 'pending',
        },
        data: { status: 'declined' },
      });
      return this.prisma.application.findUnique({
        where: { id },
        include: APPLICATION_INCLUDE,
      });
    }

    return updated;
  }

  async remove(id: number, currentUser?: AuthenticatedUser) {
    const app = await this.findOne(id);
    if (
      currentUser &&
      currentUser.role !== 'admin' &&
      app.helperId !== currentUser.id &&
      app.job.clientId !== currentUser.id
    ) {
      throw new ForbiddenException(
        'You can only delete your own application or an application on your job',
      );
    }
    return this.prisma.application.delete({ where: { id } });
  }
}
