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
import { ReviewsService } from './reviews.service';
import { CreateReviewDto } from './dto/create-review.dto';
import { UpdateReviewDto } from './dto/update-review.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { CurrentUser } from '../auth/current-user.decorator';
import { AuthenticatedUser } from '../auth/auth.types';

@Controller('reviews')
export class ReviewsController {
  constructor(private readonly reviewsService: ReviewsService) {}

  /** POST /api/reviews – Client or Admin leaves a review (201 Created) */
  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.client, Role.admin)
  @HttpCode(HttpStatus.CREATED)
  create(
    @Body() dto: CreateReviewDto,
    @CurrentUser() currentUser?: AuthenticatedUser,
  ) {
    return this.reviewsService.create(dto, currentUser);
  }

  /** GET /api/reviews?helperId=&clientId= – Public read */
  @Get()
  findAll(
    @Query('helperId') helperId?: string,
    @Query('clientId') clientId?: string,
  ) {
    const parseOptInt = (val?: string, name?: string) => {
      if (val === undefined || val === '') return undefined;
      const n = Number(val);
      if (!Number.isInteger(n)) {
        throw new BadRequestException(`${name} must be an integer`);
      }
      return n;
    };
    return this.reviewsService.findAll({
      helperId: parseOptInt(helperId, 'helperId'),
      clientId: parseOptInt(clientId, 'clientId'),
    });
  }

  /** GET /api/reviews/:id – Public read */
  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.reviewsService.findOne(id);
  }

  /** PATCH /api/reviews/:id – Review Author or Admin */
  @Patch(':id')
  @UseGuards(JwtAuthGuard)
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateReviewDto,
    @CurrentUser() currentUser?: AuthenticatedUser,
  ) {
    return this.reviewsService.update(id, dto, currentUser);
  }

  /** DELETE /api/reviews/:id – Review Author or Admin (204 No Content) */
  @Delete(':id')
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.NO_CONTENT)
  async remove(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() currentUser?: AuthenticatedUser,
  ) {
    await this.reviewsService.remove(id, currentUser);
  }
}
