import { MessageCircle } from 'lucide-react';

export function TrustNoteFooter() {
  return (
    <div className="w-full pt-2 pb-4 flex flex-col items-center gap-1.5 text-center">
      <p className="text-[11px] font-medium text-[#78716C]">
        Free to browse • No login required
      </p>
      <a
        href="https://wa.me/919862009008?text=Hi%2C%20I%20want%20to%20enquire%20about%20Sky%20Billboard%20on%20Hornbill%20AI%20Studio."
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#B8860B] hover:underline underline-offset-4"
      >
        <MessageCircle className="w-3 h-3" />
        <span>Sky Billboard Enquiry</span>
      </a>
    </div>
  );
}
