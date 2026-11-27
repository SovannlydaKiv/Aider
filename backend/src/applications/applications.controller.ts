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
import { ApplicationsService } from './applications.service';
import { CreateApplicationDto } from './dto/create-application.dto';
import { UpdateApplicationDto } from './dto/update-application.dto';

@Controller('applications')
export class ApplicationsController {
  constructor(private readonly service: ApplicationsService) {}

  /** POST /api/applications – 201 Created */
  @Post()
  @HttpCode(HttpStatus.CREATED)
  create(@Body() dto: CreateApplicationDto) {
    return this.service.create(dto);
  }

  /** GET /api/applications?jobId=&helperId= – 200 OK */
  @Get()
  findAll(
    @Query('jobId', new ParseIntPipe({ optional: true })) jobId?: number,
    @Query('helperId', new ParseIntPipe({ optional: true })) helperId?: number,
  ) {
    return this.service.findAll({ jobId, helperId });
  }

  /** GET /api/applications/:id – 200 OK | 404 */
  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.service.findOne(id);
  }

  /** PATCH /api/applications/:id – 200 OK | 404 */
  @Patch(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateApplicationDto,
  ) {
    return this.service.update(id, dto);
  }

  /** DELETE /api/applications/:id – 204 No Content | 404 */
  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  async remove(@Param('id', ParseIntPipe) id: number) {
    await this.service.remove(id);
  }
}
