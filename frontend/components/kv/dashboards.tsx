'use client';

import { type FormEvent, useState } from 'react';
import useSWR, { useSWRConfig } from 'swr';
import type { AdminDashboard, ExpertDashboard, FarmerDashboard, OfficerDashboard } from '@backend/services/dashboard';
import type { Escalation } from '@backend/services/escalations';
import { inr } from '@backend/services/answer';
import { fetchJson } from '@/lib/fetcher';
import { Button } from '@/components/ui/button';

const DASHBOARD_KEY = '/api/dashboard';

function LoadingOrError({ error, isLoading }: { error: unknown; isLoading: boolean }) {
  if (error) return <p role="alert" className="text-sm text-destructive">Could not load your records.</p>;
  if (isLoading) return <p className="text-sm text-muted-foreground">Loading records...</p>;
  return null;
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section aria-label={title} className="flex flex-col gap-4 border-t border-border pt-5">
      <h2 className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#a27bff]">{title}</h2>
      {children}
    </section>
  );
}

function EscalationList({ items, canReply }: { items: Escalation[]; canReply: boolean }) {
  if (items.length === 0) return <p className="text-sm text-muted-foreground">No escalations.</p>;
  return (
    <ul className="flex flex-col gap-3">
      {items.map((item) => (
        <li key={item.id} className="border border-border bg-[#0b0820]/75 p-4 text-sm">
          <p className="font-medium">
            {item.id} · {item.domain.replace('_', ' ')} · {item.status}
          </p>
          <p className="mt-1 text-muted-foreground">Farmer {item.farmerId}: {item.question}</p>
          {item.reply ? <p className="mt-2">Expert reply: {item.reply}</p> : null}
          {canReply && item.status === 'open' ? <ReplyForm escalationId={item.id} /> : null}
        </li>
      ))}
    </ul>
  );
}

function ReplyForm({ escalationId }: { escalationId: string }) {
  const { mutate } = useSWRConfig();
  const [reply, setReply] = useState('');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError(null);
    const response = await fetch(`/api/escalations/${escalationId}`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ reply }),
    });
    setPending(false);
    if (!response.ok) {
      setError('Reply could not be saved.');
      return;
    }
    setReply('');
    await mutate((key) => typeof key === 'string' && key.startsWith(DASHBOARD_KEY));
  }

  return (
    <form onSubmit={submit} className="mt-3 flex flex-col gap-2">
      <label htmlFor={`reply-${escalationId}`} className="text-sm font-medium">
        Reply to farmer
      </label>
      <textarea
        id={`reply-${escalationId}`}
        value={reply}
        onChange={(event) => setReply(event.target.value)}
        rows={2}
        maxLength={1000}
        className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground"
      />
      {error ? <p role="alert" className="text-sm text-destructive">{error}</p> : null}
      <Button type="submit" size="sm" className="self-start" disabled={pending || reply.trim().length === 0}>
        {pending ? 'Saving...' : 'Send reply'}
      </Button>
    </form>
  );
}

