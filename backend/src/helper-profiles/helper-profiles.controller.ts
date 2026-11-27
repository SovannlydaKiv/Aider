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
import { HelperProfilesService } from './helper-profiles.service';
import { CreateHelperProfileDto } from './dto/create-helper-profile.dto';
import { UpdateHelperProfileDto } from './dto/update-helper-profile.dto';
import { Availability, ExperienceLevel } from '@prisma/client';

@Controller('helper-profiles')
export class HelperProfilesController {
  constructor(private readonly service: HelperProfilesService) {}

  /** POST /api/helper-profiles – 201 Created */
  @Post()
  @HttpCode(HttpStatus.CREATED)
  create(@Body() dto: CreateHelperProfileDto) {
    return this.service.create(dto);
  }

  /** GET /api/helper-profiles?availability=&experienceLevel= – 200 OK */
  @Get()
  findAll(
    @Query('availability') availability?: Availability,
    @Query('experienceLevel') experienceLevel?: ExperienceLevel,
  ) {
    return this.service.findAll({ availability, experienceLevel });
  }

  /** GET /api/helper-profiles/:id – 200 OK | 404 */
  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.service.findOne(id);
  }

  /** PATCH /api/helper-profiles/:id – 200 OK | 404 */
  @Patch(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateHelperProfileDto,
  ) {
    return this.service.update(id, dto);
  }

  /** DELETE /api/helper-profiles/:id – 204 No Content | 404 */
  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  async remove(@Param('id', ParseIntPipe) id: number) {
    await this.service.remove(id);
  }
}
