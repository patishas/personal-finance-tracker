import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/axios';
import { BudgetForm } from '../components/BudgetForm';
import { ConfirmDialog } from '../components/ConfirmDialog';
import type { Budget } from '@finance-tracker/types';

function formatMonth(ym: string) {
  const [y, m] = ym.split('-');
  return new Date(parseInt(y), parseInt(m) - 1).toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
}

function currentYearMonth() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

export function BudgetsPage() {
  const qc = useQueryClient();
  const [month, setMonth] = useState(currentYearMonth());
  const [showForm, setShowForm] = useState(false);
  const [editingBudget, setEditingBudget] = useState<Budget | undefined>();
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const { data: budgets = [] } = useQuery<Budget[]>({
    queryKey: ['budgets', month],
    queryFn: () => api.get('/budgets', { params: { month } }).then((r) => r.data),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/budgets/${id}`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['budgets'] });
      setDeletingId(null);
    },
  });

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
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Budgets</h1>
        <button
          onClick={() => { setEditingBudget(undefined); setShowForm(true); }}
          className="bg-indigo-600 text-white px-4 py-2 rounded-md text-sm hover:bg-indigo-700"
        >
          + Add Budget
        </button>
      </div>

      {/* Month picker */}
      <div className="flex items-center gap-3 mb-6">
        <button onClick={prevMonth} className="p-1 hover:bg-gray-100 rounded">←</button>
        <span className="text-lg font-medium text-gray-800 min-w-[180px] text-center">
          {formatMonth(month)}
        </span>
        <button onClick={nextMonth} className="p-1 hover:bg-gray-100 rounded">→</button>
      </div>

      {/* Budget list */}
      <div className="space-y-4">
        {budgets.map((budget) => (
          <div key={budget.id} className="bg-white rounded-lg border border-gray-200 p-4">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <span
                  className="w-3 h-3 rounded-full"
                  style={{ backgroundColor: budget.category?.color }}
                />
                <span className="font-medium text-gray-900">{budget.category?.name}</span>
                {budget.isOverBudget && (
                  <span className="text-xs bg-red-100 text-red-700 px-2 py-0.5 rounded-full">Over budget</span>
                )}
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => { setEditingBudget(budget); setShowForm(true); }}
                  className="text-sm text-gray-500 hover:text-gray-700"
                >Edit</button>
                <button
                  onClick={() => setDeletingId(budget.id)}
                  className="text-sm text-red-400 hover:text-red-600"
                >Delete</button>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="flex-1 bg-gray-100 rounded-full h-2">
                <div
                  className={`h-2 rounded-full transition-all ${budget.isOverBudget ? 'bg-red-500' : 'bg-indigo-500'}`}
                  style={{ width: `${Math.min(budget.utilizationPercent, 100)}%` }}
                />
              </div>
              <span className="text-sm text-gray-600 whitespace-nowrap">
                ${budget.spentAmount.toFixed(2)} / ${Number(budget.limitAmount).toFixed(2)}
                {' '}({budget.utilizationPercent}%)
              </span>
            </div>
          </div>
        ))}
        {budgets.length === 0 && (
          <div className="text-center py-12 text-gray-500">
            No budgets set for {formatMonth(month)}.
          </div>
        )}
      </div>

      {showForm && (
        <BudgetForm
          budget={editingBudget}
          month={month}
          onClose={() => { setShowForm(false); setEditingBudget(undefined); }}
        />
      )}

      {deletingId && (
        <ConfirmDialog
          title="Delete Budget"
          message="Are you sure you want to delete this budget? Transactions are not affected."
          onConfirm={() => deleteMutation.mutate(deletingId)}
          onCancel={() => setDeletingId(null)}
        />
      )}
    </div>
  );
}
