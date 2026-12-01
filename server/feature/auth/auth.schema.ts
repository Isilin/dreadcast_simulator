import { z } from '@hono/zod-openapi';

/** The signed-in player (GET /auth/me). */
export const SessionResponse = z
  .object({
    user: z.object({
      dreadcast_id: z.string(),
      name: z.string(),
      role: z.enum(['admin', 'user']),
    }),
  })
  .openapi('SessionResponse');
export type SessionResponse = z.infer<typeof SessionResponse>;
