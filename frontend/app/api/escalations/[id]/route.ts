import { NextResponse } from 'next/server';
import { replyToEscalation } from '@backend/services/escalations';
import { currentPrincipal } from '@backend/services/session';
import { SESSION_COOKIE } from '@backend/services/auth';

const MAX_REPLY_LENGTH = 1000;

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { cookies } = await import('next/headers');
  const store = await cookies();
  const principal = currentPrincipal(store.get(SESSION_COOKIE)?.value);
  if (!principal) return NextResponse.json({ error: 'Sign in first.' }, { status: 401 });

  const { id } = await params;
  const body = (await request.json().catch(() => null)) as { reply?: unknown } | null;
  const reply = typeof body?.reply === 'string' ? body.reply.trim().slice(0, MAX_REPLY_LENGTH) : '';
  if (!reply) return NextResponse.json({ error: 'Reply cannot be empty.' }, { status: 400 });

  const result = replyToEscalation(principal, id, reply);
  if (!result.ok) return NextResponse.json({ error: result.reason }, { status: result.status });
  return NextResponse.json({ escalation: result.escalation });
}
