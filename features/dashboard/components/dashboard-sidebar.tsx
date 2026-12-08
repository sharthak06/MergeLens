import Link from "next/link";
import { ArrowCircleUp } from "@phosphor-icons/react/dist/ssr";

import { MergeLensMark } from "@/components/brand/mergelens-logo";
import type { SubscriptionPlan } from "@/features/dashboard/lib/types";
import { PLAN_DETAILS } from "@/features/settings/lib/plan-details";


import { DASHBOARD_ROUTES } from "@/features/dashboard/lib/routes";
import { DashboardNav } from "@/features/dashboard/components/dashboard-nav";
import { SidebarUserButton } from "@/features/dashboard/components/sidebar-user-button";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
  SidebarSeparator,
} from "@/components/ui/sidebar";
import { UserMenuUser } from "@/features/auth/components/user-menu";

type DashboardSidebarProps = {
  user: UserMenuUser;
  plan?: SubscriptionPlan;
};

// Defaults to "free": a default that silently claims Pro fails generous.
export function DashboardSidebar({
  user,
  plan = "free",
}: DashboardSidebarProps) {
  const planLabel = PLAN_DETAILS[plan].label;

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              size="lg"
              tooltip="MergeLens"
              render={
                <Link href={DASHBOARD_ROUTES.overview}>
                  {/* The mark is decorative — "MergeLens" is right next to it. */}
                  <MergeLensMark className="size-7 shrink-0" aria-hidden />
                  <span className="grid flex-1 text-left leading-tight group-data-[collapsible=icon]:hidden">
                    <span className="truncate font-medium">
                      Merge<span className="text-primary">Lens</span>
                    </span>
                  </span>
                </Link>
              }
            />
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent>
        <DashboardNav />
      </SidebarContent>
      <SidebarFooter>
        {plan === "free" ? (
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton
                className="h-9 text-sm"
                tooltip="Upgrade to Pro"
                render={
                  <Link href={DASHBOARD_ROUTES.settings}>
                    <ArrowCircleUp aria-hidden />
                    <span>Upgrade to Pro</span>
                  </Link>
                }
              />
            </SidebarMenuItem>
          </SidebarMenu>
        ) : null}
        <SidebarSeparator />
        <SidebarUserButton user={user} plan={planLabel} />
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  );
}
