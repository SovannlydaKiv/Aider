import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  ParseIntPipe,
  HttpCode,
  HttpStatus,
  UseGuards,
} from '@nestjs/common';
import { Availability, ExperienceLevel, Role } from '@prisma/client';
import { HelperProfilesService } from './helper-profiles.service';
import { CreateHelperProfileDto } from './dto/create-helper-profile.dto';
import { UpdateHelperProfileDto } from './dto/update-helper-profile.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { CurrentUser } from '../auth/current-user.decorator';
import { AuthenticatedUser } from '../auth/auth.types';

@Controller('helper-profiles')
export class HelperProfilesController {
  constructor(private readonly service: HelperProfilesService) {}

  /** POST /api/helper-profiles – Helper or Admin */
  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.helper, Role.admin)
  @HttpCode(HttpStatus.CREATED)
  create(
    @Body() dto: CreateHelperProfileDto,
    @CurrentUser() currentUser?: AuthenticatedUser,
  ) {
    return this.service.create(dto, currentUser);
  }

  /** GET /api/helper-profiles?availability=&experienceLevel= – Public browse */
  @Get()
  findAll(
    @Query('availability') availability?: Availability,
    @Query('experienceLevel') experienceLevel?: ExperienceLevel,
  ) {
    return this.service.findAll({ availability, experienceLevel });
  }

  /** GET /api/helper-profiles/:id – Public browse */
  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.service.findOne(id);
  }

  /** PATCH /api/helper-profiles/:id – Owner Helper or Admin */
  @Patch(':id')
  @UseGuards(JwtAuthGuard)
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateHelperProfileDto,
    @CurrentUser() currentUser?: AuthenticatedUser,
  ) {
    return this.service.update(id, dto, currentUser);
  }

  /** DELETE /api/helper-profiles/:id – Owner Helper or Admin */
  @Delete(':id')
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.NO_CONTENT)
  async remove(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() currentUser?: AuthenticatedUser,
  ) {
    await this.service.remove(id, currentUser);
  }
}
