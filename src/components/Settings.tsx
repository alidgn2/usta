import { Ban } from 'lucide-react';
import { BlockList } from './BlockControl';
import { blockText } from '@/help/blocks';
import type { ReactNode } from 'react';
import { ChevronDown, Contact, LockKeyhole, Settings2, ShieldCheck, UserRoundCog } from 'lucide-react';
import { copyUI as d } from '@/help/design';
import { useI18n } from '@/i18n/context';
import { PasswordEditor } from './PasswordEditor';
import { PhoneEditor } from './PhoneEditor';
import { AccountRemoval } from './AccountRemoval';

export function Settings({
  account,
  verification,
  children,
}: {
  account?: ReactNode;
  verification?: ReactNode;
  children: ReactNode;
}) {
  const { lang, t } = useI18n();
  const groups = [
    {
      title: d.account[lang],
      icon: Contact,
      body: (
        <>
          {account}
          <PhoneEditor />
        </>
      ),
    },
    { title: d.security[lang], icon: LockKeyhole, body: <PasswordEditor /> },
    { title: t('prov.verification'), icon: ShieldCheck, body: verification },
    { title: blockText.list[lang], icon: Ban, body: <BlockList /> },
    { title: d.privacy[lang], icon: UserRoundCog, body: <AccountRemoval /> },
  ];
  return (
    <section className="mt-6">
      <h2 className="flex items-center gap-2 text-xl font-bold mb-4">
        <Settings2 size={20} />
        {d.settings[lang]}
      </h2>
      <div className="card px-5 divide-y divide-forest-100">
        {groups.map(
          ({ title, icon: Icon, body }) =>
            body && (
              <details key={title} className="group">
                <summary className="list-none cursor-pointer py-4 flex items-center gap-3 text-sm font-semibold">
                  <span className="p-2 bg-forest-50 text-forest-700 rounded-xl">
                    <Icon size={19} />
                  </span>
                  {title}
                  <ChevronDown className="ml-auto group-open:rotate-180" size={18} />
                </summary>
                <div className="pb-5 max-w-2xl [&>*:first-child]:mt-0 [&>*:first-child]:border-t-0 [&>*:first-child]:pt-0">
                  {body}
                </div>
              </details>
            ),
        )}
      </div>
      {children}
    </section>
  );
}
