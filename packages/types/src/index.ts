// Auth types
export interface RegisterRequest {
  email: string;
  password: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface AuthUser {
  id: string;
  email: string;
}

// Category types
export type CategoryType = 'income' | 'expense';

export interface Category {
  id: string;
  userId: string;
  name: string;
  type: CategoryType;
  color: string;
  archivedAt: string | null;
  createdAt: string;
}

export interface CreateCategoryRequest {
  name: string;
  type: CategoryType;
  color: string;
}

// Transaction types
export interface Transaction {
  id: string;
  userId: string;
  categoryId: string;
  amount: number;
  date: string;
  note: string | null;
  type: CategoryType;
  createdAt: string;
  category?: Pick<Category, 'name' | 'color' | 'type'>;
}

export interface CreateTransactionRequest {
  categoryId: string;
  amount: number;
  date: string;
  note?: string;
  type: CategoryType;
}

export interface UpdateTransactionRequest {
  categoryId?: string;
  amount?: number;
  date?: string;
  note?: string;
}

export interface PaginatedTransactions {
  data: Transaction[];
  nextCursor: string | null;
}

// Budget types
export interface Budget {
  id: string;
  userId: string;
  categoryId: string;
  month: string;
  limitAmount: number;
  spentAmount: number;
  utilizationPercent: number;
  isOverBudget: boolean;
  category?: Pick<Category, 'name' | 'color'>;
}

export interface CreateBudgetRequest {
  categoryId: string;
  month: string;
  limitAmount: number;
}

export interface UpdateBudgetRequest {
  limitAmount: number;
}

// Savings goal types
export interface SavingsGoal {
  id: string;
  userId: string;
  name: string;
  targetAmount: number;
  currentAmount: number;
  deadline: string | null;
  progressPercent: number;
  isComplete: boolean;
  createdAt: string;
}

export interface CreateSavingsGoalRequest {
  name: string;
  targetAmount: number;
  currentAmount?: number;
  deadline?: string;
}

export interface UpdateSavingsGoalRequest {
  currentAmount?: number;
  name?: string;
  targetAmount?: number;
  deadline?: string;
}

// Dashboard types
export interface DashboardSummary {
  totalIncome: number;
  totalExpenses: number;
  netBalance: number;
  savingsGoals: Array<{
    id: string;
    name: string;
    targetAmount: number;
    currentAmount: number;
    progressPercent: number;
  }>;
}

export interface SpendingByCategory {
  categoryId: string;
  categoryName: string;
  color: string;
  amount: number;
  percentage: number;
  budgetLimit?: number;
  isOverBudget?: boolean;
}

export interface TrendDataPoint {
  month: string;
  income: number;
  expenses: number;
}

// API error response
export interface ApiError {
  error: string;
  details?: Array<{ field: string; message: string }>;
}
