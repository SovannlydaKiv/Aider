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
import { Availability, Role, Urgency } from '@prisma/client';
import { JobsService } from './jobs.service';
import { CreateJobDto } from './dto/create-job.dto';
import { UpdateJobDto } from './dto/update-job.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { CurrentUser } from '../auth/current-user.decorator';
import { AuthenticatedUser } from '../auth/auth.types';

@Controller('jobs')
@UseGuards(JwtAuthGuard, RolesGuard)
export class JobsController {
  constructor(private readonly jobsService: JobsService) {}

  /** POST /api/jobs – Client or Admin (201 Created) */
  @Post()
  @Roles(Role.client, Role.admin)
  @HttpCode(HttpStatus.CREATED)
  create(
    @Body() dto: CreateJobDto,
    @CurrentUser() currentUser?: AuthenticatedUser,
  ) {
    return this.jobsService.create(dto, currentUser);
  }

  /** GET /api/jobs?urgency=&timeType=&district=&mine=true – Any authenticated user */
  @Get()
  findAll(
    @Query('urgency') urgency?: Urgency,
    @Query('timeType') timeType?: Availability,
    @Query('district') district?: string,
    @Query('mine') mine?: string,
    @CurrentUser() currentUser?: AuthenticatedUser,
  ) {
    return this.jobsService.findAll(
      { urgency, timeType, district, mine: mine === 'true' },
      currentUser,
    );
  }

  /** GET /api/jobs/:id – Any authenticated user */
  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.jobsService.findOne(id);
  }

  /** PATCH /api/jobs/:id – Owner Client or Admin */
  @Patch(':id')
  @Roles(Role.client, Role.admin)
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateJobDto,
    @CurrentUser() currentUser?: AuthenticatedUser,
  ) {
    return this.jobsService.update(id, dto, currentUser);
  }

  /** DELETE /api/jobs/:id – Owner Client or Admin (204 No Content) */
  @Delete(':id')
  @Roles(Role.client, Role.admin)
  @HttpCode(HttpStatus.NO_CONTENT)
  async remove(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() currentUser?: AuthenticatedUser,
  ) {
    await this.jobsService.remove(id, currentUser);
  }
}
