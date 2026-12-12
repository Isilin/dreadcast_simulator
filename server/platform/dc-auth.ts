import { createDcAuth, type SessionStore } from '@isilin/dc-auth-client';

import type { PlayerRepo } from '../feature/player/player.repo.js';
import type { Auth, User } from './auth.js';
import type { DcAuthConfig } from './config.js';
import { badRequest } from './http-errors.js';

const DREADCAST_ID = /^[0-9]{5}$/;

/**
 * Sign-in through dc-auth (@isilin/dc-auth-client): dc-auth proves who
 * signs in, the simulator keeps its sessions (private.session) and its
 * players. A player is created at their first sign-in; their name follows
 * dc-auth at each one. Their role stays the simulator's own.
 */
export const makeDcAuth = ({
  config,
  sessions,
  players,
}: {
  config: DcAuthConfig;
  sessions: SessionStore;
  players: PlayerRepo;
}): Auth => {
  const auth = createDcAuth<User>({
    issuer: config.issuer,
    clientId: config.clientId,
    clientSecret: config.clientSecret,
    secret: config.secret,
    ...(config.origin && { origin: config.origin }),
    sessions,
    onLogin: async ({ dreadcastId, name }) => {
      if (!DREADCAST_ID.test(dreadcastId) || name.trim() === '') {
        throw badRequest('Compte dc-auth sans identifiant matriciel.');
      }
      return (await players.signedIn({ dreadcastId, name: name.trim() }))
        .dreadcastId;
    },
    loadUser: (dreadcastId) => players.find(dreadcastId),
    // Same error body as the rest of the API.
    unauthorized: (c) =>
      c.json({ error: 'Session absente ou expirée : connectez-vous.' }, 401),
  });

  return {
    routes: auth.routes,
    requireUser: auth.requireUser,
    optionalUser: auth.optionalUser,
  };
};
