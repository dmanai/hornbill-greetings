import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  CheckCircle2,
  Loader2,
  Lock,
  MapPin,
  MessageCircle,
  Plus,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import { AppTopBar } from '../components/AppTopBar';
import { SkyBillboardSlot } from '../components/SkyBillboardSlot';
import { Toast, type ToastState } from '../components/Toast';
import { TrustNoteFooter } from '../components/TrustNoteFooter';
import {
  EDEN_ANCHOR_BUSINESSES,
  approveLocalBusiness,
  deleteLocalBusiness,
  fetchLocalBusinesses,
  submitLocalBusiness,
  type BusinessCategory,
  type BusinessCity,
  type LocalBusiness,
} from '../lib/localBusinesses';

const ADMIN_PIN = '190477';
const SESSION_KEY = 'hornbill_local_unlocked';

const CITY_FILTERS: Array<'All' | 'Chümoukedima' | 'Dimapur' | 'Kohima'> = [
  'All',
  'Chümoukedima',
  'Dimapur',
  'Kohima',
];

const CITIES: BusinessCity[] = ['Chümoukedima', 'Dimapur', 'Kohima', 'Other'];
const CATEGORIES: BusinessCategory[] = [
  'Homestay',
  'Restaurant',
  'Bakery/Cakes',
  'Shop',
  'Services',
  'Events',
  'Other',
];

