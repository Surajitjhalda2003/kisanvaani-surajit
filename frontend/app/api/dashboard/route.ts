import { NextResponse } from 'next/server';
import { dashboardFor } from '@backend/services/dashboard';
import { currentPrincipal } from '@backend/services/session';
import { SESSION_COOKIE } from '@backend/services/auth';

export async function GET() {
  const { cookies } = await import('next/headers');
  const store = await cookies();
  const principal = currentPrincipal(store.get(SESSION_COOKIE)?.value);
  if (!principal) return NextResponse.json({ error: 'Sign in first.' }, { status: 401 });
  return NextResponse.json(dashboardFor(principal));
}
