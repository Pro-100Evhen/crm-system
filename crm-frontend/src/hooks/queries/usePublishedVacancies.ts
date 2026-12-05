import { useQuery } from '@tanstack/react-query';
import { fetchPublishedVacancies, fetchPublishedVacancy } from '@/lib/http/careers';

export function usePublishedVacancies() {
  return useQuery({
    queryKey: ['careers', 'vacancies'],
    queryFn: fetchPublishedVacancies,
  });
}

export function usePublishedVacancy(id: number) {
  return useQuery({
    queryKey: ['careers', 'vacancies', id],
    queryFn: () => fetchPublishedVacancy(id),
    enabled: id > 0,
  });
}
