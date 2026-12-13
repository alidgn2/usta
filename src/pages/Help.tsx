import { ChevronDown, FileText, HelpCircle, Lock, Mail, MessageSquare, Printer, Search, Shield, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { groups, titles, topics, ui, type Group, type Topic } from '@/help/topics';
import { documents, matches } from '@/help/content';
import { useI18n } from '@/i18n/context';

const icons = { help: HelpCircle, terms: FileText, privacy: Lock, communication: MessageSquare, security: Shield, contact: Mail };

export default function Help({ topic }: { topic: Topic }) {
  const { lang } = useI18n();
  const [query, setQuery] = useState('');
  const [group, setGroup] = useState<Group>('all');
  const results = matches(query, group, lang);
  const title = titles[topic][lang];
  useEffect(() => {
    const previous = document.title;
    document.title = title + ' · PRISKOČI';
    window.scrollTo({ top: 0, behavior: 'instant' });
    return () => { document.title = previous; };
  }, [title]);

  return <main className="mx-auto max-w-6xl px-4 sm:px-6 py-7 sm:py-12 grid items-start gap-6 md:grid-cols-[16rem_minmax(0,1fr)] md:gap-12 print:block">
    <nav className="md:sticky md:top-24 print:hidden" aria-label={ui.center[lang]}>
      <p className="font-bold text-forest-900 mb-3">{ui.center[lang]}</p>
      <div className="grid grid-cols-2 md:grid-cols-1 gap-1">
        {topics.map(key => {
          const Icon = icons[key];
          return <a key={key} href={'#' + key} aria-current={topic === key ? 'page' : undefined}
            className={'flex items-center min-h-12 gap-2 p-2.5 rounded-xl font-medium text-sm [overflow-wrap:anywhere] ' +
              (topic === key ? 'bg-forest-700 text-white' : 'text-forest-700 hover:bg-forest-50')}>
            <Icon size={17} className="shrink-0" />{titles[key][lang]}
          </a>;
        })}
      </div>
    </nav>
    <article className="min-w-0 max-w-3xl [overflow-wrap:anywhere]">
      <p className="text-xs font-bold tracking-widest text-forest-600">PRISKOČI</p>
      <h1 className="text-3xl font-bold mt-2 mb-6">{title}</h1>
      {topic === 'help' ? <>
        <div className="relative">
          <Search aria-hidden className="absolute top-3.5 left-4 text-forest-500" size={20} />
          <input type="text" role="searchbox" className="input pl-12 pr-12 min-h-12" value={query}
            aria-label={ui.search[lang]} placeholder={ui.search[lang]} onChange={event => setQuery(event.target.value)} />
          {query && <button className="absolute top-0 right-0 p-3.5" aria-label={ui.clear[lang]} onClick={() => setQuery('')}><X size={20} /></button>}
        </div>
        <div className="flex flex-wrap gap-2 my-5">
          {groups.map(value => <button key={value} aria-pressed={value === group} onClick={() => setGroup(value)}
            className={'rounded-full px-4 min-h-11 text-sm font-semibold ' + (value === group ? 'bg-forest-700 text-white' : 'bg-forest-50 text-forest-700 hover:bg-forest-100')}>
            {ui[value][lang]}
          </button>)}
        </div>
        <div className="border-t border-forest-100">
          {!results.length && <p role="status" className="py-6 text-forest-600">{ui.none[lang]}</p>}
          {results.map(row => <details key={row.title.cnr} className="group border-b border-forest-100">
            <summary className="flex cursor-pointer list-none items-center gap-4 justify-between py-5 font-semibold text-forest-900 hover:text-forest-600 [&::-webkit-details-marker]:hidden">
              {row.title[lang]}<ChevronDown aria-hidden size={19} className="shrink-0 motion-safe:transition-transform group-open:rotate-180" />
            </summary>
            <p className="pb-5 pr-4 text-forest-700 leading-7">{row.body[lang]}</p>
          </details>)}
        </div>
      </> : <>
        <p className="bg-amber-50 border-l-4 border-amber-600 px-4 py-3 text-amber-950 text-sm leading-6">{ui.draft[lang]}</p>
        {documents[topic].map(section => <section key={section.title.cnr} className="my-7">
          <h2 className="font-bold text-lg mb-2 break-after-avoid">{section.title[lang]}</h2>
          <p className="text-forest-700 leading-7">{section.body[lang]}</p>
        </section>)}
        <div className="flex flex-wrap gap-4 items-center font-semibold underline text-forest-700">
          {topic !== 'contact' && <a href="#contact">{titles.contact[lang]}</a>}
          {(topic === 'privacy' || topic === 'contact') && <a href="https://www.azlp.me/me/propisi" target="_blank" rel="noopener noreferrer">AZLP ↗</a>}
          {(topic === 'terms' || topic === 'contact') && <a href="https://www.sluzbenilist.me/registri/390438/download" target="_blank" rel="noopener noreferrer">Službeni list CG 12/2026 ↗</a>}
        </div>
        <button className="mt-6 flex items-center gap-2 min-h-11 font-medium text-forest-700 print:hidden" onClick={() => window.print()}>
          <Printer size={18} />{ui.print[lang]}
        </button>
      </>}
    </article>
  </main>;
}
