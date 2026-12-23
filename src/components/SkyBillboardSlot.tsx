import { ExternalLink, Mail } from 'lucide-react';

interface SkyBillboardSlotProps {
  compact?: boolean;
}

export function SkyBillboardSlot({ compact = false }: SkyBillboardSlotProps) {
  return (
    <aside
      aria-label="Sky Billboard Commercial Slot"
      className={`w-full rounded-2xl bg-[#FFFFFF] border border-[#E8E2D9] ${
        compact ? 'p-4' : 'p-4'
      } shadow-xs space-y-3`}
    >
      <div className="space-y-1">
        <span className="inline-block text-[11px] font-bold uppercase tracking-[0.14em] text-[#15803D]">
          Sky Billboard • Local Spotlight
        </span>
        <h3 className="text-base font-bold text-[#1C1917]">
          Reach Chümoukedima, Dimapur &amp; Kohima
        </h3>
        <p className="text-xs text-[#57534E] leading-relaxed">
          Free to browse • No login required. Feature your business or launch on{' '}
          <a
            href="https://sky.hornbillaistudio.in"
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold text-[#15803D] underline underline-offset-2"
          >
            sky.hornbillaistudio.in
          </a>
          .
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        <a
          href="mailto:hornbillaistudio@gmail.com?subject=SKY%20Billboard%20Enquiry%20-%20live.hornbillaistudio.in"
          aria-label="Email Hornbill AI Studio to advertise at hornbillaistudio@gmail.com"
          className="min-h-[48px] px-3 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white text-base font-bold not-italic inline-flex items-center justify-center gap-2 transition-colors text-center"
        >
          <Mail className="w-4 h-4 shrink-0" />
          <span>Advertise via Email</span>
        </a>
        <a
          href="https://sky.hornbillaistudio.in"
          target="_blank"
          rel="noopener noreferrer"
          className="min-h-[48px] px-3 rounded-xl border border-[#E8E2D9] bg-[#EFE9DF] hover:bg-[#E5DDD0] text-[#1C1917] text-base font-semibold not-italic inline-flex items-center justify-center gap-1.5 transition-colors"
        >
          <span>View Sky</span>
          <ExternalLink className="w-4 h-4 shrink-0" />
        </a>
      </div>
    </aside>
  );
}
