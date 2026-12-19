import Link from "next/link";
import { ArrowRight, Banknote, CalendarDays, Landmark, LayoutGrid, Megaphone, Receipt, UserPlus, type LucideIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { ConfirmActionButton } from "@/components/ui/confirm-action-button";

interface QuickLink {
  href: string;
  // The page in the role's menu this action belongs to: shown only when
  // the role can open that page (the page and API decide the rest).
  page: string;
  label: string;
  icon: LucideIcon;
}

const LINKS: QuickLink[] = [
  { href: "/employees/new", page: "/employees", label: "Add Employee", icon: UserPlus },
  { href: "/payroll/new", page: "/payroll", label: "Run Payroll", icon: Banknote },
  { href: "/invoices", page: "/invoices", label: "New Invoice", icon: Receipt },
  { href: "/general-ledger", page: "/general-ledger", label: "Journal Entry", icon: Landmark },
  { href: "/leave", page: "/leave", label: "Manage Leave", icon: CalendarDays },
  { href: "/feature-map", page: "/feature-map", label: "All Modules", icon: LayoutGrid },
];

export function QuickActions({
  pages,
  onAnnounce,
  onRunReminders,
}: {
  pages: Set<string>;
  onAnnounce: () => void;
  onRunReminders: () => Promise<void>;
}) {
  const links = LINKS.filter((link) => pages.has(link.page));
  return (
    <section aria-labelledby="quick-actions" className="dashboard-panel min-w-0 p-5">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 id="quick-actions" className="text-sm font-extrabold text-ink">Quick actions</h2>
        <Link href="/feature-map" className="text-[11px] font-bold text-primary hover:underline">All modules</Link>
      </div>
      <div className="grid grid-cols-2 gap-2.5">
        {links.map((link) => {
          const Icon = link.icon;
          return (
            <Link
              key={link.href}
              href={link.href}
              className="group flex min-h-[88px] flex-col items-start justify-between rounded-xl border border-border bg-surface-muted/70 p-3 transition-colors hover:border-primary/35 hover:bg-primary-tint/50"
            >
              <span className="inline-flex size-8 items-center justify-center rounded-lg bg-primary-tint text-primary">
                <Icon size={17} strokeWidth={2} aria-hidden="true" />
              </span>
              <span className="text-[12px] font-bold leading-tight text-ink group-hover:text-primary">{link.label}</span>
            </Link>
          );
        })}
        <button
          type="button"
          onClick={onAnnounce}
          className="flex min-h-[88px] flex-col items-start justify-between rounded-xl border border-border bg-surface-muted/70 p-3 text-left transition-colors hover:border-primary/35 hover:bg-primary-tint/50"
        >
          <span className="inline-flex size-8 items-center justify-center rounded-lg bg-primary-tint text-primary">
            <Megaphone size={17} strokeWidth={2} aria-hidden="true" />
          </span>
          <span className="text-[12px] font-bold leading-tight text-ink">Send announcement</span>
        </button>
        <div className="col-span-2">
          <ConfirmActionButton
            action={onRunReminders}
            label="Run reminders"
            tone="primary"
            confirmTitle="Run the reminder job now?"
            confirmMessage="Notifies admins/payroll managers of upcoming statutory deadlines and stale approval requests. Intended to run on a schedule externally, but safe to trigger on demand."
            confirmLabel="Run"
          />
        </div>
      </div>
    </section>
  );
}
