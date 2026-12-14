import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  ParseIntPipe,
  HttpCode,
  HttpStatus,
  UseGuards,
} from '@nestjs/common';
import { Role } from '@prisma/client';
import { UsersService } from './users.service';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { CurrentUser } from '../auth/current-user.decorator';
import { AuthenticatedUser } from '../auth/auth.types';

@Controller('users')
@UseGuards(JwtAuthGuard, RolesGuard)
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  /** POST /api/users – Admin-only user creation (public registration is /api/auth/register) */
  @Post()
  @Roles(Role.admin)
  @HttpCode(HttpStatus.CREATED)
  create(@Body() dto: CreateUserDto) {
    return this.usersService.create(dto);
  }

  /** GET /api/users – Admin-only user directory */
  @Get()
  @Roles(Role.admin)
  findAll() {
    return this.usersService.findAll();
  }

  /** GET /api/users/:id – Self or Admin */
  @Get(':id')
  findOne(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() currentUser?: AuthenticatedUser,
  ) {
    return this.usersService.findOne(id, currentUser);
  }

  /** PATCH /api/users/:id – Self or Admin */
  @Patch(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateUserDto,
    @CurrentUser() currentUser?: AuthenticatedUser,
  ) {
    return this.usersService.update(id, dto, currentUser);
  }

  /** DELETE /api/users/:id – Self or Admin */
  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  async remove(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() currentUser?: AuthenticatedUser,
  ) {
    await this.usersService.remove(id, currentUser);
  }
}
