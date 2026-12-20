import { ExternalLink, MessageCircle } from 'lucide-react';

interface SkyBillboardSlotProps {
  compact?: boolean;
}

export function SkyBillboardSlot({ compact = false }: SkyBillboardSlotProps) {
  return (
    <aside
      aria-label="Sky Billboard Commercial Slot"
      className={`w-full rounded-2xl bg-[#FFFFFF] border border-[#E8E2D9] ${
        compact ? 'p-3.5' : 'p-4'
      } shadow-xs space-y-2.5`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="space-y-0.5">
          <span className="inline-block text-[10px] font-bold uppercase tracking-[0.16em] text-[#B8860B]">
            Sky Billboard • Paid Spotlight
          </span>
          <h3 className="text-sm font-bold text-[#1F2421]">
            Reach Chümoukedima, Dimapur &amp; Kohima
          </h3>
          <p className="text-xs text-[#57534E] leading-relaxed">
            Feature your local business, event, or launch on{' '}
            <a
              href="https://sky.hornbillaistudio.in"
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-[#B8860B] underline underline-offset-2"
            >
              sky.hornbillaistudio.in
            </a>
            .
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <a
          href="https://wa.me/919862009008?text=Hi%20Hornbill%20AI%20Studio%2C%20I%20would%20like%20to%20enquire%20about%20a%20Sky%20Billboard%20spot."
          target="_blank"
          rel="noopener noreferrer"
          className="flex-1 min-h-[42px] px-3 rounded-xl bg-[#B8860B] hover:bg-[#9E7309] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors"
        >
          <MessageCircle className="w-3.5 h-3.5" />
          <span>Advertise Here</span>
        </a>
        <a
          href="https://sky.hornbillaistudio.in"
          target="_blank"
          rel="noopener noreferrer"
          className="min-h-[42px] px-3 rounded-xl border border-[#E8E2D9] bg-[#FAF7F2] hover:bg-[#F3ECE1] text-[#1F2421] text-xs font-semibold inline-flex items-center justify-center gap-1 transition-colors"
        >
          <span>View Sky</span>
          <ExternalLink className="w-3.5 h-3.5" />
        </a>
      </div>
    </aside>
  );
}
