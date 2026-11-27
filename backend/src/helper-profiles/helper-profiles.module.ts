import { Module } from '@nestjs/common';
import { HelperProfilesController } from './helper-profiles.controller';
import { HelperProfilesService } from './helper-profiles.service';

@Module({
  controllers: [HelperProfilesController],
  providers: [HelperProfilesService],
})
export class HelperProfilesModule {}
