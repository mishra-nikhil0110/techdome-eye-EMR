export function ErrorNotice({ error }: Readonly<{ error: Error | null }>) {
  if (!error) {
    return null;
  }
  return (
    <p role="alert" className="rounded-md bg-allergy-soft px-3 py-2 text-allergy">
      {error.message}
    </p>
  );
}
