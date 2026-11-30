/**
 * Page to come back to after signing in, from the `redirect` search param.
 * Only a path of this site: never another origin ("//host", "https:…"),
 * never the sign-in page itself.
 */
export const sanitizeRedirect = (value: unknown): string | undefined => {
  if (typeof value !== 'string') return undefined;
  if (!value.startsWith('/') || value.startsWith('//')) return undefined;
  if (value.startsWith('/connection')) return undefined;
  return value;
};
