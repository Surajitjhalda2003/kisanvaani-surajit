'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import type { Principal, Role } from '@backend/services/access';
import { Button } from '@/components/ui/button';
import { Assistant } from './assistant';
import { AdminSummary, ExpertQueue, FarmerRecords, OfficerDistrict } from './dashboards';

type TabId = 'assistant' | 'records';

const ROLE_LABEL: Record<Role, string> = {
  farmer: 'Farmer',
  field_officer: 'Field officer',
  expert: 'Crop expert',
  admin: 'Administrator',
};

const ROLE_HINT: Record<Role, string> = {
  farmer: 'Ask about prices, your orders, loans and schemes. Each answer shows the records it used.',
  field_officer: 'Check the farmers in your district and ask questions on their behalf.',
  expert: 'Review the crop questions that have been sent to you.',
  admin: 'See a summary of activity across the platform.',
};

const TABS_BY_ROLE: Record<Role, Array<{ id: TabId; label: string }>> = {
  farmer: [
    { id: 'assistant', label: 'Assistant' },
    { id: 'records', label: 'My records' },
  ],
  field_officer: [
    { id: 'records', label: 'District' },
    { id: 'assistant', label: 'Assistant' },
  ],
  expert: [{ id: 'records', label: 'Queue' }],
  admin: [{ id: 'records', label: 'Summary' }],
};

function RecordsPanel({ principal }: { principal: Principal }) {
  switch (principal.role) {
    case 'farmer':
      return <FarmerRecords principalId={principal.id} />;
    case 'field_officer':
      return <OfficerDistrict principalId={principal.id} />;
    case 'expert':
      return <ExpertQueue principalId={principal.id} />;
    case 'admin':
      return <AdminSummary principalId={principal.id} />;
  }
}

export function Workspace({ principal }: { principal: Principal }) {
  const router = useRouter();
  const tabs = TABS_BY_ROLE[principal.role];
  const [activeTab, setActiveTab] = useState<TabId>(tabs[0].id);

  async function signOut() {
    await fetch('/api/session', { method: 'DELETE' });
    router.refresh();
  }

  return (
    <main className="relative min-h-dvh">
      <div className="kisan-grid pointer-events-none fixed inset-0 opacity-50" />
      <nav className="relative z-10 border-b border-border bg-[#06040f]/80 backdrop-blur-xl">
        <div className="mx-auto flex h-[72px] max-w-[1360px] items-center justify-between px-5 sm:px-8">
          <div className="flex items-center gap-3">
            <span className="grid size-9 place-items-center border border-[#b9a6ff]/50 bg-[#32009e]/40 font-mono text-sm font-bold text-[#d9ccff]">K</span>
            <span className="font-semibold tracking-tight">KisanVaani</span>
          </div>
          <Button variant="outline" size="sm" onClick={signOut} className="rounded-none border-border bg-transparent text-foreground hover:bg-[#a27bff]/10">
            Sign out
          </Button>
        </div>
      </nav>

      <div className="relative z-10 mx-auto max-w-[1360px] px-5 py-8 sm:px-8 sm:py-12">
        <header className="grid gap-6 border-b border-border pb-8 lg:grid-cols-[1fr_auto] lg:items-end">
          <div>
            <p className="mb-3 font-mono text-[11px] uppercase tracking-[0.16em] text-[#a27bff]">
              {ROLE_LABEL[principal.role]} / {principal.id}{principal.district ? ` / ${principal.district}` : ''}
            </p>
            <h1 className="text-4xl font-bold leading-none tracking-[-0.04em] sm:text-6xl">{principal.name}</h1>
          </div>
          <p className="max-w-lg text-pretty text-sm leading-6 text-muted-foreground lg:text-right">{ROLE_HINT[principal.role]}</p>
        </header>

        <div role="tablist" aria-label="Workspace sections" className="flex flex-wrap border-b border-border">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            id={`tab-${tab.id}`}
            type="button"
            role="tab"
            aria-selected={activeTab === tab.id}
            aria-controls={`panel-${tab.id}`}
            onClick={() => setActiveTab(tab.id)}
            className={`relative min-h-12 px-4 py-3 text-sm font-medium transition-colors ${
              activeTab === tab.id ? 'text-[#d9ccff]' : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            {activeTab === tab.id ? <span className="absolute bottom-0 left-4 right-4 h-px bg-[#a27bff] shadow-[0_0_12px_rgba(162,123,255,.8)]" /> : null}
            {tab.label}
          </button>
        ))}
      </div>

      {tabs.map((tab) => (
        <div
          key={tab.id}
          id={`panel-${tab.id}`}
          role="tabpanel"
          aria-labelledby={`tab-${tab.id}`}
          hidden={activeTab !== tab.id}
          className="pt-8"
        >
          {tab.id === 'assistant' ? (
            <Assistant language={principal.language} />
          ) : (
            <RecordsPanel principal={principal} />
          )}
        </div>
      ))}
      </div>
    </main>
  );
}
