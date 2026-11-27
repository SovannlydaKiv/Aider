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
import { ReviewsService } from './reviews.service';
import { CreateReviewDto } from './dto/create-review.dto';
import { UpdateReviewDto } from './dto/update-review.dto';

@Controller('reviews')
export class ReviewsController {
  constructor(private readonly reviewsService: ReviewsService) {}

  /** POST /api/reviews – 201 Created */
  @Post()
  @HttpCode(HttpStatus.CREATED)
  create(@Body() dto: CreateReviewDto) {
    return this.reviewsService.create(dto);
  }

  /** GET /api/reviews?helperId=&clientId= – 200 OK */
  @Get()
  findAll(
    @Query('helperId', new ParseIntPipe({ optional: true })) helperId?: number,
    @Query('clientId', new ParseIntPipe({ optional: true })) clientId?: number,
  ) {
    return this.reviewsService.findAll({ helperId, clientId });
  }

  /** GET /api/reviews/:id – 200 OK | 404 */
  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.reviewsService.findOne(id);
  }

  /** PATCH /api/reviews/:id – 200 OK | 404 */
  @Patch(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateReviewDto,
  ) {
    return this.reviewsService.update(id, dto);
  }

  /** DELETE /api/reviews/:id – 204 No Content | 404 */
  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  async remove(@Param('id', ParseIntPipe) id: number) {
    await this.reviewsService.remove(id);
  }
}
