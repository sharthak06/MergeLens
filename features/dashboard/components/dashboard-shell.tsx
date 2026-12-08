
import { TooltipProvider } from "@/components/ui/tooltip";
import { DashboardSidebar } from "@/features/dashboard/components/dashboard-sidebar"
import {
  SidebarInset,
  SidebarProvider,
} from "@/components/ui/sidebar";
import { UserMenuUser } from "@/features/auth/components/user-menu";
import type { SubscriptionPlan } from "@/features/dashboard/lib/types";

type DashboardShellProps = {
  children: React.ReactNode;
  user: UserMenuUser;
  plan?: SubscriptionPlan;
};

export function DashboardShell({
  children,
  user,
  plan,
}: DashboardShellProps) {
  return (
    <TooltipProvider>
      {/* 17.5rem instead of the 16rem default: the nav rows are h-9, and at
          16rem the column read as wide and empty around small items. */}
      <SidebarProvider
        style={{ "--sidebar-width": "17.5rem" } as React.CSSProperties}
      >
        <DashboardSidebar user={user} plan={plan} />
        <SidebarInset className="min-h-svh">{children}</SidebarInset>
      </SidebarProvider>
    </TooltipProvider>
  );
}
