import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import {
  Briefcase,
  CakeSlice,
  Camera,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Gift,
  Home,
  LayoutGrid,
  Loader2,
  Lock,
  MapPin,
  MessageCircle,
  Pencil,
  Plus,
  Scissors,
  ShieldCheck,
  Sparkles,
  Star,
  Store,
  Trash2,
  UtensilsCrossed,
  X,
  XCircle,
} from 'lucide-react';
import { AppTopBar } from '../components/AppTopBar';
import { SkyBillboardSlot } from '../components/SkyBillboardSlot';
import { Toast, type ToastState } from '../components/Toast';
import { TrustNoteFooter } from '../components/TrustNoteFooter';
import { UnifiedPhotoUpload } from '../components/UnifiedPhotoUpload';
import {
  BUSINESS_CATEGORIES,
  EDEN_ANCHOR_BUSINESSES,
  approveLocalBusiness,
  deleteLocalBusiness,
  fetchLocalBusinesses,
  submitLocalBusiness,
  updateLocalBusiness,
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

const CATEGORY_CARDS: Array<{
  key: 'All' | BusinessCategory;
  label: string;
  icon: typeof Store;
}> = [
  { key: 'All', label: 'All', icon: LayoutGrid },
  { key: 'Catering & Food', label: 'Catering & Food', icon: UtensilsCrossed },
  { key: 'Bakery & Cakes', label: 'Bakery & Cakes', icon: CakeSlice },
  { key: 'Homestay', label: 'Homestay', icon: Home },
  { key: 'Events & Decor', label: 'Events & Decor', icon: Sparkles },
  { key: 'Photography', label: 'Photography', icon: Camera },
  { key: 'Gifts & Flowers', label: 'Gifts & Flowers', icon: Gift },
  { key: 'Fashion & Tailoring', label: 'Fashion & Tailoring', icon: Scissors },
  { key: 'Shop', label: 'Shop', icon: Store },
  { key: 'Services', label: 'Services', icon: Briefcase },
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
  const [activeCategory, setActiveCategory] = useState<'All' | BusinessCategory>('All');
  const [businesses, setBusinesses] = useState<LocalBusiness[]>([]);
  const [loading, setLoading] = useState(false);

  // Admin panel state
  const [showAdminPanel, setShowAdminPanel] = useState(false);
  const [adminTab, setAdminTab] = useState<'pending' | 'approved' | 'rejected' | 'all'>('pending');
  const [editingBiz, setEditingBiz] = useState<LocalBusiness | null>(null);
  const [editName, setEditName] = useState('');
  const [editCity, setEditCity] = useState<BusinessCity>('Chümoukedima');
  const [editCategory, setEditCategory] = useState<BusinessCategory>('Shop');
  const [editDesc, setEditDesc] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editStatus, setEditStatus] = useState<LocalBusiness['status']>('approved');
  const [editFeatured, setEditFeatured] = useState(false);
  const [savingEdit, setSavingEdit] = useState(false);

  // 9:16 Carousel modal state
  const [carouselOpen, setCarouselOpen] = useState(false);
  const [carouselIndex, setCarouselIndex] = useState(0);
  const [carouselCategory, setCarouselCategory] = useState<'All' | BusinessCategory>('All');
  const touchStartX = useRef<number | null>(null);

  // New listing form state
  const [showForm, setShowForm] = useState(false);
  const [bizName, setBizName] = useState('');
  const [bizCity, setBizCity] = useState<BusinessCity>('Chümoukedima');
  const [bizCategory, setBizCategory] = useState<BusinessCategory>('Shop');
  const [bizDesc, setBizDesc] = useState('');
  const [bizPhone, setBizPhone] = useState('');
  const [bizPhoto, setBizPhoto] = useState<string | undefined>(undefined);
  const [bizPhotoKb, setBizPhotoKb] = useState<number | null>(null);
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
    setShowAdminPanel(false);
    setCarouselOpen(false);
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
        photoDataUrl: bizPhoto,
      });
      setSubmittedBiz(created);
      setBusinesses((prev) => [created, ...prev]);
      setBizName('');
      setBizDesc('');
      setBizPhone('');
      setBizPhoto(undefined);
      setBizPhotoKb(null);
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

  const handleReject = async (bizId: string) => {
    try {
      await updateLocalBusiness(bizId, { status: 'rejected' }, ADMIN_PIN);
      setBusinesses((prev) =>
        prev.map((b) => (b.id === bizId ? { ...b, status: 'rejected' } : b))
      );
      showToast('success', 'Listing marked rejected.');
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Could not update listing.');
    }
  };

  const handleToggleFeatured = async (biz: LocalBusiness) => {
    const nextFeatured = !biz.featured;
    try {
      await updateLocalBusiness(biz.id, { featured: nextFeatured }, ADMIN_PIN);
      setBusinesses((prev) =>
        prev.map((b) => (b.id === biz.id ? { ...b, featured: nextFeatured } : b))
      );
      showToast('success', nextFeatured ? 'Marked as Featured.' : 'Removed Featured tag.');
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Could not toggle featured.');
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

  const openEditModal = (biz: LocalBusiness) => {
    setEditingBiz(biz);
    setEditName(biz.name);
    setEditCity(biz.city);
    setEditCategory(biz.category);
    setEditDesc(biz.description);
    setEditPhone(biz.whatsapp);
    setEditStatus(biz.status);
    setEditFeatured(Boolean(biz.featured));
  };

  const handleSaveEdit = async (e: FormEvent) => {
    e.preventDefault();
    if (!editingBiz) return;
    const cleanPhone = editPhone.replace(/\D/g, '').slice(-10);
    if (editName.trim().length < 2) {
      showToast('error', 'Business name must be at least 2 characters.');
      return;
    }
    if (cleanPhone.length !== 10) {
      showToast('error', 'Please enter a valid 10-digit WhatsApp number.');
      return;
    }
    setSavingEdit(true);
    try {
      await updateLocalBusiness(
        editingBiz.id,
        {
          name: editName,
          city: editCity,
          category: editCategory,
          description: editDesc,
          whatsapp: cleanPhone,
          status: editStatus,
          featured: editFeatured,
        },
        ADMIN_PIN
      );
      setBusinesses((prev) =>
        prev.map((b) =>
          b.id === editingBiz.id
            ? {
                ...b,
                name: editName.trim().slice(0, 80),
                city: editCity,
                category: editCategory,
                description: editDesc.trim().slice(0, 140),
                whatsapp: cleanPhone,
                status: editStatus,
                featured: editFeatured,
              }
            : b
        )
      );
      setEditingBiz(null);
      showToast('success', 'Business listing updated.');
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Could not save changes.');
    } finally {
      setSavingEdit(false);
    }
  };

  const allApproved = useMemo(() => {
    const dbApproved = businesses.filter((b) => b.status === 'approved');
    const combined = [...EDEN_ANCHOR_BUSINESSES, ...dbApproved];
    return cityFilter === 'All' ? combined : combined.filter((b) => b.city === cityFilter);
  }, [businesses, cityFilter]);

  const approvedListings = useMemo(() => {
    if (activeCategory === 'All') return allApproved;
    return allApproved.filter((b) => b.category === activeCategory);
  }, [allApproved, activeCategory]);

  const categoryCounts = useMemo(() => {
    const map = new Map<string, number>();
    map.set('All', allApproved.length);
    for (const biz of allApproved) {
      map.set(biz.category, (map.get(biz.category) || 0) + 1);
    }
    return map;
  }, [allApproved]);

  const carouselItems = useMemo(() => {
    if (carouselCategory === 'All') return allApproved;
    const filtered = allApproved.filter((b) => b.category === carouselCategory);
    return filtered.length > 0 ? filtered : allApproved;
  }, [allApproved, carouselCategory]);

  const openCategoryCarousel = (category: 'All' | BusinessCategory, startBizId?: string) => {
    setActiveCategory(category);
    setCarouselCategory(category);
    const list =
      category === 'All'
        ? allApproved
        : allApproved.filter((b) => b.category === category);
    if (list.length === 0) {
      showToast('error', `No approved listings in ${category} yet.`);
      return;
    }
    const idx = startBizId ? Math.max(0, list.findIndex((b) => b.id === startBizId)) : 0;
    setCarouselIndex(idx);
    setCarouselOpen(true);
  };

  const goPrev = () => {
    setCarouselIndex((i) => (i <= 0 ? carouselItems.length - 1 : i - 1));
  };
  const goNext = () => {
    setCarouselIndex((i) => (i >= carouselItems.length - 1 ? 0 : i + 1));
  };

  const pendingCount = useMemo(
    () => businesses.filter((b) => b.status === 'pending').length,
    [businesses]
  );

  const adminFiltered = useMemo(() => {
    if (adminTab === 'all') return businesses;
    return businesses.filter((b) => b.status === adminTab);
  }, [businesses, adminTab]);

  // PIN LOCK GATE
  if (!unlocked) {
    return (
      <div className="min-h-dvh bg-[#FAF7F2] text-[#1C1917] overflow-x-hidden">
        <AppTopBar />
        <main className="w-full max-w-md mx-auto px-4 pt-12 pb-8 space-y-6">
          <div className="rounded-2xl bg-[#FFFFFF] border border-[#E8E2D9] p-6 text-center shadow-xs space-y-4">
            <div className="w-12 h-12 mx-auto rounded-full bg-[#F3ECE1] flex items-center justify-center">
              <Lock className="w-5 h-5 text-[#15803D]" />
            </div>
            <div className="space-y-1">
              <h1 className="font-display text-2xl font-bold text-[#1C1917]">
                Local Directory — Coming Soon
              </h1>
              <p className="text-sm text-[#57534E]">
                Free local business listings for Chümoukedima, Dimapur, and Kohima are opening shortly.
              </p>
            </div>

            <form onSubmit={handleUnlock} className="pt-2 space-y-2.5 text-left">
              <label htmlFor="adamPin" className="block text-xs font-semibold text-[#57534E]">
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
                  className="flex-1 min-h-[48px] px-3 rounded-xl bg-[#FAF7F2] border border-[#E8E2D9] text-base text-[#1C1917] focus:outline-none focus:border-[#15803D]"
                />
                <button
                  type="submit"
                  className="min-h-[48px] px-5 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white text-sm font-bold transition-colors"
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

  const activeSlide = carouselItems[carouselIndex] || null;

  return (
    <div className="min-h-dvh bg-[#FAF7F2] text-[#1C1917] overflow-x-hidden">
      <AppTopBar />
      <Toast toast={toast} onDismiss={() => setToast(null)} />

      <main className="w-full max-w-md mx-auto px-4 pt-4 pb-8 space-y-4">
        {/* Header + Admin + Lock */}
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <h1 className="font-display text-2xl font-bold text-[#1C1917]">Local Directory</h1>
            <p className="text-xs text-[#57534E]">
              Free local listings • Spotlight on sky.hornbillaistudio.in
            </p>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setShowAdminPanel((v) => !v)}
              className={`min-h-[44px] px-3 rounded-full border text-xs font-bold inline-flex items-center gap-1 transition-colors ${
                showAdminPanel
                  ? 'bg-[#15803D] text-white border-[#15803D]'
                  : 'bg-[#FFFFFF] text-[#1C1917] border-[#E8E2D9]'
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Admin ({pendingCount})</span>
            </button>
            <button
              type="button"
              onClick={handleLock}
              className="min-h-[44px] px-3 rounded-full border border-[#E8E2D9] bg-[#EFE9DF] text-xs font-semibold text-[#1C1917]"
            >
              Lock
            </button>
          </div>
        </div>

        {/* Admin CRUD Panel */}
        {showAdminPanel && (
          <section className="rounded-2xl bg-[#FFFFFF] border-2 border-[#15803D]/35 p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-[#1C1917]">
                Admin Moderation ({businesses.length})
              </h2>
              <button
                type="button"
                onClick={loadBusinesses}
                className="min-h-[36px] px-2.5 rounded-lg bg-[#EFE9DF] text-xs font-bold text-[#15803D]"
              >
                Refresh
              </button>
            </div>

            <div className="flex gap-1.5 overflow-x-auto no-scrollbar">
              {(['pending', 'approved', 'rejected', 'all'] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setAdminTab(tab)}
                  className={`shrink-0 min-h-[36px] px-3 rounded-full border text-xs font-bold capitalize ${
                    adminTab === tab
                      ? 'bg-[#15803D] text-white border-[#15803D]'
                      : 'bg-[#FAF7F2] text-[#57534E] border-[#E8E2D9]'
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>

            {adminFiltered.length === 0 ? (
              <p className="text-xs text-[#78716C] py-2">No listings in this view.</p>
            ) : (
              <div className="space-y-2.5">
                {adminFiltered.map((biz) => (
                  <div
                    key={biz.id}
                    className="rounded-xl bg-[#FAF7F2] border border-[#E8E2D9] p-3 space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-[#1C1917] break-words">{biz.name}</p>
                        <p className="text-xs text-[#57534E]">
                          {biz.city} • {biz.category}
                        </p>
                      </div>
                      <span
                        className={`shrink-0 px-2 py-0.5 rounded-full text-[10px] font-bold capitalize ${
                          biz.status === 'approved'
                            ? 'bg-[#DCFCE7] text-[#15803D]'
                            : biz.status === 'rejected'
                              ? 'bg-[#FEE2E2] text-[#991B1B]'
                              : 'bg-[#FEF3C7] text-[#92400E]'
                        }`}
                      >
                        {biz.status}
                      </span>
                    </div>
                    <p className="text-xs text-[#1C1917]">{biz.description}</p>
                    <div className="grid grid-cols-2 gap-1.5">
                      {biz.status !== 'approved' && (
                        <button
                          type="button"
                          onClick={() => handleApprove(biz.id)}
                          className="min-h-[44px] rounded-xl bg-[#15803D] text-white text-xs font-bold inline-flex items-center justify-center gap-1"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Approve</span>
                        </button>
                      )}
                      {biz.status !== 'rejected' && (
                        <button
                          type="button"
                          onClick={() => handleReject(biz.id)}
                          className="min-h-[44px] rounded-xl bg-[#EFE9DF] text-[#991B1B] border border-[#FCA5A5] text-xs font-bold inline-flex items-center justify-center gap-1"
                        >
                          <XCircle className="w-3.5 h-3.5" />
                          <span>Reject</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleToggleFeatured(biz)}
                        className={`min-h-[44px] rounded-xl border text-xs font-bold inline-flex items-center justify-center gap-1 ${
                          biz.featured
                            ? 'bg-[#FEF3C7] border-[#FCD34D] text-[#92400E]'
                            : 'bg-[#FFFFFF] border-[#E8E2D9] text-[#57534E]'
                        }`}
                      >
                        <Star className="w-3.5 h-3.5" />
                        <span>{biz.featured ? 'Featured' : 'Feature'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => openEditModal(biz)}
                        className="min-h-[44px] rounded-xl bg-[#EFE9DF] border border-[#E8E2D9] text-[#1C1917] text-xs font-bold inline-flex items-center justify-center gap-1"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        <span>Edit</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(biz.id)}
                        className="min-h-[44px] rounded-xl border border-[#FCA5A5] bg-[#FEF2F2] text-[#991B1B] text-xs font-bold inline-flex items-center justify-center gap-1"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Delete</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {/* Hide/Show Inline "+ List Your Business Free" Toggle */}
        <button
          type="button"
          onClick={() => {
            if (showForm) {
              setShowForm(false);
            } else {
              setSubmittedBiz(null);
              setShowForm(true);
            }
          }}
          className={`w-full min-h-[48px] px-4 rounded-xl text-sm font-bold inline-flex items-center justify-center gap-1.5 transition-colors ${
            showForm
              ? 'bg-[#EFE9DF] hover:bg-[#E5DCCD] border border-[#E8E2D9] text-[#1C1917]'
              : 'bg-[#15803D] hover:bg-[#166534] text-white'
          }`}
        >
          {showForm ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
          <span>{showForm ? 'Hide Form' : '+ List Your Business Free'}</span>
        </button>

        {/* Collapsible Inline Free Listing Form */}
        {showForm && (
          <section className="rounded-2xl bg-[#FFFFFF] border border-[#E8E2D9] p-4 space-y-4 shadow-xs">
            <h2 className="text-base font-bold text-[#1C1917]">List Your Business Free</h2>

            {submittedBiz ? (
              <div className="py-2 text-center space-y-3">
                <CheckCircle2 className="w-10 h-10 text-[#15803D] mx-auto" />
                <p className="text-sm font-bold text-[#1C1917]">
                  {submittedBiz.name} submitted!
                </p>
                <p className="text-xs text-[#57534E]">
                  Tap below to verify by email so your listing goes live quickly.
                </p>
                <a
                  href={`mailto:hornbillaistudio@gmail.com?subject=${encodeURIComponent(
                    `Verify Listing: ${submittedBiz.name}`
                  )}&body=${encodeURIComponent(
                    `Hi, please verify my free listing on Hornbill AI Studio:\nBusiness: ${submittedBiz.name}\nCity: ${submittedBiz.city}\nCategory: ${submittedBiz.category}`
                  )}`}
                  className="w-full min-h-[48px] px-4 rounded-xl bg-[#15803D] text-white text-sm font-bold inline-flex items-center justify-center gap-2"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>Tap to Verify via Email</span>
                </a>
                <button
                  type="button"
                  onClick={() => {
                    setSubmittedBiz(null);
                    setShowForm(false);
                  }}
                  className="min-h-[48px] text-sm font-semibold text-[#57534E] underline"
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
                  className="w-full min-h-[48px] px-3 rounded-xl bg-[#FAF7F2] border border-[#E8E2D9] text-base text-[#1C1917]"
                />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <select
                    value={bizCity}
                    onChange={(e) => setBizCity(e.target.value as BusinessCity)}
                    className="min-h-[48px] px-3 rounded-xl bg-[#FAF7F2] border border-[#E8E2D9] text-base text-[#1C1917]"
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
                    className="min-h-[48px] px-3 rounded-xl bg-[#FAF7F2] border border-[#E8E2D9] text-base text-[#1C1917]"
                  >
                    {BUSINESS_CATEGORIES.map((c) => (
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
                    className="w-full p-3 rounded-xl bg-[#FAF7F2] border border-[#E8E2D9] text-base text-[#1C1917]"
                  />
                  <div className="text-right text-[11px] text-[#78716C]">{bizDesc.length}/140</div>
                </div>
                <input
                  type="tel"
                  inputMode="numeric"
                  maxLength={10}
                  value={bizPhone}
                  onChange={(e) => setBizPhone(e.target.value.replace(/\D/g, ''))}
                  placeholder="10-digit WhatsApp number (button only)"
                  className="w-full min-h-[48px] px-3 rounded-xl bg-[#FAF7F2] border border-[#E8E2D9] text-base text-[#1C1917]"
                />
                <UnifiedPhotoUpload
                  value={bizPhoto}
                  sizeKb={bizPhotoKb}
                  label="Business Photo (Optional)"
                  onChange={(url, kb) => {
                    setBizPhoto(url);
                    setBizPhotoKb(kb);
                  }}
                  onError={(msg) => showToast('error', msg)}
                />
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full min-h-[48px] rounded-xl bg-[#15803D] hover:bg-[#166534] disabled:opacity-60 text-white text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors"
                >
                  {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                  <span>{submitting ? 'Submitting...' : 'Submit Free Listing'}</span>
                </button>
              </form>
            )}
          </section>
        )}

        {/* City Filter Pills */}
        <div className="flex gap-1.5 overflow-x-auto no-scrollbar py-0.5">
          {CITY_FILTERS.map((city) => {
            const active = cityFilter === city;
            return (
              <button
                key={city}
                type="button"
                onClick={() => setCityFilter(city)}
                className={`shrink-0 min-h-[40px] px-4 rounded-full border text-xs font-bold whitespace-nowrap transition-colors ${
                  active
                    ? 'bg-[#15803D] text-white border-[#15803D]'
                    : 'bg-[#FFFFFF] text-[#57534E] border-[#E8E2D9] hover:bg-[#F3ECE1]'
                }`}
              >
                {city}
              </button>
            );
          })}
        </div>

        {/* Tappable Category Grid */}
        <section className="space-y-2">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-bold uppercase tracking-wider text-[#57534E]">
              Browse Categories
            </h2>
            <span className="text-[11px] text-[#78716C]">Tap to open 9:16 spotlight</span>
          </div>
          <div className="grid grid-cols-2 gap-2">
            {CATEGORY_CARDS.map(({ key, label, icon: Icon }) => {
              const count = categoryCounts.get(key) || 0;
              const isSelected = activeCategory === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => openCategoryCarousel(key)}
                  className={`min-h-[56px] p-3 rounded-2xl border text-left flex items-center gap-2.5 transition-colors ${
                    isSelected
                      ? 'bg-[#F3ECE1] border-[#15803D]'
                      : 'bg-[#FFFFFF] border-[#E8E2D9] hover:bg-[#F3ECE1]/60'
                  }`}
                >
                  <span className="shrink-0 w-9 h-9 rounded-xl bg-[#ECFDF5] flex items-center justify-center">
                    <Icon className="w-4 h-4 text-[#15803D]" />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-xs font-bold text-[#1C1917] leading-tight truncate">
                      {label}
                    </span>
                    <span className="block text-[11px] text-[#78716C]">
                      {count} {count === 1 ? 'listing' : 'listings'}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Directory List */}
        <section className="space-y-2.5">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-bold uppercase tracking-wider text-[#57534E]">
              {activeCategory === 'All'
                ? `Approved Listings (${approvedListings.length})`
                : `${activeCategory} (${approvedListings.length})`}
            </h2>
            {activeCategory !== 'All' && (
              <button
                type="button"
                onClick={() => setActiveCategory('All')}
                className="text-xs font-semibold text-[#15803D] underline"
              >
                Show all
              </button>
            )}
          </div>

          {loading ? (
            <div className="py-8 flex justify-center">
              <Loader2 className="w-5 h-5 animate-spin text-[#15803D]" />
            </div>
          ) : approvedListings.length === 0 ? (
            <div className="rounded-2xl bg-[#FFFFFF] border border-[#E8E2D9] p-5 text-center space-y-2">
              <p className="text-sm text-[#57534E]">No listings match this filter yet.</p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {approvedListings.map((biz) => (
                <article
                  key={biz.id}
                  onClick={() => openCategoryCarousel(activeCategory, biz.id)}
                  className="cursor-pointer rounded-2xl bg-[#FFFFFF] border border-[#E8E2D9] p-4 shadow-2xs space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-start gap-3 min-w-0">
                      {biz.photoDataUrl && (
                        <img
                          src={biz.photoDataUrl}
                          alt={biz.name}
                          className="w-12 h-12 rounded-xl object-cover shrink-0 border border-[#E8E2D9]"
                        />
                      )}
                      <div className="min-w-0">
                        <h3 className="text-sm font-bold text-[#1C1917] truncate">{biz.name}</h3>
                        <p className="text-xs text-[#57534E] inline-flex items-center gap-1 mt-0.5">
                          <MapPin className="w-3.5 h-3.5 text-[#15803D] shrink-0" />
                          <span className="truncate">
                            {biz.city} • {biz.category}
                          </span>
                        </p>
                      </div>
                    </div>
                    {(biz.featured || biz.isAnchor) && (
                      <span className="shrink-0 px-2 py-0.5 rounded-full bg-[#FEF3C7] text-[10px] font-bold text-[#92400E]">
                        Featured
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-[#1C1917] leading-relaxed">{biz.description}</p>
                  <a
                    href={
                      biz.whatsapp
                        ? `https://wa.me/91${biz.whatsapp}?text=${encodeURIComponent(
                            `Hi ${biz.name}, I found you on Hornbill AI Studio Local Directory.`
                          )}`
                        : `mailto:hornbillaistudio@gmail.com?subject=${encodeURIComponent(
                            `Enquiry: ${biz.name}`
                          )}`
                    }
                    target={biz.whatsapp ? '_blank' : undefined}
                    rel={biz.whatsapp ? 'noopener noreferrer' : undefined}
                    onClick={(e) => e.stopPropagation()}
                    className="w-full min-h-[48px] px-4 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors"
                  >
                    <MessageCircle className="w-4 h-4" />
                    <span>{biz.whatsapp ? 'WhatsApp' : 'Contact via Email'}</span>
                  </a>
                </article>
              ))}
            </div>
          )}
        </section>

        <SkyBillboardSlot />
        <TrustNoteFooter />
      </main>

      {/* 9:16 Full-View Horizontal Carousel Modal */}
      {carouselOpen && activeSlide && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="relative w-full max-w-[340px] flex flex-col items-center gap-3">
            {/* Top close bar */}
            <div className="w-full flex items-center justify-between text-white">
              <span className="text-xs font-bold">
                {carouselCategory} • {carouselIndex + 1} / {carouselItems.length}
              </span>
              <button
                type="button"
                onClick={() => setCarouselOpen(false)}
                aria-label="Close spotlight"
                className="min-h-[48px] min-w-[48px] rounded-full bg-white/15 hover:bg-white/25 inline-flex items-center justify-center"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* 9:16 Card with touch swipe */}
            <div
              className="relative w-full aspect-[9/16] rounded-3xl overflow-hidden bg-[#FAF7F2] border border-[#E8E2D9] shadow-2xl flex flex-col justify-between p-5"
              onTouchStart={(e) => {
                touchStartX.current = e.touches[0]?.clientX ?? null;
              }}
              onTouchEnd={(e) => {
                if (touchStartX.current === null) return;
                const endX = e.changedTouches[0]?.clientX ?? touchStartX.current;
                const delta = endX - touchStartX.current;
                if (delta < -45) goNext();
                if (delta > 45) goPrev();
                touchStartX.current = null;
              }}
            >
              {activeSlide.photoDataUrl ? (
                <div className="absolute inset-0">
                  <img
                    src={activeSlide.photoDataUrl}
                    alt={activeSlide.name}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#1C1917]/90 via-[#1C1917]/35 to-[#1C1917]/40" />
                </div>
              ) : (
                <div className="absolute inset-0 bg-gradient-to-b from-[#F3ECE1] via-[#FAF7F2] to-[#EFE9DF]" />
              )}

              {/* Top badges */}
              <div className="relative z-10 flex items-center justify-between gap-2">
                <span
                  className={`px-3 py-1 rounded-full text-xs font-bold ${
                    activeSlide.photoDataUrl
                      ? 'bg-black/45 text-white border border-white/20'
                      : 'bg-[#FFFFFF] text-[#15803D] border border-[#E8E2D9]'
                  }`}
                >
                  {activeSlide.category}
                </span>
                {(activeSlide.featured || activeSlide.isAnchor) && (
                  <span className="px-3 py-1 rounded-full bg-[#FEF3C7] text-[#92400E] text-xs font-bold inline-flex items-center gap-1">
                    <Star className="w-3 h-3" /> Featured
                  </span>
                )}
              </div>

              {/* Center/Bottom Details */}
              <div
                className={`relative z-10 space-y-3 ${
                  activeSlide.photoDataUrl ? 'text-white' : 'text-[#1C1917]'
                }`}
              >
                <div className="space-y-1">
                  <p
                    className={`text-xs font-semibold inline-flex items-center gap-1 ${
                      activeSlide.photoDataUrl ? 'text-white/90' : 'text-[#57534E]'
                    }`}
                  >
                    <MapPin className="w-3.5 h-3.5" />
                    {activeSlide.city}
                  </p>
                  <h2 className="font-display text-3xl font-bold leading-tight">
                    {activeSlide.name}
                  </h2>
                </div>
                <p
                  className={`text-sm leading-relaxed ${
                    activeSlide.photoDataUrl ? 'text-white/90' : 'text-[#1C1917]'
                  }`}
                >
                  {activeSlide.description}
                </p>

                <a
                  href={
                    activeSlide.whatsapp
                      ? `https://wa.me/91${activeSlide.whatsapp}?text=${encodeURIComponent(
                          `Hi ${activeSlide.name}, I found you on Hornbill AI Studio Local Directory.`
                        )}`
                      : `mailto:hornbillaistudio@gmail.com?subject=${encodeURIComponent(
                          `Enquiry: ${activeSlide.name}`
                        )}`
                  }
                  target={activeSlide.whatsapp ? '_blank' : undefined}
                  rel={activeSlide.whatsapp ? 'noopener noreferrer' : undefined}
                  className="w-full min-h-[48px] px-4 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors shadow-lg"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>{activeSlide.whatsapp ? 'Chat on WhatsApp' : 'Contact via Email'}</span>
                </a>
              </div>
            </div>

            {/* Left / Right Arrow Navigation */}
            {carouselItems.length > 1 && (
              <div className="w-full flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={goPrev}
                  aria-label="Previous business"
                  className="flex-1 min-h-[48px] rounded-xl bg-white/15 hover:bg-white/25 text-white text-sm font-bold inline-flex items-center justify-center gap-1"
                >
                  <ChevronLeft className="w-5 h-5" />
                  <span>Prev</span>
                </button>
                <button
                  type="button"
                  onClick={goNext}
                  aria-label="Next business"
                  className="flex-1 min-h-[48px] rounded-xl bg-white/15 hover:bg-white/25 text-white text-sm font-bold inline-flex items-center justify-center gap-1"
                >
                  <span>Next</span>
                  <ChevronRight className="w-5 h-5" />
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Admin Edit Modal */}
      {editingBiz && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-3">
          <div className="w-full max-w-md rounded-2xl bg-[#FFFFFF] border border-[#E8E2D9] p-5 space-y-4 shadow-xl max-h-[90dvh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-[#1C1917]">Edit Listing</h2>
              <button
                type="button"
                onClick={() => setEditingBiz(null)}
                aria-label="Close"
                className="min-h-[48px] min-w-[48px] rounded-xl bg-[#FAF7F2] text-[#57534E] inline-flex items-center justify-center"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSaveEdit} className="space-y-3">
              <input
                type="text"
                maxLength={80}
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                placeholder="Business Name"
                className="w-full min-h-[48px] px-3 rounded-xl bg-[#FAF7F2] border border-[#E8E2D9] text-base text-[#1C1917]"
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <select
                  value={editCity}
                  onChange={(e) => setEditCity(e.target.value as BusinessCity)}
                  className="min-h-[48px] px-3 rounded-xl bg-[#FAF7F2] border border-[#E8E2D9] text-base text-[#1C1917]"
                >
                  {CITIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
                <select
                  value={editCategory}
                  onChange={(e) => setEditCategory(e.target.value as BusinessCategory)}
                  className="min-h-[48px] px-3 rounded-xl bg-[#FAF7F2] border border-[#E8E2D9] text-base text-[#1C1917]"
                >
                  {BUSINESS_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <textarea
                rows={2}
                maxLength={140}
                value={editDesc}
                onChange={(e) => setEditDesc(e.target.value)}
                className="w-full p-3 rounded-xl bg-[#FAF7F2] border border-[#E8E2D9] text-base text-[#1C1917]"
              />
              <input
                type="tel"
                inputMode="numeric"
                maxLength={10}
                value={editPhone}
                onChange={(e) => setEditPhone(e.target.value.replace(/\D/g, ''))}
                placeholder="WhatsApp number"
                className="w-full min-h-[48px] px-3 rounded-xl bg-[#FAF7F2] border border-[#E8E2D9] text-base text-[#1C1917]"
              />
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={editStatus}
                  onChange={(e) => setEditStatus(e.target.value as LocalBusiness['status'])}
                  className="min-h-[48px] px-3 rounded-xl bg-[#FAF7F2] border border-[#E8E2D9] text-base text-[#1C1917]"
                >
                  <option value="pending">Pending</option>
                  <option value="approved">Approved</option>
                  <option value="rejected">Rejected</option>
                </select>
                <label className="min-h-[48px] px-3 rounded-xl bg-[#FAF7F2] border border-[#E8E2D9] flex items-center gap-2 text-sm font-semibold text-[#1C1917]">
                  <input
                    type="checkbox"
                    checked={editFeatured}
                    onChange={(e) => setEditFeatured(e.target.checked)}
                    className="w-4 h-4 accent-[#15803D]"
                  />
                  <span>Featured</span>
                </label>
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
      )}
    </div>
  );
}
