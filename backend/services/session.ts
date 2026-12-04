import { type Principal, principalFor } from './access';
import { readSessionToken } from './auth';

export function currentPrincipal(sessionToken?: string): Principal | null {
  const userId = readSessionToken(sessionToken);
  return userId ? principalFor(userId) : null;
}
