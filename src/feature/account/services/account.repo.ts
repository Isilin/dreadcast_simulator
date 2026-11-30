import type { AccountProfile } from '../model';
import {
  ACCOUNT_REPOSITORY_ERROR_CODE,
  AccountRepositoryError,
} from './account.errors';

import { requireSession } from '@/feature/auth';
import { callApi } from '@/utils/api-client';

const ensureSession = (): Promise<void> =>
  requireSession(
    () =>
      new AccountRepositoryError({
        code: ACCOUNT_REPOSITORY_ERROR_CODE.MISSING_AUTH_SESSION,
        message: 'Connectez-vous pour accéder à votre profil.',
        status: 401,
      }),
  );

const invalidProfile = {
  code: ACCOUNT_REPOSITORY_ERROR_CODE.INVALID_PROFILE_PAYLOAD,
  message: 'Le profil reçu est illisible.',
};

export const fetchAccountProfile = async (
  signal?: AbortSignal,
): Promise<AccountProfile> => {
  await ensureSession();
  const profile = await callApi((client) => client.api.profile.me.$get(), {
    signal,
    ErrorClass: AccountRepositoryError,
    failed: {
      code: ACCOUNT_REPOSITORY_ERROR_CODE.FETCH_PROFILE_FAILED,
      message: 'Impossible de récupérer votre profil.',
    },
    invalid: invalidProfile,
  });

  return { pseudo: profile.pseudo };
};

export const createPseudo = async (pseudo: string): Promise<AccountProfile> => {
  await ensureSession();
  const profile = await callApi(
    (client) => client.api.profile.me.$put({ json: { pseudo: pseudo.trim() } }),
    {
      ErrorClass: AccountRepositoryError,
      failed: {
        code: ACCOUNT_REPOSITORY_ERROR_CODE.CREATE_PSEUDO_FAILED,
        message: "Impossible d'enregistrer ce pseudo.",
      },
      invalid: invalidProfile,
      apiMessage: true,
    },
  );

  return { pseudo: profile.pseudo };
};
