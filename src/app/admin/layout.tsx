import { LogOut } from "lucide-react";
import { requireAdmin } from "@/lib/admin";
import { signOutAction } from "@/app/actions/auth";
import { Wordmark } from "@/components/landing/wordmark";
import { Button } from "@merqo/ui/primitives";
import { AdminFrame } from "@/app/admin/admin-frame";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // Gate every /admin route: non-admins get a 404 from requireAdmin.
  await requireAdmin();

  return (
    <AdminFrame
      wordmark={<Wordmark className="text-xl" />}
      actions={
        <form action={signOutAction}>
          <Button
            type="submit"
            variant="ghost"
            size="sm"
            className="min-h-11 min-w-11 rounded-lg text-muted-foreground"
          >
            <LogOut className="size-4" />
            <span className="hidden sm:inline">Sign out</span>
            <span className="sr-only sm:hidden">Sign out</span>
          </Button>
        </form>
      }
    >
      {children}
    </AdminFrame>
  );
}
