import { Test } from '@nestjs/testing';
import {
  ConflictException,
  NotFoundException,
  ValidationPipe,
} from '@nestjs/common';
import { PrismaService } from './prisma/prisma.service';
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
      update: jest.fn(),
      delete: jest.fn(),
    },
    application: {
      findUnique: jest.fn(),
      findMany: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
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

describe('M2 Backend API', () => {
  let prisma: ReturnType<typeof createMockPrisma>;
  let usersController: UsersController;
  let jobsController: JobsController;
  let helperProfilesController: HelperProfilesController;
  let applicationsController: ApplicationsController;
  let reviewsController: ReviewsController;

  beforeEach(async () => {
    prisma = createMockPrisma();
    const moduleRef = await Test.createTestingModule({
      controllers: [
        UsersController,
        JobsController,
        HelperProfilesController,
        ApplicationsController,
        ReviewsController,
      ],
      providers: [
        UsersService,
        JobsService,
        HelperProfilesService,
        ApplicationsService,
        ReviewsService,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();

    usersController = moduleRef.get(UsersController);
    jobsController = moduleRef.get(JobsController);
    helperProfilesController = moduleRef.get(HelperProfilesController);
    applicationsController = moduleRef.get(ApplicationsController);
    reviewsController = moduleRef.get(ReviewsController);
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
          { clientId: 1, title: '', description: 'desc', timeType: 'part_time', district: 'Toul Kork' },
          { type: 'body', metatype: CreateJobDto },
        ),
      ).rejects.toThrow();
    });
  });

  describe('Users CRUD', () => {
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

    it('throws 404 when user is not found', async () => {
      prisma.user.findUnique.mockResolvedValueOnce(null);
      await expect(usersController.findOne(999)).rejects.toThrow(NotFoundException);
    });
  });

  describe('Jobs CRUD', () => {
    it('lists, creates, updates, and deletes a job', async () => {
      prisma.jobPosting.findMany.mockResolvedValueOnce([{ id: 1, title: 'Help' }]);
      expect(await jobsController.findAll()).toHaveLength(1);

      prisma.jobPosting.findUnique.mockResolvedValueOnce({ id: 1, title: 'Help' });
      prisma.jobPosting.update.mockResolvedValueOnce({ id: 1, title: 'Updated' });
      expect((await jobsController.update(1, { title: 'Updated' })).title).toBe('Updated');

      prisma.jobPosting.findUnique.mockResolvedValueOnce({ id: 1 });
      prisma.jobPosting.delete.mockResolvedValueOnce({ id: 1 });
      await expect(jobsController.remove(1)).resolves.toBeUndefined();
    });

    it('throws 404 when job is not found', async () => {
      prisma.jobPosting.findUnique.mockResolvedValueOnce(null);
      await expect(jobsController.findOne(999)).rejects.toThrow(NotFoundException);
    });
  });

  describe('HelperProfiles, Applications, Reviews', () => {
    it('throws 404 on missing helper profile, application, and review', async () => {
      prisma.helperProfile.findUnique.mockResolvedValueOnce(null);
      await expect(helperProfilesController.findOne(99)).rejects.toThrow(NotFoundException);

      prisma.application.findUnique.mockResolvedValueOnce(null);
      await expect(applicationsController.findOne(99)).rejects.toThrow(NotFoundException);

      prisma.review.findUnique.mockResolvedValueOnce(null);
      await expect(reviewsController.findOne(99)).rejects.toThrow(NotFoundException);
    });
  });
});
