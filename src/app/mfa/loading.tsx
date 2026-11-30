import { ListSkeleton } from "@merqo/ui";

export default function MfaLoading() {
  return (
    <main className="flex min-h-screen items-center justify-center p-5">
      <ListSkeleton rows={2} className="w-full max-w-md" />
    </main>
  );
}
