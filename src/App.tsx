import { useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, signOut, User } from 'firebase/auth';
import {
  ArrowRight,
  BookOpen,
  Calendar,
  Camera,
  GraduationCap,
  Megaphone,
  Star,
} from 'lucide-react';
import { EBULLETIN_EDITIONS, HERO_SLIDES } from './data/bulletinData';
import {
  Article,
  ClinicQuestion,
  EBulletinEdition,
  GalleryItem,
  NavView,
  RegulationDoc,
  TeachingResource,
} from './types/bulletin';
import { auth, clearDriveAccessToken, signInWithGoogleSession } from './lib/firebase';
import {
  BulletinState,
  checkIsAdminUser,
  createClinicQuestionInCloud,
  createSubmissionInCloud,
  EMPTY_BULLETIN_STATE,
  fetchArticleById,
  fetchBulletinState,
  fetchClinicQuestionsFromCloud,
  fetchGalleryFromCloud,
  fetchPublishedArticles,
  fetchRegulationsFromCloud,
  fetchTeachingResourcesFromCloud,
  saveArticleToCloud,
} from './services/bulletinFirestore';
import { Header } from './components/Header';
import { HeroCarousel } from './components/HeroCarousel';
import { CategoryStrip } from './components/CategoryStrip';
import { ArticleReaderModal } from './components/ArticleReaderModal';
import { EBulletinReaderModal } from './components/EBulletinReaderModal';
import { GalleryLightbox } from './components/GalleryLightbox';
import { SubmissionModal } from './components/SubmissionModal';
import { CategoryDirectoryView } from './components/CategoryDirectoryView';
import { PerangkatLibraryView } from './components/PerangkatLibraryView';
import { AdminPanel } from './components/AdminPanel';
import { Footer } from './components/Footer';

const STORAGE_BOOKMARKS = 'lentera_lotim_bookmarks_v1';