export function FarmerRecords({ principalId }: { principalId: string }) {
  const { data, error, isLoading } = useSWR<FarmerDashboard>(`${DASHBOARD_KEY}?principal=${principalId}`, fetchJson);
  if (!data) return <LoadingOrError error={error} isLoading={isLoading} />;

  return (
    <div className="flex flex-col gap-8">
      <Section title="Loans">
        {data.loans.length === 0 ? (
          <p className="text-sm text-muted-foreground">No loans on record.</p>
        ) : (
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-border">
                <th scope="col" className="py-2 font-medium">Loan</th>
                <th scope="col" className="py-2 font-medium">Outstanding</th>
                <th scope="col" className="py-2 font-medium">Next due</th>
                <th scope="col" className="py-2 font-medium">Status</th>
              </tr>
            </thead>
            <tbody>
              {data.loans.map((loan) => (
                <tr key={loan.loan_id} className="border-b border-border">
                  <td className="py-2">{loan.loan_id}</td>
                  <td className="py-2">{inr(Number(loan.outstanding_rs))}</td>
                  <td className="py-2">
                    {loan.next_due_date} · {inr(Number(loan.next_due_amount_rs))}
                  </td>
                  <td className="py-2">
                    {loan.status}
                    {Number(loan.days_overdue) > 0 ? ` (${loan.days_overdue} days)` : ''}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Section>

      <Section title="Orders">
        <ul className="flex flex-col gap-2 text-sm">
          {data.orders.slice(0, 8).map((order) => (
            <li key={order.order_id}>
              {order.order_id}: {order.item_name}, {order.status}
              {order.status === 'delivered' ? ` on ${order.delivered_on}` : ` (expected ${order.expected_delivery})`}
            </li>
          ))}
        </ul>
      </Section>

      <Section title="Insurance claims">
        <ul className="flex flex-col gap-2 text-sm">
          {data.claims.map((claim) => (
            <li key={claim.claim_id}>
              {claim.claim_id}: {claim.crop}, {claim.season}, {claim.status}
            </li>
          ))}
        </ul>
      </Section>

      <Section title="Subsidy applications">
        <ul className="flex flex-col gap-2 text-sm">
          {data.subsidies.map((application) => (
            <li key={application.application_id}>
              {application.application_id}: {application.area_acres} acres, {application.status}
            </li>
          ))}
        </ul>
      </Section>

      <Section title="Your expert questions">
        <EscalationList items={data.escalations} canReply={false} />
      </Section>
    </div>
  );
}

export function OfficerDistrict({ principalId }: { principalId: string }) {
  const { data, error, isLoading } = useSWR<OfficerDashboard>(`${DASHBOARD_KEY}?principal=${principalId}`, fetchJson);
  if (!data) return <LoadingOrError error={error} isLoading={isLoading} />;

  return (
    <div className="flex flex-col gap-8">
      <Section title={`Farmers in ${data.district}`}>
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-border">
              <th scope="col" className="py-2 font-medium">Farmer</th>
              <th scope="col" className="py-2 font-medium">Village</th>
              <th scope="col" className="py-2 font-medium">Loan</th>
              <th scope="col" className="py-2 font-medium">Pending subsidy</th>
            </tr>
          </thead>
          <tbody>
            {data.farmers.map((farmer) => (
              <tr key={farmer.farmer_id} className="border-b border-border">
                <td className="py-2">
                  {farmer.name} <span className="text-muted-foreground">({farmer.farmer_id})</span>
                </td>
                <td className="py-2">{farmer.village}</td>
                <td className="py-2">{farmer.overdue ? 'Overdue' : 'Current'}</td>
                <td className="py-2">{farmer.pendingSubsidies}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Section>

      <Section title="Open escalations">
        <EscalationList items={data.escalations} canReply={false} />
      </Section>
    </div>
  );
}

export function ExpertQueue({ principalId }: { principalId: string }) {
  const { data, error, isLoading } = useSWR<ExpertDashboard>(`${DASHBOARD_KEY}?principal=${principalId}`, fetchJson);
  if (!data) return <LoadingOrError error={error} isLoading={isLoading} />;
  return (
    <Section title="Escalation queue">
      <EscalationList items={data.escalations} canReply />
    </Section>
  );
}

export function AdminSummary({ principalId }: { principalId: string }) {
  const { data, error, isLoading } = useSWR<AdminDashboard>(`${DASHBOARD_KEY}?principal=${principalId}`, fetchJson);
  if (!data) return <LoadingOrError error={error} isLoading={isLoading} />;
  return (
    <div className="flex flex-col gap-6 text-sm">
      <p>Registered farmers: {data.farmers}</p>
      <p>Open escalations: {data.openEscalations}</p>
      <ul className="flex flex-col gap-1">
        {Object.entries(data.ordersByStatus ?? {}).map(([status, count]) => (
          <li key={status}>
            Orders {status.replace('_', ' ')}: {count}
          </li>
        ))}
      </ul>
    </div>
  );
}
