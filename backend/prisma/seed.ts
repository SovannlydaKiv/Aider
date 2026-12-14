import { PrismaClient, Role, ExperienceLevel, Availability, Urgency } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding database...');

  const defaultPasswordHash = await bcrypt.hash('password123', 10);

  // --- Users (all demo accounts share password: password123) ---
  const client1 = await prisma.user.upsert({
    where: { email: 'sokha@example.com' },
    update: { passwordHash: defaultPasswordHash },
    create: {
      name: 'Sokha Phan',
      email: 'sokha@example.com',
      passwordHash: defaultPasswordHash,
      role: Role.client,
    },
  });

  const client2 = await prisma.user.upsert({
    where: { email: 'borey@example.com' },
    update: { passwordHash: defaultPasswordHash },
    create: {
      name: 'Borey Meng',
      email: 'borey@example.com',
      passwordHash: defaultPasswordHash,
      role: Role.client,
    },
  });

  const helper1 = await prisma.user.upsert({
    where: { email: 'chiv@example.com' },
    update: { passwordHash: defaultPasswordHash },
    create: {
      name: 'Chiv Inthera',
      email: 'chiv@example.com',
      passwordHash: defaultPasswordHash,
      role: Role.helper,
    },
  });

  const helper2 = await prisma.user.upsert({
    where: { email: 'chan@example.com' },
    update: { passwordHash: defaultPasswordHash },
    create: {
      name: 'Chan Chenda',
      email: 'chan@example.com',
      passwordHash: defaultPasswordHash,
      role: Role.helper,
    },
  });

  const helper3 = await prisma.user.upsert({
    where: { email: 'vanna@example.com' },
    update: { passwordHash: defaultPasswordHash },
    create: {
      name: 'Vanna Sok',
      email: 'vanna@example.com',
      passwordHash: defaultPasswordHash,
      role: Role.helper,
    },
  });

  await prisma.user.upsert({
    where: { email: 'admin@aider.com' },
    update: { passwordHash: defaultPasswordHash },
    create: {
      name: 'Admin',
      email: 'admin@aider.com',
      passwordHash: defaultPasswordHash,
      role: Role.admin,
    },
  });

  console.log('✅ Upserted 6 users (bcrypt-hashed password: password123)');

  // --- Helper Profiles ---
  await prisma.helperProfile.upsert({
    where: { userId: helper1.id },
    update: {},
    create: {
      userId: helper1.id,
      experienceLevel: ExperienceLevel.degree,
      degrees: ['Nursing diploma'],
      availability: Availability.full_time,
      district: 'Chamkar Mon',
      bio: 'Elderly care nurse with 6 years experience.',
    },
  });

  await prisma.helperProfile.upsert({
    where: { userId: helper2.id },
    update: {},
    create: {
      userId: helper2.id,
      experienceLevel: ExperienceLevel.some,
      degrees: [],
      availability: Availability.part_time,
      district: 'Toul Kork',
      bio: 'Helped with newborn care for two families.',
    },
  });

  await prisma.helperProfile.upsert({
    where: { userId: helper3.id },
    update: {},
    create: {
      userId: helper3.id,
      experienceLevel: ExperienceLevel.none,
      degrees: [],
      availability: Availability.whenever_needed,
      district: 'Daun Penh',
      bio: 'Student, free evenings and weekends.',
    },
  });

  console.log('✅ Upserted 3 helper profiles');

  // --- Job Postings (only create if none exist yet so re-seeding stays idempotent) ---
  const existingJobs = await prisma.jobPosting.count();
  if (existingJobs === 0) {
    const job1 = await prisma.jobPosting.create({
      data: {
        clientId: client1.id,
        title: 'Morning help for my mother',
        description: 'Meals and medicine reminders every morning.',
        timeType: Availability.part_time,
        urgency: Urgency.urgent,
        district: 'Toul Kork',
        status: 'open',
      },
    });

    const job2 = await prisma.jobPosting.create({
      data: {
        clientId: client2.id,
        title: 'Newborn care at night',
        description: 'Three nights a week newborn care needed.',
        timeType: Availability.part_time,
        urgency: Urgency.normal,
        district: 'Daun Penh',
        status: 'open',
      },
    });

    await prisma.jobPosting.create({
      data: {
        clientId: client1.id,
        title: 'Full-time carer for grandfather',
        description: 'Wheelchair user, lives with us. Full-time care needed.',
        timeType: Availability.full_time,
        urgency: Urgency.low,
        district: 'Chamkar Mon',
        status: 'open',
      },
    });

    console.log('✅ Created 3 job postings');

    // --- Applications ---
    await prisma.application.create({
      data: {
        jobId: job1.id,
        helperId: helper2.id,
        status: 'pending',
      },
    });

    await prisma.application.create({
      data: {
        jobId: job1.id,
        helperId: helper1.id,
        status: 'pending',
      },
    });

    await prisma.application.create({
      data: {
        jobId: job2.id,
        helperId: helper3.id,
        status: 'pending',
      },
    });

    console.log('✅ Created 3 applications');

    // --- Reviews ---
    await prisma.review.create({
      data: {
        clientId: client1.id,
        helperId: helper1.id,
        jobId: job1.id,
        ratingScore: 5,
        comment: 'Very caring and professional. Highly recommend!',
      },
    });

    console.log('✅ Created 1 review');
  } else {
    console.log(`ℹ️ Skipped creating duplicate jobs (${existingJobs} already exist)`);
  }

  console.log('🎉 Seed complete!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
