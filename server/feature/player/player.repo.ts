import type { User } from '../../platform/auth.js';

/** What dc-auth says of the player who signs in. */
export interface SignedInPlayer {
  readonly dreadcastId: string;
  readonly name: string;
}

/**
 * Players as the sign-in sees them: the server's own role, outside row
 * level security (no caller yet).
 */
export interface PlayerRepo {
  /**
   * Creates the player at their first sign-in, or refreshes their name
   * (dc-auth is the reference). Never changes the role.
   */
  readonly signedIn: (player: SignedInPlayer) => Promise<User>;
  /** null when no player has this id. */
  readonly find: (dreadcastId: string) => Promise<User | null>;
}
