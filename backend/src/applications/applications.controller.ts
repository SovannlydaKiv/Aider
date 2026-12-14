import {
  BadRequestException,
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
import { Role } from '@prisma/client';
import { ApplicationsService } from './applications.service';
import { CreateApplicationDto } from './dto/create-application.dto';
import { UpdateApplicationDto } from './dto/update-application.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { CurrentUser } from '../auth/current-user.decorator';
import { AuthenticatedUser } from '../auth/auth.types';

@Controller('applications')
@UseGuards(JwtAuthGuard, RolesGuard)
export class ApplicationsController {
  constructor(private readonly service: ApplicationsService) {}

  /** POST /api/applications – Helper applies to an open job (201 Created) */
  @Post()
  @Roles(Role.helper, Role.admin)
  @HttpCode(HttpStatus.CREATED)
  create(
    @Body() dto: CreateApplicationDto,
    @CurrentUser() currentUser?: AuthenticatedUser,
  ) {
    return this.service.create(dto, currentUser);
  }

  /** GET /api/applications?jobId=&helperId= – Scoped by role */
  @Get()
  findAll(
    @Query('jobId') jobId?: string,
    @Query('helperId') helperId?: string,
    @CurrentUser() currentUser?: AuthenticatedUser,
  ) {
    const parseOptInt = (val?: string, name?: string) => {
      if (val === undefined || val === '') return undefined;
      const n = Number(val);
      if (!Number.isInteger(n)) {
        throw new BadRequestException(`${name} must be an integer`);
      }
      return n;
    };
    return this.service.findAll(
      {
        jobId: parseOptInt(jobId, 'jobId'),
        helperId: parseOptInt(helperId, 'helperId'),
      },
      currentUser,
    );
  }

  /** GET /api/applications/:id – Applicant, Job Owner, or Admin */
  @Get(':id')
  findOne(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() currentUser?: AuthenticatedUser,
  ) {
    return this.service.findOne(id, currentUser);
  }

  /** PATCH /api/applications/:id – Job Owner (Client) or Admin approves/declines */
  @Patch(':id')
  @Roles(Role.client, Role.admin)
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateApplicationDto,
    @CurrentUser() currentUser?: AuthenticatedUser,
  ) {
    return this.service.update(id, dto, currentUser);
  }

  /** DELETE /api/applications/:id – Applicant, Job Owner, or Admin (204 No Content) */
  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  async remove(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() currentUser?: AuthenticatedUser,
  ) {
    await this.service.remove(id, currentUser);
  }
}
