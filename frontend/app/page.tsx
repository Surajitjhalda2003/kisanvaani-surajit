import { demoAccounts } from '@backend/services/access';
import { currentPrincipal } from '@backend/services/session';
import { cookies } from 'next/headers';
import { SignIn } from '@/components/kv/sign-in';
import { Workspace } from '@/components/kv/workspace';

export default async function Page() {
  const store = await cookies();
  const principal = currentPrincipal(store.get('kv_session')?.value);
  if (!principal) return <SignIn accounts={demoAccounts()} />;
  return <Workspace principal={principal} />;
}
