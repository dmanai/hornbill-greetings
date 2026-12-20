import { useRef, useState, type ChangeEvent } from 'react';
import { CheckCircle2, ImagePlus, Loader2, Trash2, AlertCircle } from 'lucide-react';
import { compressGreetingImage } from '../lib/imageCompression';

interface UnifiedPhotoUploadProps {
  value?: string;
  sizeKb?: number | null;
  label?: string;
  helperText?: string;
  onChange: (dataUrl: string | undefined, sizeKb: number | null) => void;
  onError?: (message: string) => void;
}

const MAX_BYTES = 150 * 1024;

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Could not read image file.'));
    reader.readAsDataURL(file);
  });
}

export function UnifiedPhotoUpload({
  value,
  sizeKb,
  label = 'Add Photo (Optional)',
  helperText = 'Max 150 KB • JPEG, PNG, or WebP',
  onChange,
  onError,
}: UnifiedPhotoUploadProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [pendingLargeFile, setPendingLargeFile] = useState<File | null>(null);
  const [pendingLargeKb, setPendingLargeKb] = useState<number | null>(null);
  const [compressing, setCompressing] = useState(false);

  const handleFilePick = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/') || file.type === 'image/gif') {
      onError?.('Please choose a JPEG, PNG, or WebP photo.');
      if (inputRef.current) inputRef.current.value = '';
      return;
    }

    if (file.size <= MAX_BYTES) {
      try {
        const dataUrl = await readFileAsDataUrl(file);
        const kb = Math.max(1, Math.round(file.size / 1024));
        setPendingLargeFile(null);
        setPendingLargeKb(null);
        onChange(dataUrl, kb);
      } catch (err) {
        onError?.(err instanceof Error ? err.message : 'Unable to read photo.');
      } finally {
        if (inputRef.current) inputRef.current.value = '';
      }
      return;
    }

    // File > 150 KB -> offer inline 1-tap client-side compression
    setPendingLargeFile(file);
    setPendingLargeKb(Math.round(file.size / 1024));
    if (inputRef.current) inputRef.current.value = '';
  };

  const handleCompressPending = async () => {
    if (!pendingLargeFile) return;
    setCompressing(true);
    try {
      const compressed = await compressGreetingImage(pendingLargeFile, 'card916');
      setPendingLargeFile(null);
      setPendingLargeKb(null);
      onChange(compressed.dataUrl, compressed.sizeKb);
    } catch (err) {
      onError?.(err instanceof Error ? err.message : 'Unable to compress photo under 150 KB.');
    } finally {
      setCompressing(false);
    }
  };

  const handleRemove = () => {
    setPendingLargeFile(null);
    setPendingLargeKb(null);
    onChange(undefined, null);
    if (inputRef.current) inputRef.current.value = '';
  };

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm font-bold text-[#1C1917]">{label}</span>
        <span className="text-xs font-medium text-[#78716C]">{helperText}</span>
      </div>

      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        onChange={handleFilePick}
        className="hidden"
      />

      {pendingLargeFile && pendingLargeKb !== null && (
        <div className="rounded-2xl border border-[#D97706]/50 bg-[#FEF3C7]/60 p-3.5 space-y-2.5">
          <div className="flex items-start gap-2 text-xs font-semibold text-[#92400E]">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>
              Selected photo is {pendingLargeKb} KB (over 150 KB limit). Compress it on your phone to keep sharing instant.
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={compressing}
              onClick={handleCompressPending}
              className="flex-1 min-h-[48px] px-4 rounded-xl bg-[#15803D] hover:bg-[#166534] disabled:opacity-60 text-white text-sm font-bold inline-flex items-center justify-center gap-2"
            >
              {compressing ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
              <span>{compressing ? 'Compressing...' : 'Tap to compress'}</span>
            </button>
            <button
              type="button"
              onClick={handleRemove}
              className="min-h-[48px] px-3.5 rounded-xl bg-[#EFE9DF] border border-[#E8E2D9] text-sm font-semibold text-[#1C1917]"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {!value && !pendingLargeFile && (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className="w-full min-h-[48px] px-4 rounded-xl bg-[#EFE9DF] hover:bg-[#E5DDD0] border border-[#D6CFC4] text-[#1C1917] text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors"
        >
          <ImagePlus className="w-4 h-4 text-[#15803D]" />
          <span>Choose Photo</span>
        </button>
      )}

      {value && !pendingLargeFile && (
        <div className="rounded-2xl bg-[#FAF7F2] border border-[#E8E2D9] p-3 space-y-2.5">
          <div className="flex items-center gap-3">
            <img
              src={value}
              alt="Uploaded preview"
              className="w-14 h-14 rounded-xl object-cover border border-[#E8E2D9] shrink-0"
            />
            <div className="min-w-0">
              <p className="inline-flex items-center gap-1.5 text-sm font-bold text-[#15803D]">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{sizeKb ? `${sizeKb} KB • Good to share` : 'Good to share'}</span>
              </p>
              <p className="text-xs text-[#78716C] mt-0.5">Ready for fast WhatsApp loading</p>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              className="min-h-[48px] px-3 rounded-xl bg-[#EFE9DF] hover:bg-[#E5DDD0] border border-[#E8E2D9] text-sm font-semibold text-[#1C1917] inline-flex items-center justify-center gap-1.5"
            >
              <ImagePlus className="w-4 h-4" />
              <span>Change Photo</span>
            </button>
            <button
              type="button"
              onClick={handleRemove}
              className="min-h-[48px] px-3 rounded-xl bg-[#FFFFFF] hover:bg-[#FEF2F2] border border-[#E8E2D9] text-sm font-semibold text-[#991B1B] inline-flex items-center justify-center gap-1.5"
            >
              <Trash2 className="w-4 h-4" />
              <span>Remove Photo</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
