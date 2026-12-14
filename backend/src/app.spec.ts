import { Test } from '@nestjs/testing';
import {
  ConflictException,
  ExecutionContext,
  ForbiddenException,
  NotFoundException,
  UnauthorizedException,
  ValidationPipe,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import * as bcrypt from 'bcryptjs';
import { PrismaService } from './prisma/prisma.service';
import { AuthService } from './auth/auth.service';
import { AuthController } from './auth/auth.controller';
import { JwtAuthGuard } from './auth/jwt-auth.guard';
import { RolesGuard } from './auth/roles.guard';
import { UsersController } from './users/users.controller';
import { UsersService } from './users/users.service';
import { JobsController } from './jobs/jobs.controller';
import { JobsService } from './jobs/jobs.service';
import { HelperProfilesController } from './helper-profiles/helper-profiles.controller';
import { HelperProfilesService } from './helper-profiles/helper-profiles.service';
import { ApplicationsController } from './applications/applications.controller';
import { ApplicationsService } from './applications/applications.service';
import { ReviewsController } from './reviews/reviews.controller';
import { ReviewsService } from './reviews/reviews.service';
import { CreateUserDto } from './users/dto/create-user.dto';
import { CreateJobDto } from './jobs/dto/create-job.dto';
import { RegisterDto } from './auth/dto/register.dto';
import { AuthenticatedUser } from './auth/auth.types';

function createMockPrisma() {
  return {
    user: {
      findUnique: jest.fn(),
      findMany: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    },
    jobPosting: {
      findUnique: jest.fn(),
      findMany: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    },
    helperProfile: {
      findUnique: jest.fn(),
      findMany: jest.fn(),
      create: jest.fn(),
      upsert: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    },
    application: {
      findUnique: jest.fn(),
      findMany: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      updateMany: jest.fn(),
      delete: jest.fn(),
    },
    review: {
      findUnique: jest.fn(),
      findMany: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    },
  };
}

describe('Aider Backend API (M2 + M3)', () => {
  let prisma: ReturnType<typeof createMockPrisma>;
  let authController: AuthController;
  let authService: AuthService;
  let usersController: UsersController;
  let jobsController: JobsController;
  let helperProfilesController: HelperProfilesController;
  let applicationsController: ApplicationsController;
  let reviewsController: ReviewsController;

  const clientUser: AuthenticatedUser = {
    id: 1,
    email: 'sokha@example.com',
    name: 'Sokha Phan',
    role: 'client',
  };
  const otherClient: AuthenticatedUser = {
    id: 2,
    email: 'borey@example.com',
    name: 'Borey Meng',
    role: 'client',
  };
  const helperUser: AuthenticatedUser = {
    id: 3,
    email: 'chiv@example.com',
    name: 'Chiv Inthera',
    role: 'helper',
  };
  const adminUser: AuthenticatedUser = {
    id: 99,
    email: 'admin@aider.com',
    name: 'Admin',
    role: 'admin',
  };

  beforeEach(async () => {
    prisma = createMockPrisma();
    const moduleRef = await Test.createTestingModule({
      controllers: [
        AuthController,
        UsersController,
        JobsController,
        HelperProfilesController,
        ApplicationsController,
        ReviewsController,
      ],
      providers: [
        AuthService,
        UsersService,
        JobsService,
        HelperProfilesService,
        ApplicationsService,
        ReviewsService,
        JwtAuthGuard,
        RolesGuard,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();

    authController = moduleRef.get(AuthController);
    authService = moduleRef.get(AuthService);
    usersController = moduleRef.get(UsersController);
    jobsController = moduleRef.get(JobsController);
    helperProfilesController = moduleRef.get(HelperProfilesController);
    applicationsController = moduleRef.get(ApplicationsController);
    reviewsController = moduleRef.get(ReviewsController);
  });

  describe('Auth: registration, bcrypt hashing & JWT login', () => {
    it('hashes password with bcrypt on register and returns a valid JWT', async () => {
      prisma.user.findUnique.mockResolvedValueOnce(null);
      prisma.user.create.mockImplementationOnce(async ({ data }) => ({
        id: 10,
        name: data.name,
        email: data.email,
        role: data.role,
        createdAt: new Date(),
        helperProfile: null,
      }));

      const res = await authController.register({
        name: 'Dara',
        email: 'dara@example.com',
        password: 'secret123',
        role: 'client',
      });

      const savedData = prisma.user.create.mock.calls[0][0].data;
      expect(savedData.passwordHash).not.toBe('secret123');
      expect(await bcrypt.compare('secret123', savedData.passwordHash)).toBe(true);
      expect(typeof res.accessToken).toBe('string');
      expect(res.user.email).toBe('dara@example.com');
    });

    it('rejects self-registering as admin via RegisterDto validation', async () => {
      const pipe = new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true });
      await expect(
        pipe.transform(
          { name: 'Hacker', email: 'h@example.com', password: 'password123', role: 'admin' },
          { type: 'body', metatype: RegisterDto },
        ),
      ).rejects.toThrow();
    });

    it('logs in with valid password and throws 401 for wrong password', async () => {
      const hash = await bcrypt.hash('password123', 10);
      prisma.user.findUnique.mockResolvedValueOnce({
        id: 1,
        name: 'Sokha Phan',
        email: 'sokha@example.com',
        passwordHash: hash,
        role: 'client',
        createdAt: new Date(),
        helperProfile: null,
      });

      const ok = await authService.login({
        email: 'sokha@example.com',
        password: 'password123',
      });
      expect(ok.accessToken).toBeTruthy();

      prisma.user.findUnique.mockResolvedValueOnce({
        id: 1,
        name: 'Sokha Phan',
        email: 'sokha@example.com',
        passwordHash: hash,
        role: 'client',
        createdAt: new Date(),
        helperProfile: null,
      });
      await expect(
        authService.login({ email: 'sokha@example.com', password: 'wrong' }),
      ).rejects.toThrow(UnauthorizedException);
    });
  });

  describe('Guards: JwtAuthGuard & RolesGuard', () => {
    it('JwtAuthGuard throws 401 when Authorization header is missing or invalid', () => {
      const guard = new JwtAuthGuard();
      const makeCtx = (authorization?: string) =>
        ({
          switchToHttp: () => ({
            getRequest: () => ({ headers: { authorization } }),
          }),
        }) as unknown as ExecutionContext;

      expect(() => guard.canActivate(makeCtx())).toThrow(UnauthorizedException);
      expect(() => guard.canActivate(makeCtx('Bearer invalid.token.here'))).toThrow(
        UnauthorizedException,
      );
    });

    it('RolesGuard throws 403 when user role does not match required roles', () => {
      const reflector = {
        getAllAndOverride: jest.fn().mockReturnValue(['admin']),
      } as unknown as Reflector;
      const guard = new RolesGuard(reflector);
      const ctx = {
        getHandler: () => ({}),
        getClass: () => ({}),
        switchToHttp: () => ({
          getRequest: () => ({ user: clientUser }),
        }),
      } as unknown as ExecutionContext;

      expect(() => guard.canActivate(ctx)).toThrow(ForbiddenException);
    });
  });

  describe('DTO Validation (400 Bad Request)', () => {
    const pipe = new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    });

    it('rejects invalid CreateUserDto', async () => {
      await expect(
        pipe.transform(
          { name: '', email: 'not-an-email', password: '123', role: 'invalid' },
          { type: 'body', metatype: CreateUserDto },
        ),
      ).rejects.toThrow();
    });

    it('rejects invalid CreateJobDto with missing title', async () => {
      await expect(
        pipe.transform(
          { title: '', description: 'desc', timeType: 'part_time', district: 'Toul Kork' },
          { type: 'body', metatype: CreateJobDto },
        ),
      ).rejects.toThrow();
    });
  });

  describe('Ownership & CRUD enforcement', () => {
    it('prevents a client from editing or deleting another client job (403)', async () => {
      prisma.jobPosting.findUnique.mockResolvedValue({
        id: 5,
        clientId: 1,
        title: 'My job',
      });

      await expect(
        jobsController.update(5, { title: 'Hijacked' }, otherClient),
      ).rejects.toThrow(ForbiddenException);

      await expect(jobsController.remove(5, otherClient)).rejects.toThrow(
        ForbiddenException,
      );

      // Admin CAN delete
      prisma.jobPosting.delete.mockResolvedValueOnce({ id: 5 });
      await expect(jobsController.remove(5, adminUser)).resolves.toBeUndefined();
    });

    it('marks job as filled and declines other pending apps when client accepts an applicant', async () => {
      prisma.application.findUnique
        .mockResolvedValueOnce({
          id: 7,
          jobId: 1,
          helperId: 3,
          status: 'pending',
          job: { id: 1, title: 'Morning help', clientId: 1, status: 'open', district: 'Toul Kork' },
        })
        .mockResolvedValueOnce({
          id: 7,
          jobId: 1,
          helperId: 3,
          status: 'accepted',
          job: { id: 1, title: 'Morning help', clientId: 1, status: 'filled', district: 'Toul Kork' },
        });
      prisma.application.update.mockResolvedValueOnce({ id: 7, status: 'accepted' });
      prisma.jobPosting.update.mockResolvedValueOnce({ id: 1, status: 'filled' });
      prisma.application.updateMany.mockResolvedValueOnce({ count: 1 });

      const result = await applicationsController.update(7, { status: 'accepted' }, clientUser);
      expect(result?.status).toBe('accepted');
      expect(prisma.jobPosting.update).toHaveBeenCalledWith({
        where: { id: 1 },
        data: { status: 'filled' },
      });
      expect(prisma.application.updateMany).toHaveBeenCalled();
    });

    it('blocks another client from approving someone else job application (403)', async () => {
      prisma.application.findUnique.mockResolvedValueOnce({
        id: 7,
        jobId: 1,
        helperId: 3,
        status: 'pending',
        job: { id: 1, title: 'Morning help', clientId: 1, status: 'open', district: 'Toul Kork' },
      });

      await expect(
        applicationsController.update(7, { status: 'accepted' }, otherClient),
      ).rejects.toThrow(ForbiddenException);
    });

    it('creates a user (201) and rejects duplicate email (409)', async () => {
      prisma.user.findUnique.mockResolvedValueOnce(null);
      prisma.user.create.mockResolvedValueOnce({
        id: 1,
        name: 'Sokha',
        email: 'sokha@example.com',
        role: 'client',
      });

      const created = await usersController.create({
        name: 'Sokha',
        email: 'sokha@example.com',
        password: 'password123',
        role: 'client',
      });
      expect(created.id).toBe(1);

      prisma.user.findUnique.mockResolvedValueOnce({ id: 1 });
      await expect(
        usersController.create({
          name: 'Sokha',
          email: 'sokha@example.com',
          password: 'password123',
          role: 'client',
        }),
      ).rejects.toThrow(ConflictException);
    });

    it('handles optional query params on applications and reviews without NaN validation errors', async () => {
      prisma.application.findMany.mockResolvedValueOnce([]);
      await expect(
        applicationsController.findAll('7', undefined, clientUser),
      ).resolves.toEqual([]);
      expect(prisma.application.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ jobId: 7 }),
        }),
      );

      prisma.review.findMany.mockResolvedValueOnce([]);
      await expect(reviewsController.findAll(undefined, '1')).resolves.toEqual([]);
      expect(prisma.review.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ clientId: 1 }),
        }),
      );
    });

    it('throws 404 on missing user, job, helper profile, application, and review', async () => {
      prisma.user.findUnique.mockResolvedValueOnce(null);
      await expect(usersController.findOne(999, adminUser)).rejects.toThrow(NotFoundException);

      prisma.jobPosting.findUnique.mockResolvedValueOnce(null);
      await expect(jobsController.findOne(999)).rejects.toThrow(NotFoundException);

      prisma.helperProfile.findUnique.mockResolvedValueOnce(null);
      await expect(helperProfilesController.findOne(99)).rejects.toThrow(NotFoundException);

      prisma.application.findUnique.mockResolvedValueOnce(null);
      await expect(applicationsController.findOne(99, helperUser)).rejects.toThrow(
        NotFoundException,
      );

      prisma.review.findUnique.mockResolvedValueOnce(null);
      await expect(reviewsController.findOne(99)).rejects.toThrow(NotFoundException);
    });
  });
});
