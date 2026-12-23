import { Mail } from 'lucide-react';
import { InstallAppButton } from './InstallAppButton';

export function TrustNoteFooter() {
  return (
    <footer className="w-full pt-2 pb-6 text-center space-y-3">
      <p className="text-xs font-medium text-[#78716C] not-italic">
        Free to browse • No login required
      </p>

      <div className="flex flex-col items-center justify-center gap-2.5">
        <InstallAppButton />

        <a
          href="mailto:hornbillaistudio@gmail.com"
          aria-label="Email Hornbill AI Studio at hornbillaistudio@gmail.com"
          className="w-full min-h-[48px] px-4 py-2.5 rounded-xl bg-[#F3ECE1] hover:bg-[#EFE9DF] border border-[#E8E2D9] text-[#1C1917] not-italic inline-flex items-center justify-center gap-2.5 transition-colors"
        >
          <Mail className="w-4 h-4 text-[#15803D] shrink-0" />
          <span className="flex flex-col items-center leading-tight min-w-0">
            <span className="text-xs font-bold text-[#15803D]">Email Us</span>
            <span className="text-sm font-semibold text-[#1C1917] break-words">
              hornbillaistudio@gmail.com
            </span>
          </span>
        </a>

        <a
          href="https://sky.hornbillaistudio.in"
          target="_blank"
          rel="noopener noreferrer"
          className="text-xs font-semibold text-[#57534E] hover:text-[#15803D] underline underline-offset-4 not-italic"
        >
          sky.hornbillaistudio.in
        </a>
      </div>
    </footer>
  );
}
