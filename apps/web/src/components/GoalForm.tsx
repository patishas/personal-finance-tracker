import { useState, FormEvent } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/axios';
import type { SavingsGoal } from '@finance-tracker/types';

interface GoalFormProps {
  goal?: SavingsGoal;
  onClose: () => void;
}

export function GoalForm({ goal, onClose }: GoalFormProps) {
  const qc = useQueryClient();
  const [name, setName] = useState(goal?.name || '');
  const [targetAmount, setTargetAmount] = useState(goal ? String(goal.targetAmount) : '');
  const [currentAmount, setCurrentAmount] = useState(goal ? String(goal.currentAmount) : '0');
  const [deadline, setDeadline] = useState(goal?.deadline ? goal.deadline.slice(0, 10) : '');
  const [error, setError] = useState('');

  const mutation = useMutation({
    mutationFn: (data: any) =>
      goal
        ? api.patch(`/savings-goals/${goal.id}`, data).then((r) => r.data)
        : api.post('/savings-goals', data).then((r) => r.data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['savings-goals'] });
      onClose();
    },
    onError: (err: any) => setError(err.response?.data?.error || 'Failed to save goal'),
  });

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    if (!name.trim()) { setError('Name is required'); return; }
    if (!targetAmount || parseFloat(targetAmount) <= 0) { setError('Target amount must be positive'); return; }
    const data: any = goal
      ? { currentAmount: parseFloat(currentAmount), name, targetAmount: parseFloat(targetAmount) }
      : { name: name.trim(), targetAmount: parseFloat(targetAmount), currentAmount: parseFloat(currentAmount) || 0, deadline: deadline || undefined };
    mutation.mutate(data);
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4 shadow-xl">
        <h2 className="text-lg font-semibold mb-4">{goal ? 'Update Goal' : 'New Savings Goal'}</h2>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Goal Name</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm"
              placeholder="e.g. Emergency Fund"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Target Amount ($)</label>
            <input
              type="number"
              min="0.01"
              step="0.01"
              value={targetAmount}
              onChange={(e) => setTargetAmount(e.target.value)}
              className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Current Amount ($)</label>
            <input
              type="number"
              min="0"
              step="0.01"
              value={currentAmount}
              onChange={(e) => setCurrentAmount(e.target.value)}
              className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm"
            />
          </div>
          {!goal && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Deadline (optional)</label>
              <input
                type="date"
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
                className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm"
              />
            </div>
          )}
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
