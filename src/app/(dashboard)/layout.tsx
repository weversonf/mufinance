import { AppSidebar } from "@/components/app-sidebar"
import { AuthGuard } from "@/components/auth/auth-guard"
import { FinanceProvider } from "@/components/finance/finance-provider"
import { MarketProvider } from "@/components/market/market-provider"
import { CommandPalette } from "@/components/command-palette"
import { DynamicBreadcrumb } from "@/components/dynamic-breadcrumb"
import { GlobalAddTransaction } from "@/components/global-add-transaction"
import { MobileBottomNav } from "@/components/mobile-bottom-nav"
import { ThemeToggle } from "@/components/theme-toggle"
import { PrivacyProvider, PrivacyToggle } from "@/components/privacy-toggle"
import { DashboardCustomizerProvider } from "@/components/dashboard/dashboard-customizer-context"
import { Separator } from "@/components/ui/separator"
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar"

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <AuthGuard>
      <FinanceProvider>
        <MarketProvider>
        <DashboardCustomizerProvider>
          <PrivacyProvider>
            <SidebarProvider>
      <AppSidebar />
      <SidebarInset>
        <header className="sticky top-0 z-30 flex h-[calc(4rem+env(safe-area-inset-top))] shrink-0 items-center gap-2 border-b border-border/60 bg-background/80 pt-[env(safe-area-inset-top)] backdrop-blur-xl">
          <div className="flex items-center gap-2 px-4">
            <SidebarTrigger className="-ml-1" />
            <Separator
              orientation="vertical"
              className="mr-2 data-vertical:h-4 data-vertical:self-auto"
            />
            <div className="min-w-0 truncate">
              <DynamicBreadcrumb />
            </div>
          </div>
          <div className="ml-auto flex items-center gap-2 pr-4">
            <kbd className="pointer-events-none hidden h-6 select-none items-center gap-1 rounded border bg-muted px-2 font-mono text-[10px] font-medium text-muted-foreground sm:flex">
              <span className="text-xs">⌘</span>K
            </kbd>
            <PrivacyToggle />
            <ThemeToggle />
          </div>
        </header>
        <CommandPalette />
        <main className="flex min-w-0 flex-1 flex-col pb-24 md:pb-0">{children}</main>
        <GlobalAddTransaction />
      </SidebarInset>
      <MobileBottomNav />
          </SidebarProvider>
        </PrivacyProvider>
        </DashboardCustomizerProvider>
        </MarketProvider>
      </FinanceProvider>
    </AuthGuard>
  )
}
