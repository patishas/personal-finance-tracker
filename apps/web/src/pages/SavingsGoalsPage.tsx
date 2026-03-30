import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/axios';
import { GoalForm } from '../components/GoalForm';
import { ConfirmDialog } from '../components/ConfirmDialog';
import type { SavingsGoal } from '@finance-tracker/types';

function CircularProgress({ percent }: { percent: number }) {
  const r = 28;
  const circumference = 2 * Math.PI * r;
  const offset = circumference - (percent / 100) * circumference;

  return (
    <svg width="72" height="72" className="rotate-[-90deg]">
      <circle cx="36" cy="36" r={r} fill="none" stroke="#e5e7eb" strokeWidth="6" />
      <circle
        cx="36"
        cy="36"
        r={r}
        fill="none"
        stroke={percent >= 100 ? '#22c55e' : '#6366f1'}
        strokeWidth="6"
        strokeDasharray={circumference}
        strokeDashoffset={offset}
        strokeLinecap="round"
      />
      <text
        x="36"
        y="36"
        dominantBaseline="middle"
        textAnchor="middle"
        className="rotate-90 origin-center"
        style={{ transform: 'rotate(90deg)', transformOrigin: '36px 36px', fontSize: '12px', fill: '#374151', fontWeight: 600 }}
      >
        {percent}%
      </text>
    </svg>
  );
}

function daysUntil(dateStr: string | null) {
  if (!dateStr) return null;
  const diff = new Date(dateStr).getTime() - Date.now();
  return Math.ceil(diff / (1000 * 60 * 60 * 24));
}

export function SavingsGoalsPage() {
  const qc = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [editingGoal, setEditingGoal] = useState<SavingsGoal | undefined>();
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const { data: goals = [] } = useQuery<SavingsGoal[]>({
    queryKey: ['savings-goals'],
    queryFn: () => api.get('/savings-goals').then((r) => r.data),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/savings-goals/${id}`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['savings-goals'] });
      setDeletingId(null);
    },
  });

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Savings Goals</h1>
        <button
          onClick={() => { setEditingGoal(undefined); setShowForm(true); }}
          className="bg-indigo-600 text-white px-4 py-2 rounded-md text-sm hover:bg-indigo-700"
        >
          + New Goal
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {goals.map((goal) => {
          const days = daysUntil(goal.deadline);
          return (
            <div key={goal.id} className="bg-white rounded-lg border border-gray-200 p-5">
              <div className="flex items-start justify-between mb-3">
                <div>
                  <h3 className="font-semibold text-gray-900">{goal.name}</h3>
                  {goal.isComplete && (
                    <span className="text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded-full mt-1 inline-block">
                      Completed!
                    </span>
                  )}
                  {!goal.isComplete && days !== null && (
                    <p className="text-xs text-gray-500 mt-1">
                      {days > 0 ? `${days} days left` : 'Deadline passed'}
                    </p>
                  )}
                </div>
                <CircularProgress percent={goal.progressPercent} />
              </div>
              <div className="text-sm text-gray-600 mb-3">
                <span className="font-medium text-gray-900">${goal.currentAmount.toFixed(2)}</span>
                {' / '}${goal.targetAmount.toFixed(2)}
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => { setEditingGoal(goal); setShowForm(true); }}
                  className="text-sm text-indigo-600 hover:text-indigo-800"
                >
                  Add deposit
                </button>
                <span className="text-gray-300">|</span>
                <button
                  onClick={() => setDeletingId(goal.id)}
                  className="text-sm text-red-400 hover:text-red-600"
                >
                  Delete
                </button>
              </div>
            </div>
          );
        })}
        {goals.length === 0 && (
          <div className="col-span-full text-center py-12 text-gray-500">
            No savings goals yet.
          </div>
        )}
      </div>

      {showForm && (
        <GoalForm
          goal={editingGoal}
          onClose={() => { setShowForm(false); setEditingGoal(undefined); }}
        />
      )}

      {deletingId && (
        <ConfirmDialog
          title="Delete Savings Goal"
          message="Are you sure you want to permanently delete this goal?"
          onConfirm={() => deleteMutation.mutate(deletingId)}
          onCancel={() => setDeletingId(null)}
        />
      )}
    </div>
  );
}
