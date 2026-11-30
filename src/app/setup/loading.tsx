import { ListSkeleton } from "@merqo/ui";
import { LoadingHeader } from "@/components/loading-header";

export default function SetupLoading() {
  return (
    <main className="mx-auto flex min-h-screen max-w-lg flex-col space-y-6 p-5 md:max-w-4xl">
      <LoadingHeader eyebrow={false} description={false} />
      <ListSkeleton rows={2} />
    </main>
  );
}
