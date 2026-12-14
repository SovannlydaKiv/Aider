import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateHelperProfileDto } from './dto/create-helper-profile.dto';
import { UpdateHelperProfileDto } from './dto/update-helper-profile.dto';
import { Availability, ExperienceLevel } from '@prisma/client';
import { AuthenticatedUser } from '../auth/auth.types';

@Injectable()
export class HelperProfilesService {
  constructor(private readonly prisma: PrismaService) {}

  create(dto: CreateHelperProfileDto, currentUser?: AuthenticatedUser) {
    const ownerUserId =
      currentUser && currentUser.role !== 'admin'
        ? currentUser.id
        : (dto.userId ?? currentUser?.id);

    return this.prisma.helperProfile.upsert({
      where: { userId: ownerUserId as number },
      update: {
        experienceLevel: dto.experienceLevel,
        degrees: dto.degrees ?? [],
        availability: dto.availability,
        district: dto.district,
        bio: dto.bio ?? '',
      },
      create: {
        userId: ownerUserId as number,
        experienceLevel: dto.experienceLevel,
        degrees: dto.degrees ?? [],
        availability: dto.availability,
        district: dto.district,
        bio: dto.bio ?? '',
      },
      include: { user: { select: { id: true, name: true, email: true } } },
    });
  }

  findAll(filters: {
    availability?: Availability;
    experienceLevel?: ExperienceLevel;
  }) {
    return this.prisma.helperProfile.findMany({
      where: {
        ...(filters.availability && { availability: filters.availability }),
        ...(filters.experienceLevel && {
          experienceLevel: filters.experienceLevel,
        }),
      },
      include: { user: { select: { id: true, name: true, email: true } } },
    });
  }

  async findOne(id: number) {
    const profile = await this.prisma.helperProfile.findUnique({
      where: { id },
      include: { user: { select: { id: true, name: true, email: true } } },
    });
    if (!profile) throw new NotFoundException(`HelperProfile #${id} not found`);
    return profile;
  }

  async update(
    id: number,
    dto: UpdateHelperProfileDto,
    currentUser?: AuthenticatedUser,
  ) {
    const existing = await this.findOne(id);
    if (
      currentUser &&
      currentUser.role !== 'admin' &&
      existing.userId !== currentUser.id
    ) {
      throw new ForbiddenException('You can only edit your own helper profile');
    }
    const { userId: _ignored, ...safeData } = dto;
    return this.prisma.helperProfile.update({
      where: { id },
      data: safeData,
      include: { user: { select: { id: true, name: true, email: true } } },
    });
  }

  async remove(id: number, currentUser?: AuthenticatedUser) {
    const existing = await this.findOne(id);
    if (
      currentUser &&
      currentUser.role !== 'admin' &&
      existing.userId !== currentUser.id
    ) {
      throw new ForbiddenException(
        'You can only delete your own helper profile',
      );
    }
    return this.prisma.helperProfile.delete({ where: { id } });
  }
}
