export function TrustNoteFooter() {
  return (
    <footer className="w-full pt-2 pb-6 text-center space-y-1.5">
      <p className="text-xs font-medium text-[#78716C]">
        Free to browse • No login required
      </p>
      <div className="flex items-center justify-center gap-4 text-xs font-semibold text-[#57534E]">
        <a
          href="https://sky.hornbillaistudio.in"
          target="_blank"
          rel="noopener noreferrer"
          className="hover:text-[#15803D] underline underline-offset-4"
        >
          sky.hornbillaistudio.in
        </a>
        <span className="text-[#D6CFC4]">•</span>
        <a
          href="https://wa.me/919862009008"
          target="_blank"
          rel="noopener noreferrer"
          className="hover:text-[#15803D] underline underline-offset-4"
        >
          WhatsApp Enquiry
        </a>
      </div>
    </footer>
  );
}
