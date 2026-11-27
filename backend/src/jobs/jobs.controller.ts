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
} from '@nestjs/common';
import { JobsService } from './jobs.service';
import { CreateJobDto } from './dto/create-job.dto';
import { UpdateJobDto } from './dto/update-job.dto';
import { Availability, Urgency } from '@prisma/client';

@Controller('jobs')
export class JobsController {
  constructor(private readonly jobsService: JobsService) {}

  /** POST /api/jobs – 201 Created */
  @Post()
  @HttpCode(HttpStatus.CREATED)
  create(@Body() dto: CreateJobDto) {
    return this.jobsService.create(dto);
  }

  /** GET /api/jobs?urgency=&timeType=&district= – 200 OK */
  @Get()
  findAll(
    @Query('urgency') urgency?: Urgency,
    @Query('timeType') timeType?: Availability,
    @Query('district') district?: string,
  ) {
    return this.jobsService.findAll({ urgency, timeType, district });
  }

  /** GET /api/jobs/:id – 200 OK | 404 */
  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.jobsService.findOne(id);
  }

  /** PATCH /api/jobs/:id – 200 OK | 404 */
  @Patch(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateJobDto,
  ) {
    return this.jobsService.update(id, dto);
  }

  /** DELETE /api/jobs/:id – 204 No Content | 404 */
  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  async remove(@Param('id', ParseIntPipe) id: number) {
    await this.jobsService.remove(id);
  }
}
