import { useQuery } from '@tanstack/react-query';

import { fetchTitles } from './title.repo';

const TITLES_STALE_TIME_MS = 5 * 60 * 1000;
const TITLES_GC_TIME_MS = 30 * 60 * 1000;

const titleQueryKeys = {
  all: ['titles'] as const,
};

export const useTitles = () =>
  useQuery({
    queryKey: titleQueryKeys.all,
    queryFn: ({ signal }) => fetchTitles(signal),
    staleTime: TITLES_STALE_TIME_MS,
    gcTime: TITLES_GC_TIME_MS,
  });

/**
 * False once the catalogue is known to hold no title: no tab, no line for a
 * list with nothing to tick. True while it loads or fails, as before.
 */
export const useTitlesAvailable = (): boolean => {
  const { data, status } = useTitles();
  return !(status === 'success' && data.length === 0);
};