export function LocalDirectoryPage() {
  const [unlocked, setUnlocked] = useState<boolean>(() => {
    try {
      return sessionStorage.getItem(SESSION_KEY) === '1';
    } catch {
      return false;
    }
  });
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState<string | null>(null);

  const [cityFilter, setCityFilter] = useState<'All' | 'Chümoukedima' | 'Dimapur' | 'Kohima'>('All');
  const [businesses, setBusinesses] = useState<LocalBusiness[]>([]);
  const [loading, setLoading] = useState(false);
  const [showAdminApprovals, setShowAdminApprovals] = useState(false);
  const [showForm, setShowForm] = useState(false);

  // New listing form state
  const [bizName, setBizName] = useState('');
  const [bizCity, setBizCity] = useState<BusinessCity>('Chümoukedima');
  const [bizCategory, setBizCategory] = useState<BusinessCategory>('Shop');
  const [bizDesc, setBizDesc] = useState('');
  const [bizPhone, setBizPhone] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submittedBiz, setSubmittedBiz] = useState<LocalBusiness | null>(null);
  const [toast, setToast] = useState<ToastState | null>(null);

  const showToast = (type: 'success' | 'error', message: string) => {
    setToast({ id: Date.now(), type, message });
  };

  const loadBusinesses = async () => {
    setLoading(true);
    const list = await fetchLocalBusinesses();
    setBusinesses(list);
    setLoading(false);
  };

  useEffect(() => {
    if (unlocked) {
      loadBusinesses();
    }
  }, [unlocked]);

  const handleUnlock = (e: FormEvent) => {
    e.preventDefault();
    if (pinInput.trim() === ADMIN_PIN) {
      try {
        sessionStorage.setItem(SESSION_KEY, '1');
      } catch {
        // Ignore storage error
      }
      setUnlocked(true);
      setPinError(null);
      setPinInput('');
    } else {
      setPinError('Incorrect PIN. Please try again.');
    }
  };

  const handleLock = () => {
    try {
      sessionStorage.removeItem(SESSION_KEY);
    } catch {
      // Ignore storage error
    }
    setUnlocked(false);
    setShowAdminApprovals(false);
  };

  const handleSubmitListing = async (e: FormEvent) => {
    e.preventDefault();
    if (bizName.trim().length < 2) {
      showToast('error', 'Please enter your business name.');
      return;
    }
    if (bizDesc.trim().length < 2) {
      showToast('error', 'Please add a short 1-line description.');
      return;
    }
    setSubmitting(true);
    try {
      const created = await submitLocalBusiness({
        name: bizName,
        city: bizCity,
        category: bizCategory,
        description: bizDesc,
        whatsapp: bizPhone,
      });
      setSubmittedBiz(created);
      setBusinesses((prev) => [created, ...prev]);
      setBizName('');
      setBizDesc('');
      setBizPhone('');
      showToast('success', 'Listing submitted for verification!');
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Could not submit listing.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleApprove = async (bizId: string) => {
    try {
      await approveLocalBusiness(bizId, ADMIN_PIN);
      setBusinesses((prev) =>
        prev.map((b) => (b.id === bizId ? { ...b, status: 'approved' } : b))
      );
      showToast('success', 'Business approved and live.');
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Could not approve listing.');
    }
  };

  const handleDelete = async (bizId: string) => {
    try {
      await deleteLocalBusiness(bizId);
      setBusinesses((prev) => prev.filter((b) => b.id !== bizId));
      showToast('success', 'Listing deleted.');
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Could not delete listing.');
    }
  };

  const approvedListings = useMemo(() => {
    const dbApproved = businesses.filter((b) => b.status === 'approved');
    const combined = [...EDEN_ANCHOR_BUSINESSES, ...dbApproved];
    if (cityFilter === 'All') return combined;
    return combined.filter((b) => b.city === cityFilter);
  }, [businesses, cityFilter]);

  const pendingListings = useMemo(
    () => businesses.filter((b) => b.status === 'pending'),
    [businesses]
  );

  // PIN LOCK GATE
  if (!unlocked) {
    return (
      <div className="min-h-dvh bg-[#FAF7F2] text-[#1F2421]">
        <AppTopBar />
        <main className="w-full max-w-md mx-auto px-4 pt-12 pb-8 space-y-6">
          <div className="rounded-2xl bg-[#FFFFFF] border border-[#E8E2D9] p-6 text-center shadow-xs space-y-4">
            <div className="w-12 h-12 mx-auto rounded-full bg-[#F3ECE1] flex items-center justify-center">
              <Lock className="w-5 h-5 text-[#B8860B]" />
            </div>
            <div className="space-y-1">
              <h1 className="font-display text-2xl font-bold text-[#1F2421]">
                Local Directory — Coming Soon
              </h1>
              <p className="text-xs text-[#57534E]">
                Free local business listings for Chümoukedima, Dimapur, and Kohima are opening shortly.
              </p>
            </div>

            <form onSubmit={handleUnlock} className="pt-2 space-y-2.5 text-left">
              <label htmlFor="adamPin" className="block text-[11px] font-semibold text-[#78716C]">
                Unlock (ADAM PIN)
              </label>
              <div className="flex items-center gap-2">
                <input
                  id="adamPin"
                  type="password"
                  inputMode="numeric"
                  maxLength={10}
                  value={pinInput}
                  onChange={(e) => {
                    setPinInput(e.target.value);
                    setPinError(null);
                  }}
                  placeholder="Enter PIN"
                  className="flex-1 min-h-[44px] px-3 rounded-xl bg-[#FAF7F2] border border-[#E8E2D9] text-sm text-[#1F2421] focus:outline-none focus:border-[#B8860B]"
                />
                <button
                  type="submit"
                  className="min-h-[44px] px-4 rounded-xl bg-[#1F2421] text-[#FAF7F2] text-xs font-bold"
                >
                  Unlock
                </button>
              </div>
              {pinError && <p className="text-xs text-[#991B1B]">{pinError}</p>}
            </form>
          </div>

          <SkyBillboardSlot compact />
          <TrustNoteFooter />
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-dvh bg-[#FAF7F2] text-[#1F2421]">
      <AppTopBar />
      <Toast toast={toast} onDismiss={() => setToast(null)} />

      <main className="w-full max-w-md mx-auto px-4 pt-4 pb-8 space-y-4">
        {/* Header + Lock + Admin Approvals Toggle */}
        <div className="flex items-start justify-between gap-2">
          <div>
            <h1 className="font-display text-2xl font-bold text-[#1F2421]">Local Directory</h1>
            <p className="text-xs text-[#57534E]">
              Free listings here • Paid spotlight on sky.hornbillaistudio.in
            </p>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setShowAdminApprovals((v) => !v)}
              className={`min-h-[34px] px-2.5 rounded-full border text-[11px] font-bold inline-flex items-center gap-1 ${
                showAdminApprovals
                  ? 'bg-[#B8860B] text-white border-[#B8860B]'
                  : 'bg-[#FFFFFF] text-[#1F2421] border-[#E8E2D9]'
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Admin ({pendingListings.length})</span>
            </button>
            <button
              type="button"
              onClick={handleLock}
              className="min-h-[34px] px-2.5 rounded-full border border-[#E8E2D9] bg-[#FFFFFF] text-[11px] font-semibold text-[#57534E]"
            >
              Lock
            </button>
          </div>
        </div>

        {/* Admin Approvals Panel */}
        {showAdminApprovals && (
          <section className="rounded-2xl bg-[#FFFFFF] border-2 border-[#B8860B]/40 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-[#1F2421]">
                Pending Approvals ({pendingListings.length})
              </h2>
              <button
                type="button"
                onClick={loadBusinesses}
                className="text-[11px] font-semibold text-[#B8860B]"
              >
                Refresh
              </button>
            </div>
            {pendingListings.length === 0 ? (
              <p className="text-xs text-[#78716C]">No pending submissions right now.</p>
            ) : (
              pendingListings.map((biz) => (
                <div
                  key={biz.id}
                  className="rounded-xl bg-[#FAF7F2] border border-[#E8E2D9] p-3 space-y-2"
                >
                  <div>
                    <p className="text-sm font-bold text-[#1F2421]">{biz.name}</p>
                    <p className="text-[11px] text-[#57534E]">
                      {biz.city} • {biz.category} • +91 {biz.whatsapp}
                    </p>
                    <p className="text-xs text-[#1F2421] mt-1">{biz.description}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleApprove(biz.id)}
                      className="flex-1 min-h-[38px] rounded-lg bg-[#15803D] text-white text-xs font-bold inline-flex items-center justify-center gap-1"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Approve</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(biz.id)}
                      className="min-h-[38px] px-3 rounded-lg border border-[#FCA5A5] bg-[#FEF2F2] text-[#991B1B] text-xs font-semibold inline-flex items-center gap-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Delete</span>
                    </button>
                  </div>
                </div>
              ))
            )}
          </section>
        )}

        {/* Sky Billboard Top Banner */}
        <SkyBillboardSlot compact />

        {/* List Your Business Free Button */}
        <button
          type="button"
          onClick={() => {
            setSubmittedBiz(null);
            setShowForm(true);
          }}
          className="w-full min-h-[46px] px-4 rounded-xl bg-[#1F2421] hover:bg-[#333834] text-[#FAF7F2] text-sm font-bold inline-flex items-center justify-center gap-1.5 transition-colors"
        >
          <Plus className="w-4 h-4" />
          <span>List Your Business Free</span>
        </button>

        {/* City Filter Pills */}
        <div className="flex gap-1.5 overflow-x-auto pb-1">
          {CITY_FILTERS.map((city) => {
            const active = cityFilter === city;
            return (
              <button
                key={city}
                type="button"
                onClick={() => setCityFilter(city)}
                className={`shrink-0 min-h-[36px] px-3.5 rounded-full border text-xs font-semibold whitespace-nowrap transition-colors ${
                  active
                    ? 'bg-[#B8860B] text-white border-[#B8860B]'
                    : 'bg-[#FFFFFF] text-[#57534E] border-[#E8E2D9] hover:bg-[#F3ECE1]'
                }`}
              >
                {city}
              </button>
            );
          })}
        </div>

        {/* Directory List */}
        {loading ? (
          <div className="py-8 flex justify-center">
            <Loader2 className="w-5 h-5 animate-spin text-[#B8860B]" />
          </div>
        ) : (
          <div className="space-y-2.5">
            {approvedListings.map((biz) => (
              <article
                key={biz.id}
                className="rounded-2xl bg-[#FFFFFF] border border-[#E8E2D9] p-4 shadow-2xs space-y-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h2 className="text-sm font-bold text-[#1F2421]">{biz.name}</h2>
                    <p className="text-[11px] text-[#57534E] inline-flex items-center gap-1 mt-0.5">
                      <MapPin className="w-3 h-3 text-[#B8860B]" />
                      {biz.city} • {biz.category}
                    </p>
                  </div>
                  {biz.isAnchor && (
                    <span className="px-2 py-0.5 rounded-full bg-[#F3ECE1] text-[10px] font-bold text-[#B8860B]">
                      Featured
                    </span>
                  )}
                </div>
                <p className="text-xs text-[#1F2421] leading-relaxed">{biz.description}</p>
                <a
                  href={`https://wa.me/91${biz.whatsapp}?text=${encodeURIComponent(
                    `Hi ${biz.name}, I found you on Hornbill AI Studio Local Directory.`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 min-h-[36px] px-3 rounded-xl bg-[#ECFDF5] border border-[#A7F3D0] text-xs font-semibold text-[#15803D]"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  <span>WhatsApp</span>
                </a>
              </article>
            ))}
          </div>
        )}

        <SkyBillboardSlot compact />
        <TrustNoteFooter />
      </main>

      {/* List Your Business Free Modal/Drawer */}
      {showForm && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-3">
          <div className="w-full max-w-md rounded-2xl bg-[#FFFFFF] border border-[#E8E2D9] p-5 space-y-4 shadow-xl max-h-[90dvh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-[#1F2421]">List Your Business Free</h2>
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="p-1.5 rounded-lg bg-[#FAF7F2] text-[#57534E]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {submittedBiz ? (
              <div className="py-3 text-center space-y-3">
                <CheckCircle2 className="w-10 h-10 text-[#15803D] mx-auto" />
                <p className="text-sm font-bold text-[#1F2421]">
                  {submittedBiz.name} submitted!
                </p>
                <p className="text-xs text-[#57534E]">
                  Tap below to verify on WhatsApp so your listing goes live quickly.
                </p>
                <a
                  href={`https://wa.me/919862009008?text=${encodeURIComponent(
                    `Hi, please verify my free listing on Hornbill AI Studio:\nBusiness: ${submittedBiz.name}\nCity: ${submittedBiz.city}\nCategory: ${submittedBiz.category}`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full min-h-[46px] px-4 rounded-xl bg-[#15803D] text-white text-sm font-bold inline-flex items-center justify-center gap-2"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>Tap to Verify on WhatsApp</span>
                </a>
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="text-xs font-semibold text-[#57534E] underline"
                >
                  Done
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmitListing} className="space-y-3">
                <input
                  type="text"
                  maxLength={80}
                  value={bizName}
                  onChange={(e) => setBizName(e.target.value)}
                  placeholder="Business Name"
                  className="w-full min-h-[44px] px-3 rounded-xl bg-[#FAF7F2] border border-[#E8E2D9] text-sm"
                />
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={bizCity}
                    onChange={(e) => setBizCity(e.target.value as BusinessCity)}
                    className="min-h-[44px] px-2.5 rounded-xl bg-[#FAF7F2] border border-[#E8E2D9] text-sm"
                  >
                    {CITIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                  <select
                    value={bizCategory}
                    onChange={(e) => setBizCategory(e.target.value as BusinessCategory)}
                    className="min-h-[44px] px-2.5 rounded-xl bg-[#FAF7F2] border border-[#E8E2D9] text-sm"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <textarea
                    rows={2}
                    maxLength={140}
                    value={bizDesc}
                    onChange={(e) => setBizDesc(e.target.value)}
                    placeholder="1-line description of what you sell..."
                    className="w-full p-3 rounded-xl bg-[#FAF7F2] border border-[#E8E2D9] text-sm"
                  />
                  <div className="text-right text-[10px] text-[#78716C]">{bizDesc.length}/140</div>
                </div>
                <input
                  type="tel"
                  inputMode="numeric"
                  maxLength={10}
                  value={bizPhone}
                  onChange={(e) => setBizPhone(e.target.value.replace(/\D/g, ''))}
                  placeholder="10-digit WhatsApp number"
                  className="w-full min-h-[44px] px-3 rounded-xl bg-[#FAF7F2] border border-[#E8E2D9] text-sm"
                />
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full min-h-[46px] rounded-xl bg-[#B8860B] hover:bg-[#9E7309] disabled:opacity-60 text-white text-sm font-bold inline-flex items-center justify-center gap-2"
                >
                  {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                  <span>{submitting ? 'Submitting...' : 'Submit Free Listing'}</span>
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
