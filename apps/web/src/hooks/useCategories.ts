import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/axios';
import type { Category } from '@finance-tracker/types';

export function useCategories() {
  return useQuery<Category[]>({
    queryKey: ['categories'],
    queryFn: () => api.get('/categories').then((r) => r.data),
  });
}
