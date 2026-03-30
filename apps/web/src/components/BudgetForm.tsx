import { useState, FormEvent } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/axios';
import { useCategories } from '../hooks/useCategories';
import type { Budget } from '@finance-tracker/types';

interface BudgetFormProps {
  budget?: Budget;
  month: string;
  onClose: () => void;
}

export function BudgetForm({ budget, month, onClose }: BudgetFormProps) {
  const qc = useQueryClient();
  const { data: categories = [] } = useCategories();
  const expenseCategories = categories.filter((c) => c.type === 'expense');

  const [categoryId, setCategoryId] = useState(budget?.categoryId || '');
  const [limitAmount, setLimitAmount] = useState(budget ? String(budget.limitAmount) : '');
  const [error, setError] = useState('');

  const mutation = useMutation({
    mutationFn: (data: any) =>
      budget
        ? api.patch(`/budgets/${budget.id}`, data).then((r) => r.data)
        : api.post('/budgets', data).then((r) => r.data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['budgets'] });
      onClose();
    },
    onError: (err: any) => setError(err.response?.data?.error || 'Failed to save budget'),
  });

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    if (!budget && !categoryId) { setError('Please select a category'); return; }
    if (!limitAmount || parseFloat(limitAmount) <= 0) { setError('Limit must be positive'); return; }
    mutation.mutate(budget ? { limitAmount: parseFloat(limitAmount) } : { categoryId, month, limitAmount: parseFloat(limitAmount) });
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4 shadow-xl">
        <h2 className="text-lg font-semibold mb-4">{budget ? 'Edit Budget' : 'Add Budget'}</h2>
        <form onSubmit={handleSubmit} className="space-y-4">
          {!budget && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Category</label>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm"
              >
                <option value="">Select expense category...</option>
                {expenseCategories.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
          )}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Monthly Limit ($)</label>
            <input
              type="number"
              min="0.01"
              step="0.01"
              value={limitAmount}
              onChange={(e) => setLimitAmount(e.target.value)}
              className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm"
              placeholder="0.00"
            />
          </div>
          {error && <p className="text-red-600 text-sm">{error}</p>}
          <div className="flex gap-3 justify-end">
            <button type="button" onClick={onClose} className="px-4 py-2 text-sm border border-gray-300 rounded-md">Cancel</button>
            <button
              type="submit"
              disabled={mutation.isPending}
              className="px-4 py-2 text-sm bg-indigo-600 text-white rounded-md hover:bg-indigo-700 disabled:opacity-50"
            >
              {mutation.isPending ? 'Saving...' : 'Save'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
