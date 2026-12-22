import { PhoneCall } from 'lucide-react';
import { urgent } from '@/help/emergency';
import {copyUI as d} from '@/help/design';
import { InboxCounts, Unread } from './InboxCounts';
import { type ReactNode, useState } from 'react';
import { useI18n } from '@/i18n/context';
import {
  LayoutDashboard, FilePlus2, Inbox, MessageSquare, Star, Wallet, User as UserIcon, ChevronDown, Users, Wrench, ShieldAlert, Settings,
} from 'lucide-react';

export type CustomerTab = 'overview' | 'create' | 'requests' | 'messages' | 'reviews' | 'profile';

interface TabDef {
  key: CustomerTab;
  label: string;
  icon: typeof LayoutDashboard;
}

export function CustomerSidebar({
  tab, onTab, children,
}: { tab: CustomerTab; onTab: (t: CustomerTab) => void; children?: ReactNode }) {
  const { t } = useI18n();
  const tabs: TabDef[] = [
    { key: 'overview', label: t('dash.overview'), icon: LayoutDashboard },
    { key: 'create', label: t('dash.createRequest'), icon: FilePlus2 },
    { key: 'requests', label: t('dash.myRequests'), icon: Inbox },
    { key: 'messages', label: t('dash.messages'), icon: MessageSquare },
    { key: 'reviews', label: t('dash.reviews'), icon: Star },
    { key: 'profile', label: t('dash.profile'), icon: UserIcon },
  ];
  return <InboxCounts panel="customer"><DashShell tabs={tabs} tab={tab} onTab={onTab}>{children}</DashShell></InboxCounts>;
}

export type ProviderTab = 'overview' | 'browse' | 'offers' | 'messages' | 'payments' | 'profile';

export function ProviderSidebar({
  tab, onTab, children,
}: { tab: ProviderTab; label?: string; onTab: (t: ProviderTab) => void; children?: ReactNode }) {
  const { t,lang } = useI18n();
  const tabs: { key: ProviderTab; label: string; icon: typeof LayoutDashboard }[] = [
    { key: 'browse', label: d.jobs[lang], icon: Inbox },
    { key: 'overview', label: t('dash.overview'), icon: LayoutDashboard },
    { key: 'offers', label: t('dash.sentOffers'), icon: FilePlus2 },
    { key: 'messages', label: t('dash.messages'), icon: MessageSquare },
    { key: 'payments', label: t('wallet.title'), icon: Wallet },
    { key: 'profile', label: t('dash.profile'), icon: UserIcon },
  ];
  return <InboxCounts panel="provider"><DashShell tabs={tabs} tab={tab} onTab={onTab}>{children}</DashShell></InboxCounts>;
}

export type AdminTab = 'overview' | 'customers' | 'providers' | 'requests' | 'offers' | 'reviews' | 'complaints' | 'emergency' | 'revenue' | 'profile';

export function AdminSidebar({
  tab, onTab, children,
}: { tab: AdminTab; onTab: (t: AdminTab) => void; children?: ReactNode }) {
  const { t, lang } = useI18n();
  const tabs: { key: AdminTab; label: string; icon: typeof LayoutDashboard }[] = [
    { key: 'overview', label: t('dash.overview'), icon: LayoutDashboard },
    { key: 'customers', label: t('dash.customers'), icon: Users },
    { key: 'providers', label: t('dash.providers'), icon: Wrench },
    { key: 'requests', label: t('dash.allRequests'), icon: Inbox },
    { key: 'offers', label: t('dash.allOffers'), icon: FilePlus2 },
    { key: 'reviews', label: t('dash.reviews'), icon: Star },
    { key: 'complaints', label: t('dash.complaints'), icon: ShieldAlert },
    { key: 'emergency', label: urgent.title[lang], icon: PhoneCall },
    { key: 'revenue', label: t('dash.revenue'), icon: Wallet },
    { key: 'profile', label: t('dash.profile'), icon: Settings },
  ];
  return <DashShell tabs={tabs} tab={tab} onTab={onTab}>{children}</DashShell>;
}

function DashShell<T extends string>({
  tabs, tab, onTab, children,
}: {
  tabs: { key: T; label: string; icon: typeof LayoutDashboard }[];
  tab: T;
  onTab: (t: T) => void;
  children?: ReactNode;
}) {
  const [mobileNav, setMobileNav] = useState(false);
  const active = tabs.find((x) => x.key === tab);
  return (
    <div className="dashboard mx-auto max-w-7xl px-4 sm:px-6 py-6 lg:py-10">
      {/* Mobile tab selector */}
      <div className="md:hidden mb-4">
        <button
          onClick={() => setMobileNav((o) => !o)}
          aria-expanded={mobileNav}
          className="flex items-center justify-between w-full card px-4 py-3 font-medium text-forest-800"
        >
          <span className="flex items-center gap-2">
            {active && <active.icon size={18} />}
            {active?.label}<Unread />
          </span>
          <ChevronDown size={18} className={`transition-transform ${mobileNav ? 'rotate-180' : ''}`} />
        </button>
        {mobileNav && (
          <div className="card mt-2 p-2 animate-slide-up">
            {tabs.map((x) => (
              <TabButton key={x.key} tab={x} active={tab === x.key} onClick={() => { onTab(x.key); setMobileNav(false); }} />
            ))}
          </div>
        )}
      </div>

      <div className="flex gap-6 lg:gap-9">
        {/* Desktop sidebar */}
        <aside className="hidden md:block w-56 shrink-0">
          <nav className="card p-3 sticky top-24 space-y-1">
            {tabs.map((x) => (
              <TabButton key={x.key} tab={x} active={tab === x.key} onClick={() => onTab(x.key)} />
            ))}
          </nav>
        </aside>

        {/* Content */}
        <main className="flex-1 min-w-0 animate-fade-in">{children}</main>
      </div>
    </div>
  );
}

function TabButton<T extends string>({
  tab, active, onClick,
}: { tab: { key: T; label: string; icon: typeof LayoutDashboard }; active: boolean; onClick: () => void }) {
  const Icon = tab.icon;
  return (
    <button
      onClick={onClick}
      aria-current={active ? "page" : undefined} className={`flex items-center gap-3 w-full px-3 py-3.5 rounded-xl text-sm font-medium transition-colors text-left ${
        active ? 'bg-[#e7f2eb] text-[#1e513e] font-semibold' : 'text-forest-600 hover:bg-forest-50'
      }`}
    >
      <Icon size={18} className="shrink-0" />
      <span className="break-words min-w-0">{tab.label}</span>{tab.key === 'messages' && <Unread />}
    </button>
  );
}
