/** The roof and open P form one continuous mark: a place and a helping hand. */
export function BrandMark({ className = '' }: { className?: string }) {
  return <svg viewBox="0 0 48 48" fill="none" aria-hidden="true" className={className}>
    <path d="M7 21 23.8 7 41 21" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M14 19.5V40m0-19.5h10.2c4.9 0 7.8 2.5 7.8 6.4 0 4.2-3 6.6-7.8 6.6H14" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M34 30.5v8.3" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" />
  </svg>;
}

export function Brand({ compact = false }: { compact?: boolean }) {
  return <span className="inline-flex items-center gap-2.5 text-forest-900">
    <span className={`inline-flex shrink-0 items-center justify-center rounded-xl bg-forest-700 text-white ${compact ? 'h-8 w-8' : 'h-10 w-10'}`}><BrandMark className="h-[72%] w-[72%]" /></span>
    <span className={`font-display font-extrabold tracking-[-0.045em] ${compact ? 'text-lg' : 'text-xl'}`}>PRISKOČI<span className="text-sand-600">.</span></span>
  </span>;
}
