import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateHelperProfileDto } from './dto/create-helper-profile.dto';
import { UpdateHelperProfileDto } from './dto/update-helper-profile.dto';
import { Availability, ExperienceLevel } from '@prisma/client';

@Injectable()
export class HelperProfilesService {
  constructor(private readonly prisma: PrismaService) {}

  create(dto: CreateHelperProfileDto) {
    return this.prisma.helperProfile.create({ data: dto });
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

  async update(id: number, dto: UpdateHelperProfileDto) {
    await this.findOne(id);
    return this.prisma.helperProfile.update({ where: { id }, data: dto });
  }

  async remove(id: number) {
    await this.findOne(id);
    return this.prisma.helperProfile.delete({ where: { id } });
  }
}
