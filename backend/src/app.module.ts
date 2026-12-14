import { Module } from '@nestjs/common';
import { PrismaModule } from './prisma/prisma.module';
import { AuthModule } from './auth/auth.module';
import { UsersModule } from './users/users.module';
import { HelperProfilesModule } from './helper-profiles/helper-profiles.module';
import { JobsModule } from './jobs/jobs.module';
import { ApplicationsModule } from './applications/applications.module';
import { ReviewsModule } from './reviews/reviews.module';

@Module({
  imports: [
    PrismaModule,
    AuthModule,
    UsersModule,
    HelperProfilesModule,
    JobsModule,
    ApplicationsModule,
    ReviewsModule,
  ],
})
export class AppModule {}
