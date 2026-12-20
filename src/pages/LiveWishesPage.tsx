import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  Check,
  Clock,
  Copy,
  Flag,
  Loader2,
  MessageCircle,
  Pencil,
  Plus,
  Send,
  Trash2,
  X,
} from 'lucide-react';
import { AppTopBar } from '../components/AppTopBar';
import { SkyBillboardSlot } from '../components/SkyBillboardSlot';
import { Toast, type ToastState } from '../components/Toast';
import { TrustNoteFooter } from '../components/TrustNoteFooter';
import { UnifiedPhotoUpload } from '../components/UnifiedPhotoUpload';
import {
  addXmasWish,
  createXmasSpace,
  deleteXmasSpace,
  fetchActiveXmasSpaces,
  fetchWishCount,
  fetchXmasSpace,
  getMyWallIds,
  isFirebaseConfigured,
  removeMyWallId,
  subscribeXmasWishes,
  updateXmasSpace,
} from '../lib/xmasFirebase';
import type { OccasionId, XmasSpaceDocument, XmasWishDocument } from '../types/xmas';

const WISH_OCCASIONS: Array<{ id: OccasionId; label: string }> = [
  { id: 'birthday', label: 'Birthday' },
  { id: 'mothers_day', label: 'Wedding' },
  { id: 'good_friday', label: 'Church Prayer' },
  { id: 'christmas', label: 'Festival' },
];

const EXPIRY_OPTIONS = [24, 36, 48, 72] as const;
type FeedFilter = 'all' | 'today' | 'week' | 'mine';

function labelForOccasion(id: OccasionId): string {
  if (id === 'birthday') return 'Birthday';
  if (id === 'mothers_day') return 'Wedding';
  if (id === 'good_friday') return 'Church Prayer';
  if (id === 'christmas') return 'Festival';
  return id.replace(/_/g, ' ');
}

