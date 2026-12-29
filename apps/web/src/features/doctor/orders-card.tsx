'use client';

import type { ServiceItem } from '@eye-emr/shared';
import { useState } from 'react';
import { EntryList } from '@/components/entry-list';
import { ErrorNotice } from '@/components/error-notice';
import { EyeTag } from '@/components/eye-tag';
import { TypeAhead } from '@/components/type-ahead';
import {
  addOrder,
  removeEntry,
  useConsultationChange,
} from '@/features/consultation/consultation-api';
import type { ConsultationProps } from '@/features/consultation/consultation-api';
import { describeService, searchServices } from '@/features/masters/master-api';
import { ConsoleCard } from './console-card';
import { PickedItemForm } from './picked-item-form';

const searchInvestigations = searchServices('INVESTIGATION');

export function OrdersCard({ visitId, consultation }: ConsultationProps) {
  const [picked, setPicked] = useState<ServiceItem>();
  const add = useConsultationChange(visitId, addOrder(visitId));
  const remove = useConsultationChange(visitId, removeEntry(visitId, 'orders'));
  const close = () => {
    add.reset();
    setPicked(undefined);
  };
  return (
    <ConsoleCard title="Investigations">
      <TypeAhead
        label="Search by service or department"
        searchKey="investigations"
        search={searchInvestigations}
        describe={describeService}
        onPick={(item) => {
          add.reset();
          setPicked(item);
        }}
      />
      {picked && (
        <PickedItemForm
          key={picked.id}
          item={picked}
          action="Order"
          isSaving={add.isPending}
          onCancel={close}
          onSubmit={(eye) => {
            add.mutate({ serviceId: picked.id, ...(eye && { eye }) }, { onSuccess: close });
          }}
        />
      )}
      <ErrorNotice error={add.error ?? remove.error} />
      <EntryList
        emptyText="Nothing ordered."
        onRemove={remove.mutate}
        entries={consultation.orders.map((order) => ({
          id: order.id,
          name: order.name,
          content: (
            <>
              <span className="font-medium">{order.name}</span> <EyeTag eye={order.eye} />
            </>
          ),
        }))}
      />
    </ConsoleCard>
  );
}
