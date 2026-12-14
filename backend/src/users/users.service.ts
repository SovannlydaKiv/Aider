import {
  Injectable,
  NotFoundException,
  ConflictException,
  ForbiddenException,
} from '@nestjs/common';
import * as bcrypt from 'bcryptjs';
import { PrismaService } from '../prisma/prisma.service';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { AuthenticatedUser } from '../auth/auth.types';

const USER_SAFE_SELECT = {
  id: true,
  name: true,
  email: true,
  role: true,
  createdAt: true,
  helperProfile: true,
};

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateUserDto) {
    const normalizedEmail = dto.email.trim().toLowerCase();
    const existing = await this.prisma.user.findUnique({
      where: { email: normalizedEmail },
    });
    if (existing) {
      throw new ConflictException('A user with this email already exists');
    }

    const passwordHash = await bcrypt.hash(dto.password, 10);
    const { password: _password, ...rest } = dto;
    return this.prisma.user.create({
      data: { ...rest, email: normalizedEmail, passwordHash },
      select: USER_SAFE_SELECT,
    });
  }

  findAll() {
    return this.prisma.user.findMany({
      select: USER_SAFE_SELECT,
      orderBy: { id: 'asc' },
    });
  }

  async findOne(id: number, currentUser?: AuthenticatedUser) {
    if (currentUser && currentUser.role !== 'admin' && currentUser.id !== id) {
      throw new ForbiddenException('You can only view your own account');
    }
    const user = await this.prisma.user.findUnique({
      where: { id },
      select: USER_SAFE_SELECT,
    });
    if (!user) throw new NotFoundException(`User #${id} not found`);
    return user;
  }

  async update(id: number, dto: UpdateUserDto, currentUser?: AuthenticatedUser) {
    if (currentUser && currentUser.role !== 'admin' && currentUser.id !== id) {
      throw new ForbiddenException('You can only edit your own account');
    }
    if (currentUser && currentUser.role !== 'admin' && dto.role) {
      throw new ForbiddenException('Only an admin can change user roles');
    }

    await this.findOne(id);
    const { password, ...rest } = dto;
    const data: Record<string, unknown> = { ...rest };
    if (rest.email) {
      data.email = rest.email.trim().toLowerCase();
    }
    if (password) {
      data.passwordHash = await bcrypt.hash(password, 10);
    }

    return this.prisma.user.update({
      where: { id },
      data,
      select: USER_SAFE_SELECT,
    });
  }

  async remove(id: number, currentUser?: AuthenticatedUser) {
    if (currentUser && currentUser.role !== 'admin' && currentUser.id !== id) {
      throw new ForbiddenException('You can only delete your own account');
    }
    await this.findOne(id);
    return this.prisma.user.delete({ where: { id } });
  }
}