function formatTimeAgo(ms: number): string {
  const diffMin = Math.max(0, Math.floor((Date.now() - ms) / 60000));
  if (diffMin < 1) return 'just now';
  if (diffMin < 60) return `${diffMin}m ago`;
  const h = Math.floor(diffMin / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}

export function LiveWishesPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const isLiveWall = Boolean(id);

  // Single wall view state
  const [loading, setLoading] = useState(Boolean(id));
  const [expired, setExpired] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [space, setSpace] = useState<XmasSpaceDocument | null>(null);
  const [wishes, setWishes] = useState<XmasWishDocument[]>([]);

  // Active walls feed state
  const [feedWalls, setFeedWalls] = useState<XmasSpaceDocument[]>([]);
  const [wishCounts, setWishCounts] = useState<Record<string, number>>({});
  const [loadingFeed, setLoadingFeed] = useState(false);
  const [feedFilter, setFeedFilter] = useState<FeedFilter>('all');
  const [hiddenIds, setHiddenIds] = useState<string[]>([]);
  const [myWallIds, setMyWallIds] = useState<string[]>(() => getMyWallIds());
  const isAdmin = useMemo(() => {
    try {
      return sessionStorage.getItem('hornbill_local_unlocked') === '1';
    } catch {
      return false;
    }
  }, []);
  const canManageWall = (wallId: string) => isAdmin || myWallIds.includes(wallId);

  // Edit wall modal state
  const [editingWall, setEditingWall] = useState<XmasSpaceDocument | null>(null);
  const [editOccasion, setEditOccasion] = useState<OccasionId>('birthday');
  const [editRecipient, setEditRecipient] = useState('');
  const [editOwner, setEditOwner] = useState('');
  const [editPrayerPoints, setEditPrayerPoints] = useState('');
  const [editDuration, setEditDuration] = useState<number>(72);
  const [savingEdit, setSavingEdit] = useState(false);

  // Create form state (collapsed by default)
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [occasion, setOccasion] = useState<OccasionId>('birthday');
  const [durationHours, setDurationHours] = useState<number>(72);
  const [recipientName, setRecipientName] = useState('');
  const [ownerName, setOwnerName] = useState('');
  const [prayerPoints, setPrayerPoints] = useState('');
  const [photoDataUrl, setPhotoDataUrl] = useState<string | undefined>(undefined);
  const [photoKb, setPhotoKb] = useState<number | null>(null);
  const [creating, setCreating] = useState(false);

  // Bottom 1-row wish input state
  const [senderName, setSenderName] = useState('');
  const [wishText, setWishText] = useState('');
  const [sending, setSending] = useState(false);
  const [copied, setCopied] = useState(false);
  const [toast, setToast] = useState<ToastState | null>(null);

  const scrollEndRef = useRef<HTMLDivElement | null>(null);

  const showToast = (type: 'success' | 'error', message: string) => {
    setToast({ id: Date.now(), type, message });
  };

  // Load feed when on /wishes
  useEffect(() => {
    if (isLiveWall) return;
    let cancelled = false;
    setLoadingFeed(true);
    setMyWallIds(getMyWallIds());
    fetchActiveXmasSpaces().then(async (walls) => {
      if (cancelled) return;
      setFeedWalls(walls);
      setLoadingFeed(false);
      const counts: Record<string, number> = {};
      await Promise.all(
        walls.slice(0, 12).map(async (w) => {
          counts[w.id] = await fetchWishCount(w.id);
        })
      );
      if (!cancelled) setWishCounts(counts);
    });
    return () => {
      cancelled = true;
    };
  }, [isLiveWall]);

  // Load single wall by ID when on /wishes/:id or /xmas/:id
  useEffect(() => {
    if (!id) {
      setSpace(null);
      setWishes([]);
      setExpired(false);
      setErrorMsg(null);
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setExpired(false);
    setErrorMsg(null);

    if (!isFirebaseConfigured) {
      setLoading(false);
      setErrorMsg('Firebase is not configured in this environment.');
      return;
    }

    fetchXmasSpace(id).then((res) => {
      if (cancelled) return;
      setLoading(false);
      if (res.status === 'ok') {
        setSpace(res.space);
      } else if (res.status === 'expired') {
        setExpired(true);
      } else if (res.status === 'not_found') {
        setErrorMsg('This Live Wishes wall was not found.');
      } else {
        setErrorMsg(res.message);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [id]);

  // Subscribe to live wishes on shared wall
  useEffect(() => {
    if (!id || !space || !isFirebaseConfigured) return;
    const unsubscribe = subscribeXmasWishes(
      id,
      (list) => {
        setWishes(list);
        window.setTimeout(() => {
          scrollEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
        }, 60);
      },
      () => showToast('error', 'Unable to sync live wishes.')
    );
    return () => unsubscribe();
  }, [id, space]);

  const handleCreateWall = async (e: FormEvent) => {
    e.preventDefault();
    if (!isFirebaseConfigured) {
      showToast('error', 'Firebase is not configured.');
      return;
    }
    if (!recipientName.trim()) {
      showToast('error', 'Please enter who this wishes wall is for.');
      return;
    }
    setCreating(true);
    try {
      const created = await createXmasSpace({
        mode: 'nativity',
        occasion,
        durationHours,
        recipientName: recipientName.trim(),
        ownerName: ownerName.trim() || 'Friend',
        prayerPoints: occasion === 'good_friday' ? prayerPoints.trim() || undefined : undefined,
        photoDataUrl,
      });
      setMyWallIds(getMyWallIds());
      navigate(`/wishes/${created.id}`);
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Could not create wishes wall.');
    } finally {
      setCreating(false);
    }
  };

  const handleSendWish = async (e: FormEvent) => {
    e.preventDefault();
    if (!id) return;
    const msg = wishText.trim();
    if (!msg) return;
    setSending(true);
    try {
      await addXmasWish(
        id,
        {
          sender: senderName.trim() || 'Guest',
          anonymous: false,
          charmId: 'wall',
          message: msg,
          yNorm: 0.5,
          angle: 0,
          pos3D: { x: 0, y: 0, z: 0 },
        },
        space?.expiresAtMs
      );
      setWishText('');
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Failed to post wish.');
    } finally {
      setSending(false);
    }
  };

  const shareUrl = useMemo(() => {
    if (!id) return '';
    const origin =
      typeof window !== 'undefined' ? window.location.origin : 'https://live.hornbillaistudio.in';
    return `${origin}/wishes/${id}`;
  }, [id]);

  const handleCopyLink = async () => {
    if (!shareUrl) return;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      showToast('success', 'Wall link copied.');
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      showToast('error', 'Could not copy link.');
    }
  };

  const handleWhatsAppShareUrl = (targetName: string, wallId: string) => {
    const origin =
      typeof window !== 'undefined' ? window.location.origin : 'https://live.hornbillaistudio.in';
    const url = `${origin}/wishes/${wallId}`;
    const text = `Leave a live wish for ${targetName}:\n${url}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener,noreferrer');
  };

  const openEditWall = (wall: XmasSpaceDocument) => {
    setEditingWall(wall);
    setEditOccasion(wall.occasion);
    setEditRecipient(wall.recipientName || '');
    setEditOwner(wall.ownerName || '');
    setEditPrayerPoints(wall.prayerPoints || '');
    setEditDuration(wall.durationHours ?? 72);
  };

  const handleSaveEditWall = async (e: FormEvent) => {
    e.preventDefault();
    if (!editingWall) return;
    if (!editRecipient.trim()) {
      showToast('error', 'Please enter who this wishes wall is for.');
      return;
    }
    setSavingEdit(true);
    try {
      const nextPrayer =
        editOccasion === 'good_friday' ? editPrayerPoints.trim() : '';
      await updateXmasSpace(editingWall.id, {
        occasion: editOccasion,
        recipientName: editRecipient.trim(),
        ownerName: editOwner.trim() || 'Friend',
        prayerPoints: nextPrayer,
        durationHours: editDuration,
        createdAtMs: editingWall.createdAtMs,
      });
      const updatedExpiresAtMs =
        editingWall.createdAtMs + editDuration * 60 * 60 * 1000;
      const patch = (w: XmasSpaceDocument): XmasSpaceDocument =>
        w.id === editingWall.id
          ? {
              ...w,
              occasion: editOccasion,
              recipientName: editRecipient.trim(),
              ownerName: editOwner.trim() || 'Friend',
              prayerPoints: nextPrayer || undefined,
              durationHours: editDuration,
              expiresAtMs: updatedExpiresAtMs,
            }
          : w;
      setFeedWalls((prev) => prev.map(patch));
      setSpace((prev) => (prev ? patch(prev) : prev));
      setEditingWall(null);
      showToast('success', 'Wall updated.');
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Could not update wall.');
    } finally {
      setSavingEdit(false);
    }
  };

  const handleDeleteWall = async (wallId: string) => {
    if (!window.confirm('Delete this Live Wishes wall permanently?')) return;
    try {
      await deleteXmasSpace(wallId);
      setMyWallIds(getMyWallIds());
      setFeedWalls((prev) => prev.filter((w) => w.id !== wallId));
      showToast('success', 'Wall deleted.');
      if (isLiveWall && id === wallId) {
        navigate('/wishes');
      }
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Could not delete wall.');
    }
  };

  const handleReportRemove = (wallId: string) => {
    removeMyWallId(wallId);
    setMyWallIds(getMyWallIds());
    setHiddenIds((prev) => [...prev, wallId]);
    showToast('success', 'Wall hidden from your feed.');
  };

  const filteredWalls = useMemo(() => {
    const now = Date.now();
    const oneDay = 24 * 60 * 60 * 1000;
    const oneWeek = 7 * oneDay;
    return feedWalls
      .filter((w) => !hiddenIds.includes(w.id))
      .filter((w) => {
        if (feedFilter === 'today') return now - w.createdAtMs <= oneDay;
        if (feedFilter === 'week') return now - w.createdAtMs <= oneWeek;
        if (feedFilter === 'mine') return myWallIds.includes(w.id);
        return true;
      });
  }, [feedWalls, hiddenIds, feedFilter, myWallIds]);

  const renderEditModal = () => {
    if (!editingWall) return null;
    return (
      <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-3">
        <div className="w-full max-w-md rounded-2xl bg-[#FFFFFF] border border-[#E8E2D9] p-5 space-y-4 shadow-xl max-h-[90dvh] overflow-y-auto">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-[#1C1917]">Edit Live Wishes Wall</h2>
            <button
              type="button"
              onClick={() => setEditingWall(null)}
              aria-label="Close"
              className="min-h-[44px] min-w-[44px] rounded-xl bg-[#FAF7F2] text-[#57534E] inline-flex items-center justify-center"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
          <form onSubmit={handleSaveEditWall} className="space-y-3">
            <div className="space-y-1.5">
              <span className="block text-xs font-bold text-[#1C1917]">Occasion</span>
              <div className="grid grid-cols-2 gap-2">
                {WISH_OCCASIONS.map((item) => {
                  const active = editOccasion === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setEditOccasion(item.id)}
                      className={`min-h-[44px] px-2.5 rounded-xl border text-xs font-semibold transition-colors ${
                        active
                          ? 'bg-[#15803D] text-white border-[#15803D]'
                          : 'bg-[#F3ECE1] text-[#1C1917] border-[#E8E2D9]'
                      }`}
                    >
                      {item.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {editOccasion === 'good_friday' && (
              <div className="space-y-1">
                <label className="block text-xs font-bold text-[#1C1917]">Prayer Points</label>
                <textarea
                  rows={3}
                  maxLength={600}
                  value={editPrayerPoints}
                  onChange={(e) => setEditPrayerPoints(e.target.value)}
                  className="w-full p-3 rounded-xl bg-[#FEF3C7]/45 border border-[#D4AF37]/60 text-base text-[#1C1917]"
                />
              </div>
            )}

            <div className="space-y-1.5">
              <span className="block text-xs font-bold text-[#1C1917]">Auto-Delete Duration</span>
              <div className="grid grid-cols-4 gap-2">
                {EXPIRY_OPTIONS.map((hrs) => (
                  <button
                    key={hrs}
                    type="button"
                    onClick={() => setEditDuration(hrs)}
                    className={`min-h-[44px] rounded-xl border text-xs font-bold ${
                      editDuration === hrs
                        ? 'bg-[#15803D] text-white border-[#15803D]'
                        : 'bg-[#EFE9DF] text-[#1C1917] border-[#E8E2D9]'
                    }`}
                  >
                    {hrs}h
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-semibold text-[#1C1917]">Wishes For</label>
              <input
                type="text"
                maxLength={80}
                value={editRecipient}
                onChange={(e) => setEditRecipient(e.target.value)}
                className="w-full min-h-[48px] px-3 rounded-xl bg-[#FAF7F2] border border-[#E8E2D9] text-base text-[#1C1917]"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-semibold text-[#1C1917]">Created By</label>
              <input
                type="text"
                maxLength={80}
                value={editOwner}
                onChange={(e) => setEditOwner(e.target.value)}
                className="w-full min-h-[48px] px-3 rounded-xl bg-[#FAF7F2] border border-[#E8E2D9] text-base text-[#1C1917]"
              />
            </div>

            <button
              type="submit"
              disabled={savingEdit}
              className="w-full min-h-[48px] rounded-xl bg-[#15803D] hover:bg-[#166534] disabled:opacity-60 text-white text-sm font-bold inline-flex items-center justify-center gap-2"
            >
              {savingEdit ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
              <span>{savingEdit ? 'Saving...' : 'Save Changes'}</span>
            </button>
          </form>
        </div>
      </div>
    );
  };

  // SHARED WALL VIEW (/wishes/:id or /xmas/:id)
  if (isLiveWall) {
    return (
      <div className="min-h-dvh bg-[#FAF7F2] text-[#1C1917] flex flex-col overflow-x-hidden">
        <AppTopBar />
        <Toast toast={toast} onDismiss={() => setToast(null)} />

        <div className="w-full max-w-md mx-auto h-[calc(100dvh-64px)] flex flex-col px-3 pt-2.5">
          {loading ? (
            <div className="flex-1 flex items-center justify-center">
              <Loader2 className="w-6 h-6 animate-spin text-[#15803D]" />
            </div>
          ) : expired ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center p-6 space-y-3">
              <Clock className="w-9 h-9 text-[#15803D]" />
              <h1 className="text-lg font-bold text-[#1C1917]">
                This Live Wishes wall has expired
              </h1>
              <p className="text-sm text-[#57534E]">
                The chosen expiry window has ended and the wall is no longer active.
              </p>
              <Link
                to="/wishes"
                className="min-h-[48px] px-5 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white text-sm font-bold inline-flex items-center"
              >
                Create a New Wall
              </Link>
            </div>
          ) : errorMsg ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center p-6 space-y-3">
              <p className="text-sm text-[#991B1B]">{errorMsg}</p>
              <Link
                to="/wishes"
                className="min-h-[48px] px-5 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white text-sm font-bold inline-flex items-center"
              >
                Create a Live Wishes Wall
              </Link>
            </div>
          ) : (
            space && (
              <>
                {/* Wall Header */}
                <section className="shrink-0 rounded-2xl bg-[#FFFFFF] border border-[#E8E2D9] p-3.5 shadow-xs space-y-2.5">
                  <div className="flex items-start justify-between gap-2.5">
                    <div className="flex items-center gap-3 min-w-0">
                      {space.photoDataUrl && (
                        <img
                          src={space.photoDataUrl}
                          alt={space.recipientName || space.ownerName}
                          className="w-12 h-12 rounded-xl object-cover border border-[#E8E2D9] shrink-0"
                        />
                      )}
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="px-2 py-0.5 rounded-full bg-[#F3ECE1] text-[11px] font-bold text-[#1C1917]">
                            {labelForOccasion(space.occasion)}
                          </span>
                          <span className="px-2 py-0.5 rounded-full bg-[#ECFDF5] text-[11px] font-bold text-[#15803D]">
                            {space.durationHours ?? 72}h Live
                          </span>
                        </div>
                        <h1 className="mt-1 text-base font-bold text-[#1C1917] truncate">
                          Wishes for {space.recipientName || space.ownerName}
                        </h1>
                      </div>
                    </div>
                    <span className="shrink-0 text-xs font-semibold text-[#57534E]">
                      {wishes.length}
                    </span>
                  </div>

                  {/* Highlighted Prayer Points Box for Church Prayer */}
                  {space.prayerPoints && (
                    <div className="rounded-xl bg-[#FEF3C7]/70 border border-[#D4AF37]/60 p-3 space-y-1">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-[#92400E]">
                        Prayer Points
                      </p>
                      <p className="text-xs text-[#1C1917] whitespace-pre-line leading-relaxed">
                        {space.prayerPoints}
                      </p>
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        handleWhatsAppShareUrl(space.recipientName || space.ownerName, space.id)
                      }
                      className="min-h-[48px] px-3 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-1.5"
                    >
                      <MessageCircle className="w-4 h-4 shrink-0" />
                      <span>Share WhatsApp</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleCopyLink}
                      className="min-h-[48px] px-3 rounded-xl border border-[#E8E2D9] bg-[#EFE9DF] hover:bg-[#E5DDD0] text-xs sm:text-sm font-semibold text-[#1C1917] inline-flex items-center justify-center gap-1.5"
                    >
                      {copied ? (
                        <Check className="w-4 h-4 text-[#15803D]" />
                      ) : (
                        <Copy className="w-4 h-4" />
                      )}
                      <span>{copied ? 'Copied' : 'Copy Link'}</span>
                    </button>
                  </div>

                  {canManageWall(space.id) && (
                    <div className="flex items-center justify-end gap-2 pt-1 border-t border-[#E8E2D9]">
                      <button
                        type="button"
                        onClick={() => openEditWall(space)}
                        className="min-h-[38px] px-3 rounded-xl bg-[#EFE9DF] border border-[#E8E2D9] text-xs font-bold text-[#1C1917] inline-flex items-center gap-1"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        <span>Edit</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteWall(space.id)}
                        className="min-h-[38px] px-3 rounded-xl bg-[#FEF2F2] border border-[#FCA5A5] text-xs font-bold text-[#991B1B] inline-flex items-center gap-1"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Delete</span>
                      </button>
                    </div>
                  )}
                </section>

                {/* Scrollable Wishes Stream */}
                <section className="flex-1 min-h-0 overflow-y-auto py-3 space-y-2">
                  {wishes.length === 0 ? (
                    <div className="h-full flex flex-col items-center justify-center text-center px-6 text-[#78716C]">
                      <p className="text-sm font-semibold text-[#1C1917]">No wishes yet</p>
                      <p className="text-xs mt-1">Be the first to write a warm note below.</p>
                    </div>
                  ) : (
                    wishes.map((w) => (
                      <article
                        key={w.id}
                        className="rounded-2xl bg-[#FFFFFF] border border-[#E8E2D9] px-3.5 py-2.5 shadow-2xs"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-[#15803D]">{w.sender}</span>
                          <span className="text-[11px] text-[#78716C]">
                            {formatTimeAgo(w.createdAtMs)}
                          </span>
                        </div>
                        <p className="mt-1 text-sm text-[#1C1917] leading-snug break-words">
                          {w.message}
                        </p>
                      </article>
                    ))
                  )}
                  <div ref={scrollEndRef} />
                </section>

                {/* Sticky Bottom Composer with Safe-Area Inset */}
                <form
                  onSubmit={handleSendWish}
                  className="shrink-0 pt-2 pb-[max(12px,env(safe-area-inset-bottom))] border-t border-[#E8E2D9] bg-[#FAF7F2]"
                >
                  <div className="flex items-center gap-1.5">
                    <input
                      type="text"
                      maxLength={32}
                      value={senderName}
                      onChange={(e) => setSenderName(e.target.value)}
                      placeholder="Your Name"
                      aria-label="Your Name"
                      className="w-[32%] min-h-[48px] px-2.5 rounded-xl bg-[#FFFFFF] border border-[#E8E2D9] text-base text-[#1C1917] placeholder:text-[#78716C] focus:outline-none focus:border-[#15803D]"
                    />
                    <input
                      type="text"
                      maxLength={240}
                      value={wishText}
                      onChange={(e) => setWishText(e.target.value)}
                      placeholder="Write a wish"
                      aria-label="Write a wish"
                      className="flex-1 min-w-0 min-h-[48px] px-3 rounded-xl bg-[#FFFFFF] border border-[#E8E2D9] text-base text-[#1C1917] placeholder:text-[#78716C] focus:outline-none focus:border-[#15803D]"
                    />
                    <button
                      type="submit"
                      disabled={sending || !wishText.trim()}
                      aria-label="Send wish"
                      className="min-h-[48px] min-w-[48px] rounded-xl bg-[#15803D] hover:bg-[#166534] disabled:opacity-45 text-white inline-flex items-center justify-center shrink-0 transition-colors"
                    >
                      {sending ? (
                        <Loader2 className="w-5 h-5 animate-spin" />
                      ) : (
                        <Send className="w-5 h-5" />
                      )}
                    </button>
                  </div>
                </form>
              </>
            )
          )}
        </div>
        {renderEditModal()}
      </div>
    );
  }

  // CREATE + ACTIVE FEED VIEW (/wishes)
  return (
    <div className="min-h-dvh bg-[#FAF7F2] text-[#1C1917] overflow-x-hidden">
      <AppTopBar />
      <Toast toast={toast} onDismiss={() => setToast(null)} />

      <main className="w-full max-w-md mx-auto px-4 pt-4 pb-8 space-y-4">
        <div className="space-y-1">
          <h1 className="font-display text-2xl font-bold text-[#1C1917]">Live Wishes Wall</h1>
          <p className="text-sm text-[#57534E]">
            Browse active group walls or start one for Birthdays, Weddings, Church Prayers, or Festivals.
          </p>
        </div>

        {/* Hide/Show Create Wall Toggle Button */}
        <button
          type="button"
          onClick={() => setShowCreateForm((v) => !v)}
          className={`w-full min-h-[48px] px-4 rounded-xl text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors ${
            showCreateForm
              ? 'bg-[#EFE9DF] hover:bg-[#E5DDD0] border border-[#E8E2D9] text-[#1C1917]'
              : 'bg-[#15803D] hover:bg-[#166534] text-white'
          }`}
        >
          {showCreateForm ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
          <span>{showCreateForm ? 'Hide Form' : 'Create Live Wishes Wall'}</span>
        </button>

        {/* Collapsible Create Wall Form */}
        {showCreateForm && (
          <form
            onSubmit={handleCreateWall}
            className="rounded-2xl bg-[#FFFFFF] border border-[#E8E2D9] p-4 shadow-xs space-y-4"
          >
            {/* 2x2 Occasion Chips */}
            <div className="space-y-2">
              <span className="block text-sm font-bold text-[#1C1917]">Occasion</span>
              <div className="grid grid-cols-2 gap-2">
                {WISH_OCCASIONS.map((item) => {
                  const active = occasion === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setOccasion(item.id)}
                      className={`min-h-[48px] px-3 rounded-xl border text-sm font-semibold transition-colors ${
                        active
                          ? 'bg-[#15803D] text-white border-[#15803D]'
                          : 'bg-[#F3ECE1] text-[#1C1917] border-[#E8E2D9] hover:bg-[#EFE9DF]'
                      }`}
                    >
                      {item.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Church Prayer Points Textarea */}
            {occasion === 'good_friday' && (
              <div className="space-y-1.5">
                <label htmlFor="prayerPoints" className="block text-sm font-bold text-[#1C1917]">
                  Prayer Points
                </label>
                <textarea
                  id="prayerPoints"
                  rows={3}
                  maxLength={600}
                  value={prayerPoints}
                  onChange={(e) => setPrayerPoints(e.target.value)}
                  placeholder={'1. Healing & strength...\n2. Family peace...'}
                  className="w-full p-3 rounded-xl bg-[#FEF3C7]/45 border border-[#D4AF37]/60 text-base text-[#1C1917] placeholder:text-[#78716C] focus:outline-none focus:border-[#15803D]"
                />
              </div>
            )}

            {/* Flexible Auto-Delete Expiry Selector */}
            <div className="space-y-2">
              <span className="block text-sm font-bold text-[#1C1917]">Auto-Delete After</span>
              <div className="grid grid-cols-4 gap-2">
                {EXPIRY_OPTIONS.map((hrs) => {
                  const active = durationHours === hrs;
                  return (
                    <button
                      key={hrs}
                      type="button"
                      onClick={() => setDurationHours(hrs)}
                      className={`min-h-[48px] rounded-xl border text-sm font-bold transition-colors ${
                        active
                          ? 'bg-[#15803D] text-white border-[#15803D]'
                          : 'bg-[#EFE9DF] text-[#1C1917] border-[#E8E2D9]'
                      }`}
                    >
                      {hrs}h
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="wallRecipient" className="block text-sm font-semibold text-[#1C1917]">
                Wishes For (Name or Family)
              </label>
              <input
                id="wallRecipient"
                type="text"
                maxLength={80}
                value={recipientName}
                onChange={(e) => setRecipientName(e.target.value)}
                placeholder="e.g. Samuel & Grace"
                className="w-full min-h-[48px] px-3.5 rounded-xl bg-[#FAF7F2] border border-[#E8E2D9] text-base text-[#1C1917] placeholder:text-[#78716C] focus:outline-none focus:border-[#15803D]"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="wallOwner" className="block text-sm font-semibold text-[#1C1917]">
                Created By (Optional)
              </label>
              <input
                id="wallOwner"
                type="text"
                maxLength={80}
                value={ownerName}
                onChange={(e) => setOwnerName(e.target.value)}
                placeholder="e.g. Youth Fellowship"
                className="w-full min-h-[48px] px-3.5 rounded-xl bg-[#FAF7F2] border border-[#E8E2D9] text-base text-[#1C1917] placeholder:text-[#78716C] focus:outline-none focus:border-[#15803D]"
              />
            </div>

            <UnifiedPhotoUpload
              label="Add Photo (Optional)"
              value={photoDataUrl}
              sizeKb={photoKb}
              onChange={(url, kb) => {
                setPhotoDataUrl(url);
                setPhotoKb(kb);
              }}
              onError={(msg) => showToast('error', msg)}
            />

            <button
              type="submit"
              disabled={creating}
              className="w-full min-h-[48px] rounded-xl bg-[#15803D] hover:bg-[#166534] disabled:opacity-60 text-white text-base font-bold inline-flex items-center justify-center gap-2 transition-colors"
            >
              {creating ? <Loader2 className="w-5 h-5 animate-spin" /> : null}
              <span>{creating ? 'Creating Wall...' : 'Create Live Wishes Wall'}</span>
            </button>
          </form>
        )}

        {/* Active Live Wishes Walls Feed (NOW AT TOP) */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-[#1C1917]">Active Live Wishes Walls</h2>
          </div>

          <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-1">
            {(
              [
                { id: 'all', label: 'All' },
                { id: 'today', label: 'Today' },
                { id: 'week', label: 'This Week' },
                { id: 'mine', label: 'My Walls' },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setFeedFilter(f.id)}
                className={`shrink-0 min-h-[40px] px-3.5 rounded-full border text-xs font-semibold whitespace-nowrap ${
                  feedFilter === f.id
                    ? 'bg-[#15803D] text-white border-[#15803D]'
                    : 'bg-[#FFFFFF] text-[#57534E] border-[#E8E2D9]'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          {loadingFeed ? (
            <div className="py-6 flex justify-center">
              <Loader2 className="w-5 h-5 animate-spin text-[#15803D]" />
            </div>
          ) : filteredWalls.length === 0 ? (
            <div className="rounded-2xl bg-[#FFFFFF] border border-[#E8E2D9] p-5 text-center text-sm text-[#78716C]">
              No active walls in this filter yet. Tap &ldquo;+ Create Live Wishes Wall&rdquo; above!
            </div>
          ) : (
            <div className="space-y-3">
              {filteredWalls.map((wall) => (
                <article
                  key={wall.id}
                  className="rounded-2xl bg-[#FFFFFF] border border-[#E8E2D9] p-4 shadow-2xs space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="px-2 py-0.5 rounded-full bg-[#F3ECE1] text-[11px] font-bold text-[#1C1917]">
                          {labelForOccasion(wall.occasion)}
                        </span>
                        <span className="px-2 py-0.5 rounded-full bg-[#ECFDF5] text-[11px] font-bold text-[#15803D]">
                          {wall.durationHours ?? 72}h Live
                        </span>
                      </div>
                      <h3 className="text-base font-bold text-[#1C1917] truncate">
                        Wishes for {wall.recipientName || wall.ownerName}
                      </h3>
                    </div>
                    <span className="text-xs font-semibold text-[#57534E] shrink-0">
                      {wishCounts[wall.id] ?? 0} wishes
                    </span>
                  </div>

                  {wall.prayerPoints && (
                    <p className="text-xs text-[#57534E] bg-[#FEF3C7]/50 border border-[#D4AF37]/40 rounded-xl p-2.5 line-clamp-2">
                      {wall.prayerPoints}
                    </p>
                  )}

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => navigate(`/wishes/${wall.id}`)}
                      className="min-h-[48px] px-3 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white text-xs sm:text-sm font-bold"
                    >
                      Open Wall
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        handleWhatsAppShareUrl(wall.recipientName || wall.ownerName, wall.id)
                      }
                      className="min-h-[48px] px-3 rounded-xl bg-[#EFE9DF] border border-[#E8E2D9] text-[#1C1917] text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5"
                    >
                      <MessageCircle className="w-4 h-4 text-[#15803D]" />
                      <span>Share</span>
                    </button>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    {canManageWall(wall.id) ? (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEditWall(wall)}
                          className="min-h-[36px] px-2.5 rounded-lg bg-[#EFE9DF] border border-[#E8E2D9] text-[11px] font-bold text-[#1C1917] inline-flex items-center gap-1"
                        >
                          <Pencil className="w-3 h-3" />
                          <span>Edit</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteWall(wall.id)}
                          className="min-h-[36px] px-2.5 rounded-lg bg-[#FEF2F2] border border-[#FCA5A5] text-[11px] font-bold text-[#991B1B] inline-flex items-center gap-1"
                        >
                          <Trash2 className="w-3 h-3" />
                          <span>Delete</span>
                        </button>
                      </div>
                    ) : (
                      <span />
                    )}
                    <button
                      type="button"
                      onClick={() => handleReportRemove(wall.id)}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#78716C] hover:text-[#991B1B]"
                    >
                      <Flag className="w-3 h-3" />
                      <span>Report / Remove</span>
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        <SkyBillboardSlot />
        <TrustNoteFooter />
      </main>
      {renderEditModal()}
    </div>
  );
}
