import type { AuthSession } from '../model/auth.types';

import { callApi } from '@/utils/api-client';
import { RepositoryError } from '@/utils/repository-error';

/** Player of the session cookie, null when signed out or expired. */
export const fetchSession = async (): Promise<AuthSession | null> => {
  try {
    const { user } = await callApi((client) => client.api.auth.me.$get(), {
      ErrorClass: RepositoryError,
      failed: { code: 'SESSION_FAILED', message: 'Session indisponible.' },
      invalid: { code: 'INVALID_SESSION', message: 'Session indisponible.' },
    });
    return {
      user: {
        dreadcastId: user.dreadcast_id,
        name: user.name,
        role: user.role,
      },
    };
  } catch (error) {
    if (error instanceof RepositoryError && error.status === 401) {
      return null;
    }
    throw error;
  }
};
