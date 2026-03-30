import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const DEFAULT_CATEGORIES = [
  { name: 'Salary', type: 'income' as const, color: '#22c55e' },
  { name: 'Freelance Income', type: 'income' as const, color: '#10b981' },
  { name: 'Rent', type: 'expense' as const, color: '#ef4444' },
  { name: 'Groceries', type: 'expense' as const, color: '#f97316' },
  { name: 'Entertainment', type: 'expense' as const, color: '#8b5cf6' },
  { name: 'Transport', type: 'expense' as const, color: '#3b82f6' },
  { name: 'Healthcare', type: 'expense' as const, color: '#ec4899' },
  { name: 'Utilities', type: 'expense' as const, color: '#06b6d4' },
];

export async function seedDefaultCategories(userId: string) {
  await prisma.category.createMany({
    data: DEFAULT_CATEGORIES.map((cat) => ({
      userId,
      name: cat.name,
      type: cat.type,
      color: cat.color,
    })),
  });
}

async function main() {
  console.log('Seeding database...');
  console.log('Seed complete. Use seedDefaultCategories() for per-user seeding on registration.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
