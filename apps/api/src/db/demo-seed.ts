import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding demo data...');

  // Clean up any existing demo user
  await prisma.user.deleteMany({ where: { email: 'demo@example.com' } });

  // Create demo user
  const passwordHash = await bcrypt.hash('demo1234', 12);
  const user = await prisma.user.create({
    data: { email: 'demo@example.com', passwordHash },
  });

  // Create categories
  const categories = await prisma.category.createManyAndReturn({
    data: [
      { userId: user.id, name: 'Salary',           type: 'income',  color: '#22c55e' },
      { userId: user.id, name: 'Freelance Income', type: 'income',  color: '#10b981' },
      { userId: user.id, name: 'Rent',             type: 'expense', color: '#ef4444' },
      { userId: user.id, name: 'Groceries',        type: 'expense', color: '#f97316' },
      { userId: user.id, name: 'Entertainment',    type: 'expense', color: '#8b5cf6' },
      { userId: user.id, name: 'Transport',        type: 'expense', color: '#3b82f6' },
      { userId: user.id, name: 'Healthcare',       type: 'expense', color: '#ec4899' },
      { userId: user.id, name: 'Utilities',        type: 'expense', color: '#06b6d4' },
      { userId: user.id, name: 'Dining Out',       type: 'expense', color: '#f59e0b' },
      { userId: user.id, name: 'Shopping',         type: 'expense', color: '#a855f7' },
    ],
  });

  const cat = Object.fromEntries(categories.map((c) => [c.name, c]));

  // --- TRANSACTIONS: 6 months of history ---
  const now = new Date();
  const txns: { userId: string; categoryId: string; amount: number; date: Date; note?: string }[] = [];

  for (let m = 5; m >= 0; m--) {
    const year  = new Date(now.getFullYear(), now.getMonth() - m, 1).getFullYear();
    const month = new Date(now.getFullYear(), now.getMonth() - m, 1).getMonth(); // 0-indexed

    const d = (day: number) => new Date(year, month, day);
    const isCurrent = m === 0;

    // Income
    txns.push({ userId: user.id, categoryId: cat['Salary'].id,           amount: 6500,  date: d(1),  note: 'Monthly salary' });
    if (m % 2 === 0) {
      txns.push({ userId: user.id, categoryId: cat['Freelance Income'].id, amount: isCurrent ? 850 : 600 + m * 50, date: d(12), note: 'Client project' });
    }

    // Fixed expenses
    txns.push({ userId: user.id, categoryId: cat['Rent'].id,      amount: 1800, date: d(1),  note: 'Monthly rent' });
    txns.push({ userId: user.id, categoryId: cat['Utilities'].id, amount: 95 + (m % 3) * 10, date: d(3), note: 'Electricity & internet' });

    // Variable expenses
    txns.push({ userId: user.id, categoryId: cat['Groceries'].id,   amount: 120, date: d(5)  });
    txns.push({ userId: user.id, categoryId: cat['Groceries'].id,   amount: 95,  date: d(14) });
    txns.push({ userId: user.id, categoryId: cat['Groceries'].id,   amount: 110, date: d(22) });
    txns.push({ userId: user.id, categoryId: cat['Transport'].id,   amount: 45,  date: d(8),  note: 'Monthly transit pass' });
    txns.push({ userId: user.id, categoryId: cat['Transport'].id,   amount: 28,  date: d(18), note: 'Rideshare' });
    txns.push({ userId: user.id, categoryId: cat['Dining Out'].id,  amount: 62,  date: d(7),  note: 'Dinner with friends' });
    txns.push({ userId: user.id, categoryId: cat['Dining Out'].id,  amount: 38,  date: d(20), note: 'Lunch' });
    txns.push({ userId: user.id, categoryId: cat['Entertainment'].id, amount: 15, date: d(10), note: 'Streaming subscriptions' });

    if (m % 2 === 1) {
      txns.push({ userId: user.id, categoryId: cat['Healthcare'].id, amount: 80, date: d(15), note: 'Doctor visit copay' });
    }
    if (m % 3 === 0) {
      txns.push({ userId: user.id, categoryId: cat['Shopping'].id, amount: 145, date: d(25), note: 'Clothing' });
    }
    if (isCurrent) {
      txns.push({ userId: user.id, categoryId: cat['Entertainment'].id, amount: 55,  date: d(4),  note: 'Concert tickets' });
      txns.push({ userId: user.id, categoryId: cat['Shopping'].id,      amount: 220, date: d(9),  note: 'Home goods' });
      txns.push({ userId: user.id, categoryId: cat['Groceries'].id,     amount: 88,  date: d(11) });
      txns.push({ userId: user.id, categoryId: cat['Transport'].id,     amount: 60,  date: d(6),  note: 'Airport taxi' });
      txns.push({ userId: user.id, categoryId: cat['Healthcare'].id,    amount: 35,  date: d(13), note: 'Pharmacy' });
    }
  }

  await prisma.transaction.createMany({ data: txns });

  // --- BUDGETS: current month ---
  const currentMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  await prisma.budget.createMany({
    data: [
      { userId: user.id, categoryId: cat['Rent'].id,          month: currentMonth, limitAmount: 1800 },
      { userId: user.id, categoryId: cat['Groceries'].id,     month: currentMonth, limitAmount: 400  },
      { userId: user.id, categoryId: cat['Dining Out'].id,    month: currentMonth, limitAmount: 150  },
      { userId: user.id, categoryId: cat['Transport'].id,     month: currentMonth, limitAmount: 120  },
      { userId: user.id, categoryId: cat['Entertainment'].id, month: currentMonth, limitAmount: 60   },
      { userId: user.id, categoryId: cat['Shopping'].id,      month: currentMonth, limitAmount: 200  },
      { userId: user.id, categoryId: cat['Utilities'].id,     month: currentMonth, limitAmount: 120  },
      { userId: user.id, categoryId: cat['Healthcare'].id,    month: currentMonth, limitAmount: 100  },
    ],
  });

  // --- SAVINGS GOALS ---
  await prisma.savingsGoal.createMany({
    data: [
      {
        userId:        user.id,
        name:          'Emergency Fund',
        targetAmount:  10000,
        currentAmount: 6200,
        deadline:      new Date(now.getFullYear(), now.getMonth() + 6, 1),
      },
      {
        userId:        user.id,
        name:          'Japan Vacation',
        targetAmount:  3500,
        currentAmount: 1050,
        deadline:      new Date(now.getFullYear() + 1, 1, 1),
      },
      {
        userId:        user.id,
        name:          'New Laptop',
        targetAmount:  2000,
        currentAmount: 2000,
        deadline:      new Date(now.getFullYear(), now.getMonth() - 1, 1),
      },
      {
        userId:        user.id,
        name:          'House Down Payment',
        targetAmount:  50000,
        currentAmount: 8500,
      },
    ],
  });

  console.log('\nDemo user created:');
  console.log('  Email:    demo@example.com');
  console.log('  Password: demo1234');
  console.log(`\nSeeded:`);
  console.log(`  ${txns.length} transactions (6 months)`);
  console.log(`  8 budgets for ${currentMonth}`);
  console.log(`  4 savings goals`);
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());