export default function App() {
  const [activeView, setActiveView] = useState<NavView>('beranda');
  const [activeSubcategory, setActiveSubcategory] = useState('Semua');
  const [searchQuery, setSearchQuery] = useState('');
  const [submittedSearch, setSubmittedSearch] = useState('');

  // Firebase Auth state
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);

  // Cloud Firestore collections
  const [cloudArticles, setCloudArticles] = useState<Article[]>([]);
  const [cloudGallery, setCloudGallery] = useState<GalleryItem[]>([]);
  const [cloudRegulations, setCloudRegulations] = useState<RegulationDoc[]>([]);
  const [cloudClinic, setCloudClinic] = useState<ClinicQuestion[]>([]);
  const [teachingResources, setTeachingResources] = useState<TeachingResource[]>([]);
  const [bulletinState, setBulletinState] = useState<BulletinState>(EMPTY_BULLETIN_STATE);

  const [bookmarkedIds, setBookmarkedIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_BOOKMARKS);
      return saved ? (JSON.parse(saved) as string[]) : [];
    } catch {
      return [];
    }
  });

  const [readingArticle, setReadingArticle] = useState<Article | null>(null);
  const [directArticleId, setDirectArticleId] = useState<string | null>(() => {
    try {
      return new URLSearchParams(window.location.search).get('artikel');
    } catch {
      return null;
    }
  });
  const [directArticleLoading, setDirectArticleLoading] = useState<boolean>(() => {
    try {
      return Boolean(new URLSearchParams(window.location.search).get('artikel'));
    } catch {
      return false;
    }
  });
  const [directArticleNotFound, setDirectArticleNotFound] = useState(false);
  const [readingEdition, setReadingEdition] = useState<EBulletinEdition | null>(null);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [submissionOpen, setSubmissionOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const handledDeepLinkRef = useRef(false);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_BOOKMARKS, JSON.stringify(bookmarkedIds));
    } catch {
      // ignore storage errors
    }
  }, [bookmarkedIds]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 3400);
  };

  const refreshCloudData = async (adminFlag: boolean = isAdmin) => {
    const results = await Promise.allSettled([
      fetchPublishedArticles(),
      fetchGalleryFromCloud(),
      fetchRegulationsFromCloud(),
      fetchClinicQuestionsFromCloud(adminFlag),
      fetchBulletinState(),
      fetchTeachingResourcesFromCloud(),
    ]);
    if (results[0].status === 'fulfilled') setCloudArticles(results[0].value);
    if (results[1].status === 'fulfilled') setCloudGallery(results[1].value);
    if (results[2].status === 'fulfilled') setCloudRegulations(results[2].value);
    if (results[3].status === 'fulfilled') setCloudClinic(results[3].value);
    if (results[4].status === 'fulfilled') setBulletinState(results[4].value);
    if (results[5].status === 'fulfilled') setTeachingResources(results[5].value);
  };

  // Auth listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      if (!currentUser) {
        clearDriveAccessToken();
      }
      let adminStatus = false;
      if (currentUser) {
        adminStatus = await checkIsAdminUser();
      }
      setIsAdmin(adminStatus);
      setAuthReady(true);
      await refreshCloudData(adminStatus);
    });
    return () => unsub();
  }, []);

  const handleSignIn = async () => {
    try {
      const { user: signedInUser } = await signInWithGoogleSession();
      const adminStatus = await checkIsAdminUser();
      setIsAdmin(adminStatus);
      await refreshCloudData(adminStatus);
      showToast(
        adminStatus
          ? `Selamat datang, Admin (${signedInUser.email}).`
          : `Masuk sebagai ${signedInUser.email}.`
      );
    } catch (err) {
      showToast(
        err instanceof Error && err.message.includes('popup-closed')
          ? 'Login Google dibatalkan.'
          : 'Gagal masuk dengan Google. Pastikan popup diizinkan.'
      );
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
    clearDriveAccessToken();
    setIsAdmin(false);
    await refreshCloudData(false);
    showToast('Anda telah keluar dari akun.');
  };

  const cloudArticleIds = useMemo(
    () => new Set(cloudArticles.map((a) => a.id)),
    [cloudArticles]
  );
  const cloudGalleryIds = useMemo(
    () => new Set(cloudGallery.map((g) => g.id)),
    [cloudGallery]
  );
  const cloudRegulationIds = useMemo(
    () => new Set(cloudRegulations.map((r) => r.id)),
    [cloudRegulations]
  );
  const cloudClinicIds = useMemo(
    () => new Set(cloudClinic.map((c) => c.id)),
    [cloudClinic]
  );

  const allArticles = useMemo(() => {
    const hidden = new Set(bulletinState.hiddenArticleIds);
    return cloudArticles
      .filter((a) => !hidden.has(a.id))
      .sort((a, b) => b.isoDate.localeCompare(a.isoDate));
  }, [cloudArticles, bulletinState.hiddenArticleIds]);

  const allGallery = useMemo(() => {
    const hidden = new Set(bulletinState.hiddenGalleryIds);
    return cloudGallery.filter((g) => !hidden.has(g.id));
  }, [cloudGallery, bulletinState.hiddenGalleryIds]);

  const allRegulations = useMemo(() => {
    const hidden = new Set(bulletinState.hiddenRegulationIds);
    return cloudRegulations.filter((r) => !hidden.has(r.id));
  }, [cloudRegulations, bulletinState.hiddenRegulationIds]);

  const allClinicQuestions = useMemo(() => {
    const hidden = new Set(bulletinState.hiddenClinicIds);
    return cloudClinic.filter((c) => !hidden.has(c.id));
  }, [cloudClinic, bulletinState.hiddenClinicIds]);

  const latestNews = useMemo(() => allArticles.slice(0, 3), [allArticles]);

  const featuredArticle =
    allArticles.find((a) => a.featured) ?? allArticles[0];

  const clinicArticle =
    allArticles.find((a) => a.category === 'klinik-pendidikan');

  const latestEdition = EBULLETIN_EDITIONS[0] ?? null;

  // Load article directly on mount when opened via ?artikel=<id> (no homepage flash)
  useEffect(() => {
    if (!directArticleId) {
      handledDeepLinkRef.current = true;
      setDirectArticleLoading(false);
      return;
    }
    let cancelled = false;
    setDirectArticleLoading(true);
    setDirectArticleNotFound(false);
    fetchArticleById(directArticleId)
      .then((found) => {
        if (cancelled) return;
        if (found) {
          setReadingArticle(found);
        } else {
          setDirectArticleNotFound(true);
        }
        handledDeepLinkRef.current = true;
      })
      .catch(() => {
        if (cancelled) return;
        setDirectArticleNotFound(true);
        handledDeepLinkRef.current = true;
      })
      .finally(() => {
        if (!cancelled) setDirectArticleLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [directArticleId]);

  // Keep URL ?artikel= in sync with the currently open article
  useEffect(() => {
    if (directArticleId && directArticleLoading) return;
    try {
      const url = new URL(window.location.href);
      if (readingArticle) {
        url.searchParams.set('artikel', readingArticle.id);
      } else if (url.searchParams.has('artikel') && handledDeepLinkRef.current && !directArticleId) {
        url.searchParams.delete('artikel');
      }
      window.history.replaceState({}, '', url.toString());
    } catch {
      // ignore history errors inside sandboxed iframes
    }
  }, [readingArticle, directArticleId, directArticleLoading]);

  const handleCloseDirectArticle = () => {
    setDirectArticleId(null);
    setDirectArticleNotFound(false);
    setDirectArticleLoading(false);
    setReadingArticle(null);
    try {
      const url = new URL(window.location.href);
      url.searchParams.delete('artikel');
      window.history.replaceState({}, '', url.toString());
    } catch {
      // ignore history errors
    }
  };

  const handleNavigate = (view: NavView, subcategory?: string) => {
    setActiveView(view);
    setActiveSubcategory(subcategory || 'Semua');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSearchSubmit = (q: string) => {
    setSubmittedSearch(q);
    setActiveView('pencarian');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenArticleById = (articleId: string) => {
    const found = articleId ? allArticles.find((a) => a.id === articleId) : undefined;
    if (found) {
      setReadingArticle(found);
    } else {
      handleNavigate('tentang');
    }
  };

  const handleToggleBookmark = (id: string) => {
    setBookmarkedIds((prev) => {
      const exists = prev.includes(id);
      const next = exists ? prev.filter((item) => item !== id) : [...prev, id];
      showToast(exists ? 'Artikel dihapus dari tersimpan.' : 'Artikel disimpan ke daftar bacaan.');
      return next;
    });
  };

  const handleSubmitArticle = async (newArticle: Article) => {
    if (!auth.currentUser) {
      await handleSignIn();
      if (!auth.currentUser) return;
    }

    try {
      if (isAdmin) {
        const id = await saveArticleToCloud(newArticle, true);
        await refreshCloudData(true);
        setReadingArticle({ ...newArticle, id });
        showToast('Naskah berhasil langsung diterbitkan oleh Admin!');
      } else {
        await createSubmissionInCloud({
          title: newArticle.title,
          excerpt: newArticle.excerpt,
          category: newArticle.category,
          subcategory: newArticle.subcategory,
          image: newArticle.image,
          authorName: newArticle.author.name,
          authorRole: newArticle.author.role,
          authorRegion: newArticle.author.region,
          date: newArticle.date,
          isoDate: newArticle.isoDate,
          paragraphs: newArticle.paragraphs,
        });
        showToast('Naskah terkirim ke antrean moderasi Admin untuk ditinjau.');
      }
    } catch {
      showToast('Gagal mengirim naskah. Pastikan akun Google sudah terverifikasi.');
    }
  };

  const handleAddClinicQuestion = async (q: ClinicQuestion) => {
    if (!auth.currentUser) {
      await handleSignIn();
      if (!auth.currentUser) return;
    }
    try {
      await createClinicQuestionInCloud({
        question: q.question,
        asker: q.asker,
        school: q.school,
        topic: q.topic,
        date: q.date,
      });
      await refreshCloudData(isAdmin);
      showToast('Pertanyaan berhasil dikirim ke tim Klinik Pendidikan Pengawas!');
    } catch {
      showToast('Gagal mengirim pertanyaan.');
    }
  };

  const relatedForReader = useMemo(() => {
    if (!readingArticle) return [];
    return allArticles.filter((a) => a.id !== readingArticle.id).slice(0, 4);
  }, [readingArticle, allArticles]);

  // Standalone direct article page for shared links (?artikel=<id>)
  if (directArticleId) {
    if (directArticleLoading) {
      return (
        <div className="min-h-screen bg-[#EEF3F9] flex items-center justify-center p-6">
          <div className="bg-white rounded-2xl border border-[#D4DFEE] shadow-sm px-8 py-7 text-center max-w-sm w-full">
            <div className="w-8 h-8 rounded-full border-3 border-[#0A4086]/20 border-t-[#0A4086] animate-spin mx-auto" />
            <p className="mt-4 text-sm font-bold text-[#062958]">Membuka artikel...</p>
            <p className="mt-1 text-xs text-[#5B708A]">LENTERA EDU LOTIM</p>
          </div>
        </div>
      );
    }

    if (directArticleNotFound || !readingArticle) {
      return (
        <div className="min-h-screen bg-[#EEF3F9] flex items-center justify-center p-6">
          <div className="bg-white rounded-2xl border border-[#D4DFEE] shadow-sm px-8 py-8 text-center max-w-md w-full space-y-3">
            <h1 className="text-lg font-extrabold text-[#062958]">Artikel tidak ditemukan</h1>
            <p className="text-sm text-[#4B617D]">
              Tautan artikel mungkin sudah dihapus atau alamatnya tidak lengkap.
            </p>
            <button
              type="button"
              onClick={handleCloseDirectArticle}
              className="mt-2 inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-[#0A4086] hover:bg-[#06326E] text-white text-sm font-bold cursor-pointer"
            >
              <span>Buka Beranda Buletin</span>
            </button>
          </div>
        </div>
      );
    }

    return (
      <>
        <ArticleReaderModal
          mode="page"
          article={readingArticle}
          relatedArticles={relatedForReader}
          isBookmarked={bookmarkedIds.includes(readingArticle.id)}
          onToggleBookmark={handleToggleBookmark}
          onClose={handleCloseDirectArticle}
          onOpenArticle={(next) => {
            setReadingArticle(next);
          }}
        />
        {toastMessage && (
          <div
            role="status"
            className="fixed bottom-5 left-1/2 -translate-x-1/2 z-[60] px-5 py-2.5 rounded-full bg-[#06326E] text-white text-xs sm:text-sm font-semibold shadow-xl border border-[#F8C924]/60 no-print"
          >
            {toastMessage}
          </div>
        )}
      </>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#EEF3F9] text-[#0F2442]">
      <Header
        activeView={activeView}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onSearchSubmit={handleSearchSubmit}
        onNavigate={handleNavigate}
        onOpenArticle={setReadingArticle}
        articles={allArticles}
        bookmarkCount={bookmarkedIds.length}
        isAdmin={isAdmin}
        isSignedIn={Boolean(user)}
      />

      <main className="flex-1 max-w-[1360px] w-full mx-auto px-4 md:px-6 pt-3 pb-6">
        {activeView === 'admin' ? (
          <AdminPanel
            user={user}
            authReady={authReady}
            isAdmin={isAdmin}
            articles={allArticles}
            cloudArticleIds={cloudArticleIds}
            clinicQuestions={allClinicQuestions}
            cloudClinicIds={cloudClinicIds}
            galleryItems={allGallery}
            cloudGalleryIds={cloudGalleryIds}
            regulations={allRegulations}
            cloudRegulationIds={cloudRegulationIds}
            teachingResources={teachingResources}
            bulletinState={bulletinState}
            onSignIn={handleSignIn}
            onSignOut={handleSignOut}
            onRefreshData={() => refreshCloudData(isAdmin)}
            onBackHome={() => handleNavigate('beranda')}
            onShowToast={showToast}
          />
        ) : activeView === 'perangkat-pembelajaran' ? (
          <PerangkatLibraryView
            key={`perangkat-${activeSubcategory}`}
            initialSubject={activeSubcategory}
            resources={teachingResources}
            isAdmin={isAdmin}
            onBackHome={() => handleNavigate('beranda')}
            onOpenAdmin={() => handleNavigate('admin')}
          />
        ) : activeView === 'beranda' ? (
          <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_315px] xl:grid-cols-[minmax(0,1fr)_340px] gap-4">
            {/* LEFT PRIMARY COLUMN */}
            <div className="space-y-4 min-w-0">
              <HeroCarousel
                slides={HERO_SLIDES}
                onOpenSlideArticle={handleOpenArticleById}
              />

              <CategoryStrip
                onSelectCategory={(slug, sub) => handleNavigate(slug, sub)}
              />

              {/* Bottom 3 Spotlight Cards Row matching reference */}
              <section className="grid grid-cols-1 md:grid-cols-3 gap-4 items-stretch">
                {/* 1. Artikel Pilihan */}
                <article className="bg-white rounded-xl overflow-hidden border border-[#D4DFEE] shadow-xs flex flex-col">
                  <div className="bg-gradient-to-r from-[#073A7A] to-[#0D4F9E] text-white px-3.5 py-2 flex items-center gap-2">
                    <Star className="w-4 h-4 text-[#F8C924]" fill="currentColor" />
                    <h2 className="text-[15px] font-extrabold tracking-tight">Artikel Pilihan</h2>
                  </div>
                  {featuredArticle ? (
                    <div className="p-3.5 flex gap-3 flex-1">
                      {featuredArticle.image && (
                        <button
                          type="button"
                          onClick={() => setReadingArticle(featuredArticle)}
                          className="w-[44%] shrink-0 rounded-lg overflow-hidden bg-slate-100 cursor-pointer group self-start aspect-[4/3]"
                        >
                          <img
                            src={featuredArticle.image}
                            alt={featuredArticle.title}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          />
                        </button>
                      )}
                      <div className="flex flex-col justify-between min-w-0">
                        <div>
                          <h3 className="text-[13.5px] font-extrabold text-[#062958] leading-snug line-clamp-3">
                            <button
                              type="button"
                              onClick={() => setReadingArticle(featuredArticle)}
                              className="text-left hover:text-[#0A4086] cursor-pointer"
                            >
                              {featuredArticle.title}
                            </button>
                          </h3>
                          <p className="mt-1.5 text-[11.5px] text-[#4B617D] leading-relaxed line-clamp-3">
                            {featuredArticle.excerpt}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setReadingArticle(featuredArticle)}
                          className="mt-2 inline-flex items-center gap-1 text-[11.5px] font-extrabold text-[#0A4086] hover:text-[#06326E] cursor-pointer self-start"
                        >
                          <span>Selengkapnya</span>
                          <ArrowRight className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="p-4 text-xs text-[#4B617D] flex-1 flex items-center justify-center text-center">
                      Belum ada artikel pilihan yang ditayangkan.
                    </div>
                  )}
                </article>

                {/* 2. Klinik Pendidikan */}
                <article className="bg-white rounded-xl overflow-hidden border border-[#D4DFEE] shadow-xs flex flex-col">
                  <div className="bg-gradient-to-r from-[#073A7A] to-[#0D4F9E] text-white px-3.5 py-2 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <GraduationCap className="w-4 h-4 text-[#F8C924]" />
                      <h2 className="text-[15px] font-extrabold tracking-tight">
                        Klinik Pendidikan
                      </h2>
                    </div>
                  </div>
                  {clinicArticle ? (
                    <div className="p-3.5 flex gap-3 flex-1">
                      {clinicArticle.image && (
                        <button
                          type="button"
                          onClick={() => setReadingArticle(clinicArticle)}
                          className="w-[42%] shrink-0 rounded-lg overflow-hidden bg-slate-100 cursor-pointer group self-start aspect-[4/3]"
                        >
                          <img
                            src={clinicArticle.image}
                            alt={clinicArticle.title}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          />
                        </button>
                      )}
                      <div className="flex flex-col justify-between min-w-0">
                        <div>
                          <h3 className="text-[13.5px] font-extrabold text-[#062958] leading-snug line-clamp-3">
                            <button
                              type="button"
                              onClick={() => setReadingArticle(clinicArticle)}
                              className="text-left hover:text-[#0A4086] cursor-pointer"
                            >
                              {clinicArticle.title}
                            </button>
                          </h3>
                          <p className="mt-1.5 text-[11.5px] text-[#4B617D] leading-relaxed line-clamp-3">
                            {clinicArticle.excerpt}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleNavigate('klinik-pendidikan')}
                          className="mt-2 inline-flex items-center gap-1 text-[11.5px] font-extrabold text-[#0A4086] hover:text-[#06326E] cursor-pointer self-start"
                        >
                          <span>Selengkapnya</span>
                          <ArrowRight className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="p-4 text-xs text-[#4B617D] flex-1 flex items-center justify-center text-center">
                      Belum ada artikel klinik pendidikan yang ditayangkan.
                    </div>
                  )}
                </article>

                {/* 3. Galeri Kegiatan */}
                <article className="bg-white rounded-xl overflow-hidden border border-[#D4DFEE] shadow-xs flex flex-col">
                  <div className="bg-gradient-to-r from-[#073A7A] to-[#0D4F9E] text-white px-3.5 py-2 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Camera className="w-4 h-4 text-[#F8C924]" />
                      <h2 className="text-[15px] font-extrabold tracking-tight">Galeri Kegiatan</h2>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleNavigate('galeri')}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-white/95 hover:text-[#F8C924] whitespace-nowrap cursor-pointer"
                    >
                      <span>Lihat Semua</span>
                      <ArrowRight className="w-3 h-3" />
                    </button>
                  </div>
                  <div className="p-3.5 flex-1 flex items-center justify-center">
                    {allGallery.length > 0 ? (
                      <div className="grid grid-cols-3 gap-2 w-full">
                        {allGallery
                          .filter((g) => Boolean(g.image))
                          .slice(0, 3)
                          .map((item) => (
                            <button
                              key={item.id}
                              type="button"
                              onClick={() =>
                                setLightboxIndex(allGallery.findIndex((g) => g.id === item.id))
                              }
                              title={item.title}
                              className="group rounded-lg overflow-hidden aspect-[4/4.6] bg-slate-100 cursor-pointer"
                            >
                              <img
                                src={item.image}
                                alt={item.title}
                                referrerPolicy="no-referrer"
                                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                              />
                            </button>
                          ))}
                      </div>
                    ) : (
                      <div className="py-5 px-2 text-center space-y-1.5">
                        <Camera className="w-6 h-6 text-slate-300 mx-auto" />
                        <p className="text-xs font-semibold text-[#4B617D]">
                          Belum ada foto kegiatan yang diunggah.
                        </p>
                      </div>
                    )}
                  </div>
                </article>
              </section>
            </div>

            {/* RIGHT SIDEBAR COLUMN */}
            <aside className="space-y-4 flex flex-col">
              {/* 1. Berita Terbaru */}
              <section className="bg-white rounded-xl overflow-hidden border border-[#D4DFEE] shadow-xs">
                <div className="bg-gradient-to-r from-[#073A7A] to-[#0D4F9E] text-white px-3.5 py-2 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Megaphone className="w-4 h-4 text-white" />
                    <h2 className="text-[15px] font-extrabold tracking-tight">Berita Terbaru</h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleNavigate('kabar-pendidikan')}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-white/95 hover:text-[#F8C924] whitespace-nowrap cursor-pointer"
                  >
                    <span>Lihat Semua</span>
                    <ArrowRight className="w-3 h-3" />
                  </button>
                </div>

                {latestNews.length > 0 ? (
                  <ul className="divide-y divide-slate-100 p-2.5">
                    {latestNews.map((item) => (
                      <li key={item.id} className="py-2 first:pt-1 last:pb-1">
                        <button
                          type="button"
                          onClick={() => setReadingArticle(item)}
                          className="w-full text-left group flex items-start gap-2.5 cursor-pointer"
                        >
                          {item.image && (
                            <img
                              src={item.image}
                              alt={item.title}
                              referrerPolicy="no-referrer"
                              className="w-[100px] h-[64px] rounded-md object-cover shrink-0 bg-slate-100 group-hover:opacity-90 transition-opacity"
                            />
                          )}
                          <div className="min-w-0 flex-1">
                            <h3 className="text-[12.5px] font-bold text-[#062958] group-hover:text-[#0A4086] leading-[1.3] line-clamp-3">
                              {item.title}
                            </h3>
                            <p className="mt-1.5 flex items-center gap-1 text-[11px] text-[#5B708A]">
                              <Calendar className="w-3 h-3 shrink-0" />
                              <span>{item.date}</span>
                            </p>
                          </div>
                        </button>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <div className="p-6 text-center space-y-1.5">
                    <Megaphone className="w-6 h-6 text-slate-300 mx-auto" />
                    <p className="text-xs font-semibold text-[#4B617D]">
                      Belum ada berita terbaru yang ditayangkan.
                    </p>
                  </div>
                )}
              </section>

              {/* 2. E-Buletin Terbaru */}
              <section className="bg-white rounded-xl overflow-hidden border border-[#D4DFEE] shadow-xs">
                <div className="bg-gradient-to-r from-[#073A7A] to-[#0D4F9E] text-white px-3.5 py-2 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <BookOpen className="w-4 h-4 text-[#F8C924]" />
                    <h2 className="text-[15px] font-extrabold tracking-tight">E-Buletin Terbaru</h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleNavigate('ebulletin')}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-white/95 hover:text-[#F8C924] whitespace-nowrap cursor-pointer"
                  >
                    <span>Lihat Edisi</span>
                    <ArrowRight className="w-3 h-3" />
                  </button>
                </div>

                {latestEdition ? (
                  <div className="p-3 bg-gradient-to-br from-[#06326E] via-[#0A4692] to-[#0C55B0] text-white flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => setReadingEdition(latestEdition)}
                      className="w-[106px] shrink-0 rounded-md overflow-hidden shadow-lg border-2 border-white/85 bg-white hover:scale-[1.03] transition-transform cursor-pointer"
                      aria-label={`Buka ${latestEdition.editionLabel}`}
                    >
                      <img
                        src={latestEdition.coverImage}
                        alt={`Sampul ${latestEdition.editionLabel}`}
                        referrerPolicy="no-referrer"
                        className="w-full h-[126px] object-cover"
                      />
                    </button>

                    <div className="min-w-0 flex flex-col justify-between gap-2">
                      <div>
                        <p className="text-[12.5px] font-bold text-white leading-snug">
                          {latestEdition.editionLabel}
                        </p>
                        <p className="mt-0.5 text-[12.5px] font-medium text-white/95 leading-snug">
                          “{latestEdition.title}”
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setReadingEdition(latestEdition)}
                        className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-full bg-[#F8C924] hover:bg-[#FFD94A] text-[#06326E] text-xs font-extrabold shadow-sm transition-colors cursor-pointer self-start whitespace-nowrap"
                      >
                        <span>Baca Sekarang</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="p-6 text-center bg-gradient-to-br from-[#06326E] via-[#0A4692] to-[#0C55B0] text-white/90 space-y-1.5">
                    <BookOpen className="w-6 h-6 text-[#F8C924]/80 mx-auto" />
                    <p className="text-xs font-semibold">
                      Belum ada edisi E-Buletin yang diterbitkan.
                    </p>
                  </div>
                )}
              </section>

              {/* 3. Motto Banner Card */}
              <button
                type="button"
                onClick={() => handleNavigate('tentang')}
                className="relative rounded-xl overflow-hidden border border-[#D4DFEE] shadow-xs group cursor-pointer flex-1 min-h-[132px] bg-[#DCEAFB]"
                aria-label="Pendidikan Maju, Lotim Bermartabat — Tentang Kami"
              >
                <img
                  src="/assets/lentera/motto_banner.png"
                  alt="Pendidikan Maju, Lotim Bermartabat"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                />
              </button>
            </aside>
          </div>
        ) : (
          <CategoryDirectoryView
            key={`${activeView}-${activeSubcategory}`}
            view={activeView}
            initialSubcategory={activeSubcategory}
            searchQuery={submittedSearch}
            articles={allArticles}
            editions={EBULLETIN_EDITIONS}
            galleryItems={allGallery}
            regulations={allRegulations}
            clinicQuestions={allClinicQuestions}
            bookmarkedIds={bookmarkedIds}
            onBackHome={() => handleNavigate('beranda')}
            onOpenArticle={setReadingArticle}
            onOpenEdition={setReadingEdition}
            onOpenGallery={setLightboxIndex}
            onOpenSubmitModal={() => setSubmissionOpen(true)}
            onToggleBookmark={handleToggleBookmark}
            onAddClinicQuestion={handleAddClinicQuestion}
            onShowToast={showToast}
          />
        )}
      </main>

      <Footer
        bookmarkCount={bookmarkedIds.length}
        isAdmin={isAdmin}
        onNavigate={handleNavigate}
        onOpenSubmitModal={() => setSubmissionOpen(true)}
      />

      {/* Interactive Modals */}
      <ArticleReaderModal
        article={readingArticle}
        relatedArticles={relatedForReader}
        isBookmarked={readingArticle ? bookmarkedIds.includes(readingArticle.id) : false}
        onToggleBookmark={handleToggleBookmark}
        onClose={() => setReadingArticle(null)}
        onOpenArticle={setReadingArticle}
      />

      <EBulletinReaderModal
        edition={readingEdition}
        onClose={() => setReadingEdition(null)}
      />

      <GalleryLightbox
        items={allGallery}
        activeIndex={lightboxIndex}
        onChangeIndex={setLightboxIndex}
      />

      <SubmissionModal
        open={submissionOpen}
        onClose={() => setSubmissionOpen(false)}
        onSubmitArticle={handleSubmitArticle}
      />

      {/* Toast Notification */}
      {toastMessage && (
        <div
          role="status"
          className="fixed bottom-5 left-1/2 -translate-x-1/2 z-[60] px-5 py-2.5 rounded-full bg-[#06326E] text-white text-xs sm:text-sm font-semibold shadow-xl border border-[#F8C924]/60 no-print"
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
}
