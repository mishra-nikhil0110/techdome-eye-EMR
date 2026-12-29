import { Button } from '@/components/button';
import { ErrorNotice } from '@/components/error-notice';

interface FormActionsProps {
  readonly error: Error | null;
  readonly isSaving: boolean;
  readonly onCancel: () => void;
}

export function FormActions({ error, isSaving, onCancel }: FormActionsProps) {
  return (
    <>
      <ErrorNotice error={error} />
      <div className="flex gap-3">
        <Button type="submit" disabled={isSaving}>
          Save
        </Button>
        <Button variant="secondary" onClick={onCancel}>
          Cancel
        </Button>
      </div>
    </>
  );
}
