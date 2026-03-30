import { PrismaClient } from '@prisma/client';
import { execSync } from 'child_process';

const TEST_DATABASE_URL =
  process.env.TEST_DATABASE_URL ||
  'postgresql://finance_user:finance_pass@localhost:5432/finance_tracker_test';

// Override DATABASE_URL for tests
process.env.DATABASE_URL = TEST_DATABASE_URL;
process.env.JWT_ACCESS_SECRET = 'test_access_secret_at_least_32_characters_long';
process.env.JWT_REFRESH_SECRET = 'test_refresh_secret_at_least_32_characters_long';
process.env.NODE_ENV = 'test';

export const testPrisma = new PrismaClient({
  datasources: { db: { url: TEST_DATABASE_URL } },
});

beforeAll(async () => {
  execSync('npx prisma migrate deploy', {
    env: { ...process.env, DATABASE_URL: TEST_DATABASE_URL },
    cwd: process.cwd(),
  });
});

afterEach(async () => {
  // Clean all tables between tests (order matters due to FK constraints)
  await testPrisma.$executeRaw`TRUNCATE TABLE "savings_goals", "budgets", "transactions", "categories", "refresh_tokens", "users" CASCADE`;
});

afterAll(async () => {
  await testPrisma.$disconnect();
});
