import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  PieChart, Pie, Cell, Tooltip, ResponsiveContainer,
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Legend
} from 'recharts';
import { api } from '../lib/axios';
import type { DashboardSummary, SpendingByCategory, TrendDataPoint } from '@finance-tracker/types';

function currentYearMonth() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

function SummaryCard({ label, amount, color }: { label: string; amount: number; color: string }) {
  return (
    <div className="bg-white rounded-lg border border-gray-200 p-5">
      <p className="text-sm text-gray-500 mb-1">{label}</p>
      <p className={`text-2xl font-bold ${color}`}>${amount.toFixed(2)}</p>
    </div>
  );
}

export function DashboardPage() {
  const [month, setMonth] = useState(currentYearMonth());

  const { data: summary } = useQuery<DashboardSummary>({
    queryKey: ['dashboard-summary', month],
    queryFn: () => api.get('/dashboard/summary', { params: { month } }).then((r) => r.data),
  });

  const { data: spendingByCategory = [] } = useQuery<SpendingByCategory[]>({
    queryKey: ['dashboard-spending', month],
    queryFn: () => api.get('/dashboard/spending-by-category', { params: { month } }).then((r) => r.data),
  });

  const { data: trend = [] } = useQuery<TrendDataPoint[]>({
    queryKey: ['dashboard-trend'],
    queryFn: () => api.get('/dashboard/trend').then((r) => r.data),
  });

  function formatMonth(ym: string) {
    const [y, m] = ym.split('-');
    return new Date(parseInt(y), parseInt(m) - 1).toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  }

  function prevMonth() {
    const [y, m] = month.split('-').map(Number);
    const d = new Date(y, m - 2);
    setMonth(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`);
  }

  function nextMonth() {
    const [y, m] = month.split('-').map(Number);
    const d = new Date(y, m);
    setMonth(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`);
  }

  return (
    <div className="space-y-6">
      {/* Month picker */}
      <div className="flex items-center gap-3">
        <button onClick={prevMonth} className="p-1 hover:bg-gray-100 rounded">←</button>
        <span className="text-lg font-medium text-gray-800 min-w-[180px] text-center">
          {formatMonth(month)}
        </span>
        <button onClick={nextMonth} className="p-1 hover:bg-gray-100 rounded">→</button>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <SummaryCard label="Total Income" amount={summary?.totalIncome ?? 0} color="text-green-600" />
        <SummaryCard label="Total Expenses" amount={summary?.totalExpenses ?? 0} color="text-red-600" />
        <SummaryCard
          label="Net Balance"
          amount={summary?.netBalance ?? 0}
          color={(summary?.netBalance ?? 0) >= 0 ? 'text-indigo-600' : 'text-red-600'}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Spending by category chart */}
        <div className="bg-white rounded-lg border border-gray-200 p-5">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Spending by Category</h2>
          {spendingByCategory.length > 0 ? (
            <ResponsiveContainer width="100%" height={240}>
              <PieChart>
                <Pie
                  data={spendingByCategory}
                  dataKey="amount"
                  nameKey="categoryName"
                  cx="50%"
                  cy="50%"
                  outerRadius={90}
                  innerRadius={45}
                >
                  {spendingByCategory.map((entry, i) => (
                    <Cell key={i} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip formatter={(v: any) => `$${Number(v).toFixed(2)}`} />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <p className="text-gray-400 text-sm text-center py-16">No expenses this month</p>
          )}
          {spendingByCategory.length > 0 && (
            <div className="mt-3 space-y-1">
              {spendingByCategory.map((c) => (
                <div key={c.categoryId} className="flex items-center justify-between text-sm">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: c.color }} />
                    <span className="text-gray-700">{c.categoryName}</span>
                  </div>
                  <span className="text-gray-600">${c.amount.toFixed(2)} ({c.percentage}%)</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Income vs Expenses trend */}
        <div className="bg-white rounded-lg border border-gray-200 p-5">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Income vs Expenses (6 months)</h2>
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={trend}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="month" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip formatter={(v: any) => `$${Number(v).toFixed(2)}`} />
              <Legend />
              <Bar dataKey="income" name="Income" fill="#22c55e" radius={[2, 2, 0, 0]} />
              <Bar dataKey="expenses" name="Expenses" fill="#ef4444" radius={[2, 2, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Savings goals mini section */}
      {(summary?.savingsGoals?.length ?? 0) > 0 && (
        <div className="bg-white rounded-lg border border-gray-200 p-5">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Savings Goals</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {summary!.savingsGoals.map((goal) => (
              <div key={goal.id} className="border border-gray-100 rounded-md p-3">
                <div className="flex items-center justify-between mb-2">
                  <span className="font-medium text-sm text-gray-800">{goal.name}</span>
                  <span className="text-xs text-indigo-600 font-medium">{goal.progressPercent}%</span>
                </div>
                <div className="w-full bg-gray-100 rounded-full h-1.5">
                  <div
                    className="bg-indigo-500 h-1.5 rounded-full"
                    style={{ width: `${Math.min(goal.progressPercent, 100)}%` }}
                  />
                </div>
                <p className="text-xs text-gray-500 mt-1">
                  ${goal.currentAmount.toFixed(2)} / ${goal.targetAmount.toFixed(2)}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
