/** Signed-in player, from the session cookie (GET /api/auth/me). */
export interface AuthSession {
  user: {
    /** Id of the Dreadcast character (5 digits). */
    dreadcastId: string;
    /** Name of the character. */
    name: string;
    role: 'admin' | 'user';
  };
}

export interface AuthState {
  session: AuthSession | null;
  isBootstrapping: boolean;
}
