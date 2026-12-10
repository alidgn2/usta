import { initials } from '@/lib/format';

export function Avatar({ name, color, size = 40, imageUrl }: { name: string; color: string; size?: number; imageUrl?: string }) {
  return (
    <span
      className="inline-flex items-center justify-center rounded-full font-semibold text-white shrink-0 overflow-hidden"
      style={{ backgroundColor: color, width: size, height: size, fontSize: size * 0.38 }}
    >
      {imageUrl ? <img src={imageUrl} alt="" className="w-full h-full object-cover" /> : initials(name)}
    </span>
  );
}
