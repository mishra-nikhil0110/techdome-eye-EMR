'use client';

import { useState } from 'react';
import { ChoiceGroup } from '@/components/choice-group';
import { ComplaintMaster } from './complaint-form';
import { MedicineMaster } from './medicine-form';
import { RateList } from './rate-list';
import { ServiceMaster } from './service-form';

const TABS = {
  services: { label: 'Services', Panel: ServiceMaster },
  rates: { label: 'Rate list', Panel: RateList },
  complaints: { label: 'Complaints', Panel: ComplaintMaster },
  medicines: { label: 'Medicines', Panel: MedicineMaster },
} as const;

type Tab = keyof typeof TABS;

const TAB_NAMES = Object.keys(TABS) as Tab[];
const TAB_LABELS: Readonly<Record<Tab, string>> = {
  services: TABS.services.label,
  rates: TABS.rates.label,
  complaints: TABS.complaints.label,
  medicines: TABS.medicines.label,
};

export function AdminConsole() {
  const [tab, setTab] = useState<Tab>('services');
  const { Panel } = TABS[tab];
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Masters</h1>
      <ChoiceGroup
        label="Master list"
        options={TAB_NAMES}
        labels={TAB_LABELS}
        value={tab}
        onChange={setTab}
      />
      <Panel />
    </div>
  );
}
