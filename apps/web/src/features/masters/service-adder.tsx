'use client';

import type { Eye, ServiceItem } from '@eye-emr/shared';
import { useState } from 'react';
import { TypeAhead } from '@/components/type-ahead';
import { PickedItemForm } from '@/features/doctor/picked-item-form';
import { describeService, searchExtraServices } from './master-api';

interface ServiceAdderProps {
  readonly addedIds: readonly string[];
  readonly onAdd: (service: ServiceItem, eye: Eye | null) => void;
}

export function ServiceAdder({ addedIds, onAdd }: ServiceAdderProps) {
  const [picked, setPicked] = useState<ServiceItem>();
  const isAdded = picked !== undefined && addedIds.includes(picked.id);
  const close = () => {
    setPicked(undefined);
  };
  return (
    <div className="space-y-3">
      <TypeAhead
        label="Add another service"
        searchKey="extra-services"
        search={searchExtraServices}
        describe={describeService}
        onPick={setPicked}
      />
      {isAdded && <p className="text-allergy">{picked.name} is already added.</p>}
      {picked && !isAdded && (
        <PickedItemForm
          key={picked.id}
          item={picked}
          action="Add service"
          isSaving={false}
          onCancel={close}
          onSubmit={(eye) => {
            onAdd(picked, eye ?? null);
            close();
          }}
        />
      )}
    </div>
  );
}
