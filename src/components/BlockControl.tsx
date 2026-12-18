import { Ban, UserCheck } from 'lucide-react';
import { blockText as c, useBlocks, type Blocks } from '@/help/blocks';
import { useI18n } from '@/i18n/context';
import { supabase } from '@/lib/supabase';
import { useCounts } from '@/hooks/useCounts';

export function BlockControl({
  blocks,
  name,
  offer,
  compact = false,
}: {
  blocks: Blocks;
  name: string;
  offer: string;
  compact?: boolean;
}) {
  const { lang } = useI18n();
  const { refresh } = useCounts();
  const own = blocks.forOffer(offer)?.block_id;
  const title = own ? c.unblock[lang] : c.block[lang];
  if (blocks.error)
    return (
      <button
        type="button"
        className="btn-ghost px-2 text-sm"
        title={c.error[lang]}
        onClick={() => void blocks.refresh()}
      >
        {c.retry[lang]}
      </button>
    );
  async function toggle() {
    if (!window.confirm(name + ' · ' + title + '\n\n' + (own ? c.undo[lang] : c.detail[lang]))) return;
    if (await blocks.change(offer, own)) refresh();
    else window.alert(c.error[lang]);
  }
  return (
    <button
      type="button"
      className={'btn-ghost shrink-0 px-2 text-sm ' + (own ? 'text-forest-700' : 'text-[#9a4128]')}
      aria-label={title + ' · ' + name}
      title={title}
      disabled={!blocks.ready || blocks.busy}
      onClick={() => void toggle()}
    >
      {own ? <UserCheck size={18} /> : <Ban size={18} />}
      <span className={compact ? 'hidden lg:inline' : ''}>{title}</span>
    </button>
  );
}
export function BlockList() {
  const { lang } = useI18n();
  const blocks = useBlocks(supabase);
  if (blocks.error)
    return (
      <p role="alert">
        {c.error[lang]}{' '}
        <button className="underline" onClick={() => void blocks.refresh()}>
          {c.retry[lang]}
        </button>
      </p>
    );
  return (
    <div className="divide-y divide-forest-100">
      {blocks.mine.length === 0 && (
        <p className="text-sm text-forest-600">{blocks.ready ? c.empty[lang] : '…'}</p>
      )}
      {blocks.mine.map((row) => (
        <div key={row.block_id} className="flex items-center gap-2 justify-between flex-wrap py-2">
          <span className="break-words min-w-0">{row.label}</span>
          <BlockControl blocks={blocks} offer={row.offer_id} name={row.label ?? ''} />
        </div>
      ))}
    </div>
  );
}
