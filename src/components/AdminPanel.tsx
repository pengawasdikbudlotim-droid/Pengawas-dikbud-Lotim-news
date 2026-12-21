import { useEffect, useState } from 'react';
import { User } from 'firebase/auth';
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  FileText,
  GraduationCap,
  Image as ImageIcon,
  Inbox,
  Layers,
  LogIn,
  LogOut,
  Newspaper,
  Pencil,
  Plus,
  RotateCcw,
  ShieldCheck,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import {
  Article,
  CategorySlug,
  ClinicQuestion,
  GalleryItem,
  RegulationDoc,
  TeachingResource,
} from '../types/bulletin';
import { CATEGORY_META } from '../data/bulletinData';
import { BOOTSTRAPPED_ADMIN_EMAIL } from '../lib/firebase';
import {
  addAdminToCloud,
  addGalleryToCloud,
  addRegulationToCloud,
  AdminRecord,
  answerClinicQuestionInCloud,
  BulletinState,
  deleteArticleFromCloud,
  deleteClinicQuestionFromCloud,
  deleteGalleryFromCloud,
  deleteRegulationFromCloud,
  deleteSubmissionFromCloud,
  fetchAdminsList,
  fetchSubmissionsForAdmin,
  removeAdminFromCloud,
  saveArticleToCloud,
  saveBulletinState,
  SubmissionRecord,
  updateSubmissionStatusInCloud,
} from '../services/bulletinFirestore';
import { DocumentImportControl } from './DocumentImportControl';
import { AdminPerangkatTab } from './AdminPerangkatTab';
import { formatFullIndonesianDate, getTodayIsoDate } from '../utils/dateFormat';

type AdminTab = 'artikel' | 'perangkat' | 'naskah' | 'klinik' | 'galeri' | 'regulasi' | 'admin';

interface AdminPanelProps {
  user: User | null;
  authReady: boolean;
  isAdmin: boolean;
  articles: Article[];
  cloudArticleIds: Set<string>;
  clinicQuestions: ClinicQuestion[];
  cloudClinicIds: Set<string>;
  galleryItems: GalleryItem[];
  cloudGalleryIds: Set<string>;
  regulations: RegulationDoc[];
  cloudRegulationIds: Set<string>;
  teachingResources: TeachingResource[];
  bulletinState: BulletinState;
  onSignIn: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onRefreshData: () => Promise<void>;
  onBackHome: () => void;
  onShowToast: (msg: string) => void;
}

const IMAGE_PRESETS = [
  { label: 'Gedung Pendidikan', value: '/assets/lentera/artikel_pilihan.png' },
  { label: 'Rapat Pengawas', value: '/assets/lentera/news_2.png' },
  { label: 'Kegiatan Literasi', value: '/assets/lentera/news_3.png' },
  { label: 'Pendampingan Laptop', value: '/assets/lentera/hero_educator.png' },
  { label: 'Menulis & Kurikulum', value: '/assets/lentera/klinik_pendidikan.png' },
  { label: 'Kegiatan Siswa 1', value: '/assets/lentera/galeri_1.png' },
  { label: 'Kegiatan Siswa 2', value: '/assets/lentera/galeri_2.png' },
  { label: 'Kegiatan Siswa 3', value: '/assets/lentera/galeri_3.png' },
];

export function AdminPanel({
  user,
  authReady,
  isAdmin,
  articles,
  cloudArticleIds,
  clinicQuestions,
  cloudClinicIds,
  galleryItems,
  cloudGalleryIds,
  regulations,
  cloudRegulationIds,
  teachingResources,
  bulletinState,
  onSignIn,
  onSignOut,
  onRefreshData,
  onBackHome,
  onShowToast,
}: AdminPanelProps) {
  const [tab, setTab] = useState<AdminTab>('artikel');
  const [busy, setBusy] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [confirmClearTab, setConfirmClearTab] = useState<
    'artikel' | 'galeri' | 'regulasi' | 'klinik' | null
  >(null);

  const [submissions, setSubmissions] = useState<SubmissionRecord[]>([]);
  const [adminsList, setAdminsList] = useState<AdminRecord[]>([]);

  // Article editor modal state
  const [editingArticle, setEditingArticle] = useState<Article | null>(null);
  const [artFormOpen, setArtFormOpen] = useState(false);
  const [artTitle, setArtTitle] = useState('');
  const [artCategory, setArtCategory] = useState<CategorySlug>('kabar-pendidikan');
  const [artSubcategory, setArtSubcategory] = useState('Berita Dinas');
  const [artIsoDate, setArtIsoDate] = useState(() => getTodayIsoDate());
  const [artAuthor, setArtAuthor] = useState('Drs. H. Lalu Suryadi, M.Pd.');
  const [artRole, setArtRole] = useState('Pengawas Sekolah');
  const [artRegion, setArtRegion] = useState('Kabupaten Lombok Timur');
  const [artImage, setArtImage] = useState(IMAGE_PRESETS[0].value);
  const [artExcerpt, setArtExcerpt] = useState('');
  const [artQuote, setArtQuote] = useState('');
  const [artBody, setArtBody] = useState('');
  const [artFeatured, setArtFeatured] = useState(false);
  const [artLatest, setArtLatest] = useState(true);

  // Clinic answer drafts
  const [answerDrafts, setAnswerDrafts] = useState<Record<string, string>>({});

  // Gallery add form
  const [galTitle, setGalTitle] = useState('');
  const [galLocation, setGalLocation] = useState('Selong, Lombok Timur');
  const [galCategory, setGalCategory] = useState('Kegiatan Sekolah');
  const [galIsoDate, setGalIsoDate] = useState(() => getTodayIsoDate());
  const [galImage, setGalImage] = useState(IMAGE_PRESETS[5].value);
  const [galCaption, setGalCaption] = useState('');

  // Regulation add form
  const [regCode, setRegCode] = useState('Surat Edaran · DIKBUD');
  const [regTitle, setRegTitle] = useState('');
  const [regCategory, setRegCategory] =
    useState<RegulationDoc['category']>('Perbup & Surat Edaran');
  const [regYear, setRegYear] = useState('2025');
  const [regSize, setRegSize] = useState('1,2 MB');
  const [regSummary, setRegSummary] = useState('');

  // Co-admin form
  const [newAdminUid, setNewAdminUid] = useState('');
  const [newAdminEmail, setNewAdminEmail] = useState('');
  const [newAdminName, setNewAdminName] = useState('');
  const [newAdminRole, setNewAdminRole] = useState<'editor' | 'super_admin'>('editor');

  const loadAdminExtras = async () => {
    if (!isAdmin) return;
    try {
      const [subs, admins] = await Promise.all([
        fetchSubmissionsForAdmin(),
        fetchAdminsList(),
      ]);
      setSubmissions(subs);
      setAdminsList(admins);
    } catch {
      // handled in helper console error
    }
  };

  useEffect(() => {
    if (isAdmin) {
      loadAdminExtras();
    }
  }, [isAdmin]);

  const openNewArticleForm = () => {
    setEditingArticle(null);
    setArtTitle('');
    setArtCategory('kabar-pendidikan');
    setArtSubcategory('Berita Dinas');
    setArtIsoDate(getTodayIsoDate());
    setArtAuthor(user?.displayName || 'Pengawas DIKBUD Lotim');
    setArtRole('Pengawas Sekolah');
    setArtRegion('Kabupaten Lombok Timur');
    setArtImage(IMAGE_PRESETS[0].value);
    setArtExcerpt('');
    setArtQuote('');
    setArtBody('');
    setArtFeatured(false);
    setArtLatest(true);
    setArtFormOpen(true);
  };

  const openEditArticleForm = (a: Article) => {
    setEditingArticle(a);
    setArtTitle(a.title);
    setArtCategory(a.category);
    setArtSubcategory(a.subcategory);
    setArtIsoDate(/^\d{4}-\d{2}-\d{2}$/.test(a.isoDate) ? a.isoDate : getTodayIsoDate());
    setArtAuthor(a.author.name);
    setArtRole(a.author.role);
    setArtRegion(a.author.region);
    setArtImage(a.image);
    setArtExcerpt(a.excerpt);
    setArtQuote(a.pullQuote || '');
    setArtBody(a.paragraphs.join('\n\n'));
    setArtFeatured(Boolean(a.featured));
    setArtLatest(Boolean(a.isLatest));
    setArtFormOpen(true);
  };

  const handleSaveArticle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!artTitle.trim() || !artBody.trim()) {
      onShowToast('Judul dan isi artikel wajib diisi.');
      return;
    }
    setBusy(true);
    try {
      const validIso = /^\d{4}-\d{2}-\d{2}$/.test(artIsoDate) ? artIsoDate : getTodayIsoDate();
      const paragraphs = artBody
        .split(/\n+/)
        .map((p) => p.trim())
        .filter(Boolean);
      const isCloudExisting = editingArticle ? cloudArticleIds.has(editingArticle.id) : false;

      const payload: Article = {
        id: editingArticle ? editingArticle.id : '',
        title: artTitle.trim(),
        excerpt: artExcerpt.trim() || paragraphs[0].slice(0, 220),
        category: artCategory,
        subcategory: artSubcategory.trim() || 'Berita Dinas',
        date: formatFullIndonesianDate(validIso),
        isoDate: validIso,
        readTime: `${Math.max(2, Math.ceil(artBody.split(/\s+/).length / 160))} menit baca`,
        image: artImage.trim() || IMAGE_PRESETS[0].value,
        author: {
          name: artAuthor.trim() || 'Pengawas DIKBUD Lotim',
          role: artRole.trim() || 'Pengawas Sekolah',
          region: artRegion.trim() || 'Kabupaten Lombok Timur',
        },
        featured: artFeatured,
        isLatest: artLatest,
        views: editingArticle?.views ?? 1,
        pullQuote: artQuote.trim() || undefined,
        paragraphs,
        keyTakeaways: editingArticle?.keyTakeaways,
      };

      await saveArticleToCloud(payload, !isCloudExisting, !isCloudExisting && Boolean(editingArticle));
      setArtFormOpen(false);
      await onRefreshData();
      onShowToast(
        isCloudExisting ? 'Artikel berhasil diperbarui di database.' : 'Artikel baru berhasil diterbitkan!'
      );
    } catch (err) {
      onShowToast(err instanceof Error ? err.message : 'Gagal menyimpan artikel.');
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteArticle = async (id: string) => {
    setBusy(true);
    try {
      if (cloudArticleIds.has(id)) {
        await deleteArticleFromCloud(id);
      }
      setConfirmDeleteId(null);
      await onRefreshData();
      onShowToast('Artikel berhasil dihapus dari buletin.');
    } catch {
      onShowToast('Gagal menghapus artikel. Coba lagi.');
    } finally {
      setBusy(false);
    }
  };

  const handleRestoreArticle = async (id: string) => {
    setBusy(true);
    try {
      await saveBulletinState({
        ...bulletinState,
        hiddenArticleIds: bulletinState.hiddenArticleIds.filter((item) => item !== id),
      });
      await onRefreshData();
      onShowToast('ID artikel dihapus dari daftar arsip take down.');
    } catch {
      onShowToast('Gagal memperbarui daftar arsip.');
    } finally {
      setBusy(false);
    }
  };

  const handleClearHiddenArticles = async () => {
    setBusy(true);
    try {
      await saveBulletinState({
        ...bulletinState,
        hiddenArticleIds: [],
      });
      await onRefreshData();
      onShowToast('Daftar arsip take down berhasil dibersihkan.');
    } catch {
      onShowToast('Gagal membersihkan daftar arsip.');
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteGalleryItem = async (id: string) => {
    setBusy(true);
    try {
      if (cloudGalleryIds.has(id)) {
        await deleteGalleryFromCloud(id);
      }
      await onRefreshData();
      onShowToast('Foto galeri berhasil dihapus.');
    } catch {
      onShowToast('Gagal menghapus foto.');
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteRegulationItem = async (id: string) => {
    setBusy(true);
    try {
      if (cloudRegulationIds.has(id)) {
        await deleteRegulationFromCloud(id);
      }
      await onRefreshData();
      onShowToast('Dokumen regulasi berhasil dihapus.');
    } catch {
      onShowToast('Gagal menghapus dokumen.');
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteClinicItem = async (id: string) => {
    setBusy(true);
    try {
      if (cloudClinicIds.has(id)) {
        await deleteClinicQuestionFromCloud(id);
      }
      await onRefreshData();
      onShowToast('Pertanyaan Klinik Pendidikan dihapus.');
    } catch {
      onShowToast('Gagal menghapus pertanyaan.');
    } finally {
      setBusy(false);
    }
  };

  const handleClearAllInTab = async (target: 'artikel' | 'galeri' | 'regulasi' | 'klinik') => {
    setBusy(true);
    try {
      if (target === 'artikel') {
        for (const a of articles) {
          if (cloudArticleIds.has(a.id)) await deleteArticleFromCloud(a.id);
        }
        await saveBulletinState({ ...bulletinState, hiddenArticleIds: [] });
        onShowToast('Seluruh artikel berhasil dikosongkan.');
      } else if (target === 'galeri') {
        for (const g of galleryItems) {
          if (cloudGalleryIds.has(g.id)) await deleteGalleryFromCloud(g.id);
        }
        await saveBulletinState({ ...bulletinState, hiddenGalleryIds: [] });
        onShowToast('Seluruh foto galeri berhasil dikosongkan.');
      } else if (target === 'regulasi') {
        for (const r of regulations) {
          if (cloudRegulationIds.has(r.id)) await deleteRegulationFromCloud(r.id);
        }
        await saveBulletinState({ ...bulletinState, hiddenRegulationIds: [] });
        onShowToast('Seluruh dokumen regulasi berhasil dikosongkan.');
      } else if (target === 'klinik') {
        for (const c of clinicQuestions) {
          if (cloudClinicIds.has(c.id)) await deleteClinicQuestionFromCloud(c.id);
        }
        await saveBulletinState({ ...bulletinState, hiddenClinicIds: [] });
        onShowToast('Seluruh pertanyaan Klinik Pendidikan berhasil dikosongkan.');
      }
      setConfirmClearTab(null);
      await onRefreshData();
    } catch {
      onShowToast('Gagal mengosongkan data. Silakan coba kembali.');
    } finally {
      setBusy(false);
    }
  };

  const handleApproveSubmission = async (sub: SubmissionRecord) => {
    setBusy(true);
    try {
      const validIso =
        sub.isoDate && /^\d{4}-\d{2}-\d{2}$/.test(sub.isoDate)
          ? sub.isoDate
          : getTodayIsoDate();
      await saveArticleToCloud(
        {
          id: '',
          title: sub.title,
          excerpt: sub.excerpt || sub.paragraphs[0]?.slice(0, 220) || sub.title,
          category: sub.category,
          subcategory:
            sub.subcategory ||
            CATEGORY_META[sub.category].subcategories.find((s) => s !== 'Semua') ||
            'Kontribusi',
          date: sub.date || formatFullIndonesianDate(validIso),
          isoDate: validIso,
          readTime: `${Math.max(2, Math.ceil(sub.paragraphs.join(' ').split(/\s+/).length / 160))} menit baca`,
          image: sub.image,
          author: {
            name: sub.authorName,
            role: sub.authorRole,
            region: sub.authorRegion,
          },
          featured: false,
          isLatest: true,
          views: 1,
          paragraphs: sub.paragraphs,
        },
        true
      );
      await updateSubmissionStatusInCloud(sub.id, 'approved');
      await Promise.all([loadAdminExtras(), onRefreshData()]);
      onShowToast('Naskah disetujui dan langsung terbit di halaman buletin!');
    } catch {
      onShowToast('Gagal menyetujui naskah.');
    } finally {
      setBusy(false);
    }
  };

  const handleRejectSubmission = async (subId: string) => {
    setBusy(true);
    try {
      await deleteSubmissionFromCloud(subId);
      await loadAdminExtras();
      onShowToast('Naskah telah dihapus dari antrean.');
    } catch {
      onShowToast('Gagal menghapus naskah.');
    } finally {
      setBusy(false);
    }
  };

  const handleAnswerClinic = async (cq: ClinicQuestion) => {
    const draft = (answerDrafts[cq.id] ?? cq.answer ?? '').trim();
    if (!draft) {
      onShowToast('Mohon tuliskan jawaban terlebih dahulu.');
      return;
    }
    setBusy(true);
    try {
      await answerClinicQuestionInCloud(
        cq.id,
        draft,
        `${user?.displayName || 'Admin Pengawas'} (Pengawas DIKBUD Lotim)`
      );
      await onRefreshData();
      onShowToast('Jawaban Klinik Pendidikan berhasil disimpan & ditayangkan.');
    } catch {
      onShowToast('Gagal menyimpan jawaban (pastikan pertanyaan tersimpan di cloud).');
    } finally {
      setBusy(false);
    }
  };

  const handleAddGallery = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!galTitle.trim() || !galCaption.trim()) {
      onShowToast('Judul foto dan keterangan wajib diisi.');
      return;
    }
    setBusy(true);
    try {
      const validGalIso = /^\d{4}-\d{2}-\d{2}$/.test(galIsoDate) ? galIsoDate : getTodayIsoDate();
      await addGalleryToCloud({
        title: galTitle.trim(),
        location: galLocation.trim() || 'Kabupaten Lombok Timur',
        date: formatFullIndonesianDate(validGalIso),
        category: galCategory,
        image: galImage.trim() || IMAGE_PRESETS[5].value,
        caption: galCaption.trim(),
      });
      setGalTitle('');
      setGalCaption('');
      setGalIsoDate(getTodayIsoDate());
      await onRefreshData();
      onShowToast('Foto kegiatan berhasil ditambahkan ke galeri.');
    } catch {
      onShowToast('Gagal menambahkan foto galeri.');
    } finally {
      setBusy(false);
    }
  };

  const handleAddRegulation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!regTitle.trim() || !regSummary.trim()) {
      onShowToast('Judul dokumen dan ringkasan wajib diisi.');
      return;
    }
    setBusy(true);
    try {
      await addRegulationToCloud({
        code: regCode.trim() || 'Regulasi',
        title: regTitle.trim(),
        category: regCategory,
        year: regYear.trim(),
        size: regSize.trim() || '1,0 MB',
        summary: regSummary.trim(),
        highlights: ['Dokumen resmi arsip Pengawas DIKBUD Kabupaten Lombok Timur'],
      });
      setRegTitle('');
      setRegSummary('');
      await onRefreshData();
      onShowToast('Referensi regulasi berhasil ditambahkan.');
    } catch {
      onShowToast('Gagal menambahkan regulasi.');
    } finally {
      setBusy(false);
    }
  };

  const handleAddCoAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAdminUid.trim() || !newAdminEmail.trim() || !newAdminName.trim()) {
      onShowToast('Lengkapi UID, email, dan nama pengelola.');
      return;
    }
    setBusy(true);
    try {
      await addAdminToCloud({
        uid: newAdminUid.trim(),
        email: newAdminEmail.trim(),
        name: newAdminName.trim(),
        role: newAdminRole,
      });
      setNewAdminUid('');
      setNewAdminEmail('');
      setNewAdminName('');
      await loadAdminExtras();
      onShowToast('Pengelola baru berhasil ditambahkan.');
    } catch {
      onShowToast('Gagal menambahkan pengelola.');
    } finally {
      setBusy(false);
    }
  };

  if (!authReady) {
    return (
      <div className="bg-white rounded-xl border border-[#DCE6F3] p-10 text-center text-sm text-[#4B617D]">
        Memeriksa status akun Google...
      </div>
    );
  }

  // Signed-out login screen
  if (!user) {
    return (
      <div className="max-w-lg mx-auto my-8 bg-white rounded-2xl border border-[#DCE6F3] shadow-sm overflow-hidden">
        <div className="bg-gradient-to-r from-[#06326E] to-[#0D56AC] text-white p-6 text-center">
          <div className="w-14 h-14 mx-auto rounded-full bg-[#F8C924] text-[#06326E] flex items-center justify-center mb-3 shadow-md">
            <ShieldCheck className="w-7 h-7" />
          </div>
          <h1 className="text-xl font-extrabold">Panel Admin Lentera Edu Lotim</h1>
          <p className="text-xs text-white/85 mt-1">
            Masuk dengan akun Google resmi pengelola untuk mengelola seluruh isi buletin.
          </p>
        </div>
        <div className="p-6 sm:p-8 space-y-4 text-center">
          <p className="text-sm text-[#355070] leading-relaxed">
            Akun pengelola utama yang terdaftar:<br />
            <strong className="text-[#06326E]">{BOOTSTRAPPED_ADMIN_EMAIL}</strong>
          </p>
          <button
            type="button"
            onClick={onSignIn}
            className="w-full inline-flex items-center justify-center gap-2.5 px-5 py-3 rounded-xl bg-[#0A4086] hover:bg-[#06326E] text-white text-sm font-bold shadow-sm transition-colors cursor-pointer"
          >
            <LogIn className="w-4 h-4 text-[#F8C924]" />
            <span>Masuk dengan Google</span>
          </button>
          <button
            type="button"
            onClick={onBackHome}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#4B617D] hover:text-[#0A4086] cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Kembali ke Beranda</span>
          </button>
        </div>
      </div>
    );
  }

  // Signed-in non-admin view
  if (!isAdmin) {
    return (
      <div className="max-w-lg mx-auto my-8 bg-white rounded-2xl border border-[#DCE6F3] shadow-sm p-6 sm:p-8 text-center space-y-4">
        <div className="w-12 h-12 mx-auto rounded-full bg-amber-100 text-amber-700 flex items-center justify-center">
          <ShieldCheck className="w-6 h-6" />
        </div>
        <h1 className="text-lg font-extrabold text-[#062958]">Akses Terbatas Pengelola</h1>
        <p className="text-sm text-[#355070]">
          Anda masuk sebagai <strong>{user.email}</strong> (UID:{' '}
          <code className="text-xs bg-slate-100 px-1.5 py-0.5 rounded">{user.uid}</code>). Akun ini
          belum terdaftar sebagai admin pengelola buletin.
        </p>
        <p className="text-xs text-[#5B708A]">
          Silakan masuk dengan akun <strong>{BOOTSTRAPPED_ADMIN_EMAIL}</strong> atau minta admin
          utama menambahkan UID Anda di tab Pengelola.
        </p>
        <div className="flex items-center justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={onSignOut}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0A4086] text-white text-xs font-bold cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Ganti Akun</span>
          </button>
          <button
            type="button"
            onClick={onBackHome}
            className="px-4 py-2 rounded-lg border border-slate-300 text-xs font-bold text-[#1E3A5F] cursor-pointer"
          >
            Kembali ke Beranda
          </button>
        </div>
      </div>
    );
  }

  const pendingSubsCount = submissions.filter((s) => s.status === 'pending').length;
  const pendingClinicCount = clinicQuestions.filter(
    (c) => c.status === 'Menunggu Tanggapan'
  ).length;

  const tabs: { id: AdminTab; label: string; icon: typeof Newspaper; badge?: number }[] = [
    { id: 'artikel', label: 'Artikel', icon: Newspaper },
    { id: 'perangkat', label: 'File Perangkat', icon: Layers },
    { id: 'naskah', label: 'Naskah Masuk', icon: Inbox, badge: pendingSubsCount },
    { id: 'klinik', label: 'Klinik Q&A', icon: GraduationCap, badge: pendingClinicCount },
    { id: 'galeri', label: 'Galeri', icon: ImageIcon },
    { id: 'regulasi', label: 'Regulasi', icon: FileText },
    { id: 'admin', label: 'Pengelola', icon: Users },
  ];

  return (
    <div className="space-y-5">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-[#06326E] to-[#0D56AC] text-white rounded-xl p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-sm">
        <div>
          <button
            type="button"
            onClick={onBackHome}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#F8C924] hover:underline mb-2 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Kembali ke Tampilan Publik</span>
          </button>
          <h1 className="text-2xl font-extrabold tracking-tight flex items-center gap-2">
            <ShieldCheck className="w-6 h-6 text-[#F8C924]" />
            <span>Panel Admin Pengelola Buletin</span>
          </h1>
          <p className="text-xs sm:text-sm text-white/85 mt-1">
            Masuk sebagai <strong>{user.displayName || 'Admin'}</strong> ({user.email})
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onSignOut}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white/15 hover:bg-white/25 text-white text-xs font-bold cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>Keluar</span>
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-1.5 bg-white p-1.5 rounded-xl border border-[#DCE6F3]">
        {tabs.map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                active ? 'bg-[#0A4086] text-white' : 'text-[#1E3A5F] hover:bg-[#EBF4FF]'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{t.label}</span>
              {t.badge ? (
                <span className="ml-0.5 px-1.5 py-0.5 rounded-full bg-[#F8C924] text-[#06326E] text-[10px] font-extrabold tabular-nums">
                  {t.badge}
                </span>
              ) : null}
            </button>
          );
        })}
      </div>

      {/* TAB 1: ARTIKEL */}
      {tab === 'artikel' && (
        <div className="bg-white rounded-xl border border-[#DCE6F3] p-5 sm:p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-extrabold text-[#062958]">Kelola Artikel & Berita</h2>
              <p className="text-xs text-[#4B617D]">
                {articles.length} artikel aktif tersimpan di cloud Firestore.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 self-start">
              {articles.length > 0 &&
                (confirmClearTab === 'artikel' ? (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleClearAllInTab('artikel')}
                      className="px-3 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-bold cursor-pointer"
                    >
                      Ya, Hapus Semua
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmClearTab(null)}
                      className="px-3 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
                    >
                      Batal
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => setConfirmClearTab('artikel')}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-red-50 hover:bg-red-100 text-red-700 text-xs font-bold cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Hapus Semua</span>
                  </button>
                ))}
              <button
                type="button"
                onClick={openNewArticleForm}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0A4086] hover:bg-[#06326E] text-white text-xs font-bold cursor-pointer"
              >
                <Plus className="w-4 h-4 text-[#F8C924]" />
                <span>Tulis Artikel Baru</span>
              </button>
            </div>
          </div>

          {articles.length > 0 ? (
            <div className="divide-y divide-slate-100">
              {articles.map((a) => {
                const isConfirming = confirmDeleteId === a.id;
                return (
                  <div
                    key={a.id}
                    className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <img
                        src={a.image}
                        alt={a.title}
                        referrerPolicy="no-referrer"
                        className="w-16 h-12 rounded-md object-cover shrink-0 bg-slate-100"
                      />
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-[#062958] truncate">{a.title}</p>
                        <p className="text-xs text-[#4B617D] mt-0.5">
                          {CATEGORY_META[a.category].label}
                          {a.subcategory ? ` · ${a.subcategory}` : ''} · {a.date}
                          {a.featured ? ' · Pilihan' : ''}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => openEditArticleForm(a)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#EBF4FF] hover:bg-[#D5E7FD] text-[#0A4086] text-xs font-bold cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        <span>Edit</span>
                      </button>
                      {isConfirming ? (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleDeleteArticle(a.id)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-bold cursor-pointer"
                          >
                            <span>Ya, Hapus</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
                          >
                            Batal
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => setConfirmDeleteId(a.id)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-700 text-xs font-bold cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Hapus</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="py-10 text-center rounded-xl border border-dashed border-slate-200 bg-slate-50/70 space-y-1.5">
              <Newspaper className="w-8 h-8 text-slate-300 mx-auto" />
              <p className="text-sm font-bold text-[#062958]">Belum ada artikel yang diterbitkan.</p>
              <p className="text-xs text-[#4B617D]">
                Klik tombol <strong>Tulis Artikel Baru</strong> di atas untuk mulai menerbitkan naskah atau impor dari Google Drive.
              </p>
            </div>
          )}

          {bulletinState.hiddenArticleIds.length > 0 && (
            <div className="mt-6 pt-5 border-t border-slate-200 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-extrabold text-[#4B617D]">
                  Catatan Arsip Take Down Lama ({bulletinState.hiddenArticleIds.length})
                </h3>
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleClearHiddenArticles}
                  className="text-xs font-bold text-[#0A4086] hover:underline cursor-pointer"
                >
                  Bersihkan Daftar
                </button>
              </div>
              <div className="space-y-2">
                {bulletinState.hiddenArticleIds.map((hid) => (
                  <div
                    key={hid}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3 rounded-lg bg-slate-50 border border-slate-200"
                  >
                    <span className="text-xs font-semibold text-slate-600 line-through truncate">
                      ID Artikel: {hid}
                    </span>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleRestoreArticle(hid)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-300 hover:bg-[#EBF4FF] text-[#0A4086] text-xs font-bold shrink-0 cursor-pointer self-start"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Hapus dari Daftar</span>
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB: FILE PERANGKAT PEMBELAJARAN */}
      {tab === 'perangkat' && (
        <AdminPerangkatTab
          resources={teachingResources}
          defaultContributor={user.displayName || 'Pengawas DIKBUD Lombok Timur'}
          onRefreshData={onRefreshData}
          onShowToast={onShowToast}
        />
      )}

      {/* TAB 2: NASKAH MASUK */}
      {tab === 'naskah' && (
        <div className="bg-white rounded-xl border border-[#DCE6F3] p-5 sm:p-6 space-y-4">
          <h2 className="text-lg font-extrabold text-[#062958]">Moderasi Naskah Kontributor</h2>
          {submissions.length === 0 ? (
            <p className="text-sm text-[#4B617D] py-6 text-center">
              Belum ada naskah kiriman kontributor yang masuk.
            </p>
          ) : (
            <div className="space-y-3">
              {submissions.map((sub) => (
                <div
                  key={sub.id}
                  className="p-4 rounded-xl border border-slate-200 bg-[#F9FBFE] space-y-2"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-bold text-[#0A4086]">
                      {CATEGORY_META[sub.category].label}
                      {sub.subcategory ? ` · ${sub.subcategory}` : ''} · oleh {sub.authorName}
                      {sub.date || sub.submittedAtLabel
                        ? ` · ${sub.date || sub.submittedAtLabel}`
                        : ''}
                    </span>
                    <span
                      className={`font-bold ${
                        sub.status === 'approved'
                          ? 'text-emerald-700'
                          : sub.status === 'rejected'
                            ? 'text-red-700'
                            : 'text-amber-700'
                      }`}
                    >
                      {sub.status === 'approved'
                        ? 'Diterbitkan'
                        : sub.status === 'rejected'
                          ? 'Ditolak'
                          : 'Menunggu Tinjauan'}
                    </span>
                  </div>
                  <h3 className="text-base font-extrabold text-[#062958]">{sub.title}</h3>
                  <p className="text-xs text-[#355070] leading-relaxed line-clamp-3">
                    {sub.excerpt || sub.paragraphs[0]}
                  </p>
                  <div className="flex flex-wrap gap-2 pt-1">
                    {sub.status === 'pending' && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleApproveSubmission(sub)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Setujui & Terbitkan</span>
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleRejectSubmission(sub.id)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-700 text-xs font-bold cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Hapus</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: KLINIK Q&A */}
      {tab === 'klinik' && (
        <div className="bg-white rounded-xl border border-[#DCE6F3] p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-extrabold text-[#062958]">Tanggapi Pertanyaan Klinik Pendidikan</h2>
            {clinicQuestions.length > 0 &&
              (confirmClearTab === 'klinik' ? (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleClearAllInTab('klinik')}
                    className="px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-bold cursor-pointer"
                  >
                    Ya, Hapus Semua
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmClearTab(null)}
                    className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
                  >
                    Batal
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => setConfirmClearTab('klinik')}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-700 text-xs font-bold cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Hapus Semua</span>
                </button>
              ))}
          </div>
          {clinicQuestions.length > 0 ? (
            <div className="space-y-4">
              {clinicQuestions.map((cq) => (
                <div
                  key={cq.id}
                  className="p-4 rounded-xl border border-slate-200 space-y-2.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-bold text-[#0A4086]">
                      {cq.topic} · {cq.date}
                    </span>
                    <span
                      className={`font-bold ${
                        cq.status === 'Terjawab' ? 'text-emerald-700' : 'text-amber-700'
                      }`}
                    >
                      {cq.status}
                    </span>
                  </div>
                  <p className="text-sm font-bold text-[#062958]">“{cq.question}”</p>
                  <p className="text-xs text-[#5B708A]">
                    Oleh {cq.asker} · {cq.school}
                  </p>
                  <div className="space-y-2 pt-1">
                    <textarea
                      rows={3}
                      value={answerDrafts[cq.id] ?? cq.answer ?? ''}
                      onChange={(e) =>
                        setAnswerDrafts((prev) => ({ ...prev, [cq.id]: e.target.value }))
                      }
                      placeholder="Tuliskan tanggapan resmi pengawas di sini..."
                      className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#0A4086]"
                    />
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleAnswerClinic(cq)}
                        className="px-4 py-1.5 rounded-lg bg-[#0A4086] hover:bg-[#06326E] text-white text-xs font-bold cursor-pointer"
                      >
                        Simpan & Tayangkan Jawaban
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleDeleteClinicItem(cq.id)}
                        className="px-3 py-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-700 text-xs font-bold cursor-pointer"
                      >
                        Hapus
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-[#4B617D] py-8 text-center">
              Belum ada pertanyaan Klinik Pendidikan yang masuk.
            </p>
          )}
        </div>
      )}

      {/* TAB 4: GALERI */}
      {tab === 'galeri' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <form
            onSubmit={handleAddGallery}
            className="bg-white rounded-xl border border-[#DCE6F3] p-5 space-y-3 h-fit"
          >
            <h2 className="text-base font-extrabold text-[#062958]">Tambah Foto Kegiatan</h2>
            <input
              type="text"
              value={galTitle}
              onChange={(e) => setGalTitle(e.target.value)}
              placeholder="Judul kegiatan *"
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300"
            />
            <input
              type="text"
              value={galLocation}
              onChange={(e) => setGalLocation(e.target.value)}
              placeholder="Lokasi sekolah / kecamatan"
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300"
            />
            <select
              value={galCategory}
              onChange={(e) => setGalCategory(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 bg-white"
            >
              <option>Kegiatan Sekolah</option>
              <option>Supervisi Lapangan</option>
              <option>Koordinasi</option>
              <option>Pembiasaan Pagi</option>
              <option>Prestasi</option>
            </select>
            <div className="space-y-1">
              <label className="flex items-center gap-1.5 text-[11px] font-bold text-[#06326E]">
                <Calendar className="w-3.5 h-3.5 text-[#0A4086]" />
                <span>Hari / Tanggal / Bulan / Tahun Kegiatan</span>
              </label>
              <input
                type="date"
                value={galIsoDate}
                onChange={(e) => setGalIsoDate(e.target.value || getTodayIsoDate())}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 bg-white"
              />
              <p className="text-[11px] text-[#4B617D]">
                Tampil: <strong className="text-[#062958]">{formatFullIndonesianDate(galIsoDate)}</strong>
              </p>
            </div>
            <select
              value={galImage}
              onChange={(e) => setGalImage(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 bg-white"
            >
              {IMAGE_PRESETS.map((p) => (
                <option key={p.value} value={p.value}>
                  {p.label}
                </option>
              ))}
            </select>
            <textarea
              rows={3}
              value={galCaption}
              onChange={(e) => setGalCaption(e.target.value)}
              placeholder="Keterangan singkat dokumentasi *"
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300"
            />
            <button
              type="submit"
              disabled={busy}
              className="w-full py-2.5 rounded-lg bg-[#0A4086] hover:bg-[#06326E] text-white text-xs font-bold cursor-pointer"
            >
              Tambahkan ke Galeri
            </button>
          </form>

          <div className="lg:col-span-2 bg-white rounded-xl border border-[#DCE6F3] p-5 space-y-4 h-fit">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-extrabold text-[#062958]">
                Daftar Foto Galeri ({galleryItems.length})
              </h3>
              {galleryItems.length > 0 &&
                (confirmClearTab === 'galeri' ? (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleClearAllInTab('galeri')}
                      className="px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-bold cursor-pointer"
                    >
                      Ya, Hapus Semua
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmClearTab(null)}
                      className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
                    >
                      Batal
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => setConfirmClearTab('galeri')}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-700 text-xs font-bold cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Hapus Semua</span>
                  </button>
                ))}
            </div>
            {galleryItems.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {galleryItems.map((g) => (
                  <div key={g.id} className="rounded-lg border border-slate-200 overflow-hidden">
                    <img
                      src={g.image}
                      alt={g.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-32 object-cover bg-slate-100"
                    />
                    <div className="p-3 flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-[#062958] truncate">{g.title}</p>
                        <p className="text-[11px] text-[#5B708A]">{g.location}</p>
                      </div>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleDeleteGalleryItem(g.id)}
                        className="p-1.5 text-red-600 hover:bg-red-50 rounded cursor-pointer shrink-0"
                        aria-label="Hapus foto"
                        title="Hapus foto"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="py-10 text-center rounded-xl border border-dashed border-slate-200 bg-slate-50/70 space-y-1.5">
                <ImageIcon className="w-8 h-8 text-slate-300 mx-auto" />
                <p className="text-sm font-bold text-[#062958]">Galeri kegiatan masih kosong.</p>
                <p className="text-xs text-[#4B617D]">
                  Tambahkan foto dokumentasi baru melalui formulir di samping.
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 5: REGULASI */}
      {tab === 'regulasi' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <form
            onSubmit={handleAddRegulation}
            className="bg-white rounded-xl border border-[#DCE6F3] p-5 space-y-3 h-fit"
          >
            <h2 className="text-base font-extrabold text-[#062958]">Tambah Regulasi / Referensi</h2>
            <input
              type="text"
              value={regCode}
              onChange={(e) => setRegCode(e.target.value)}
              placeholder="Kode / Sumber (mis. SE DIKBUD)"
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300"
            />
            <input
              type="text"
              value={regTitle}
              onChange={(e) => setRegTitle(e.target.value)}
              placeholder="Judul dokumen *"
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300"
            />
            <select
              value={regCategory}
              onChange={(e) => setRegCategory(e.target.value as RegulationDoc['category'])}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 bg-white"
            >
              <option>Permendikdasmen</option>
              <option>Perbup & Surat Edaran</option>
              <option>Panduan Supervisi</option>
              <option>Kurikulum & Asesmen</option>
            </select>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                value={regYear}
                onChange={(e) => setRegYear(e.target.value)}
                placeholder="Tahun"
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300"
              />
              <input
                type="text"
                value={regSize}
                onChange={(e) => setRegSize(e.target.value)}
                placeholder="Ukuran PDF"
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300"
              />
            </div>
            <textarea
              rows={3}
              value={regSummary}
              onChange={(e) => setRegSummary(e.target.value)}
              placeholder="Ringkasan isi dokumen *"
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300"
            />
            <button
              type="submit"
              disabled={busy}
              className="w-full py-2.5 rounded-lg bg-[#0A4086] hover:bg-[#06326E] text-white text-xs font-bold cursor-pointer"
            >
              Simpan Regulasi
            </button>
          </form>

          <div className="lg:col-span-2 bg-white rounded-xl border border-[#DCE6F3] p-5 space-y-3 h-fit">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-extrabold text-[#062958]">
                Daftar Regulasi & Referensi ({regulations.length})
              </h3>
              {regulations.length > 0 &&
                (confirmClearTab === 'regulasi' ? (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleClearAllInTab('regulasi')}
                      className="px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-bold cursor-pointer"
                    >
                      Ya, Hapus Semua
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmClearTab(null)}
                      className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
                    >
                      Batal
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => setConfirmClearTab('regulasi')}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-700 text-xs font-bold cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Hapus Semua</span>
                  </button>
                ))}
            </div>
            {regulations.length > 0 ? (
              <div className="divide-y divide-slate-100">
                {regulations.map((r) => (
                  <div key={r.id} className="py-3 flex items-start justify-between gap-3">
                    <div>
                      <p className="text-[11px] font-bold text-[#3B2F8A]">
                        {r.code} · {r.year}
                      </p>
                      <p className="text-sm font-bold text-[#062958]">{r.title}</p>
                      <p className="text-xs text-[#4B617D] mt-0.5 line-clamp-2">{r.summary}</p>
                    </div>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleDeleteRegulationItem(r.id)}
                      className="p-1.5 text-red-600 hover:bg-red-50 rounded cursor-pointer shrink-0"
                      aria-label="Hapus regulasi"
                      title="Hapus regulasi"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <div className="py-10 text-center rounded-xl border border-dashed border-slate-200 bg-slate-50/70 space-y-1.5">
                <FileText className="w-8 h-8 text-slate-300 mx-auto" />
                <p className="text-sm font-bold text-[#062958]">Belum ada dokumen regulasi.</p>
                <p className="text-xs text-[#4B617D]">
                  Tambahkan referensi atau surat edaran melalui formulir di samping.
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 6: PENGELOLA */}
      {tab === 'admin' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="bg-white rounded-xl border border-[#DCE6F3] p-5 space-y-3">
            <h2 className="text-base font-extrabold text-[#062958]">Daftar Pengelola Resmi</h2>
            <div className="p-3.5 rounded-lg bg-[#F0F6FD] border border-[#CFE0F5]">
              <p className="text-sm font-bold text-[#06326E]">Admin Utama (Terverifikasi)</p>
              <p className="text-xs text-[#355070]">{BOOTSTRAPPED_ADMIN_EMAIL}</p>
            </div>
            {adminsList.map((adm) => (
              <div
                key={adm.uid}
                className="p-3 rounded-lg border border-slate-200 flex items-center justify-between gap-2"
              >
                <div>
                  <p className="text-sm font-bold text-[#0F2442]">{adm.name}</p>
                  <p className="text-xs text-[#4B617D]">
                    {adm.email} · {adm.role === 'super_admin' ? 'Admin Utama' : 'Editor'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    await removeAdminFromCloud(adm.uid);
                    await loadAdminExtras();
                    onShowToast('Akses pengelola dicabut.');
                  }}
                  className="p-1.5 text-red-600 hover:bg-red-50 rounded cursor-pointer"
                  aria-label="Hapus admin"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>

          <form
            onSubmit={handleAddCoAdmin}
            className="bg-white rounded-xl border border-[#DCE6F3] p-5 space-y-3 h-fit"
          >
            <h2 className="text-base font-extrabold text-[#062958]">Tambah Rekan Editor / Pengawas</h2>
            <p className="text-xs text-[#4B617D]">
              Minta rekan Anda masuk sekali melalui halaman ini untuk melihat UID akun Google-nya,
              lalu masukkan di bawah.
            </p>
            <input
              type="text"
              value={newAdminUid}
              onChange={(e) => setNewAdminUid(e.target.value)}
              placeholder="Firebase UID pengguna *"
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300"
            />
            <input
              type="email"
              value={newAdminEmail}
              onChange={(e) => setNewAdminEmail(e.target.value)}
              placeholder="Alamat email Google *"
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300"
            />
            <input
              type="text"
              value={newAdminName}
              onChange={(e) => setNewAdminName(e.target.value)}
              placeholder="Nama lengkap & gelar *"
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300"
            />
            <select
              value={newAdminRole}
              onChange={(e) => setNewAdminRole(e.target.value as 'editor' | 'super_admin')}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 bg-white"
            >
              <option value="editor">Editor Buletin</option>
              <option value="super_admin">Admin Utama</option>
            </select>
            <button
              type="submit"
              disabled={busy}
              className="w-full py-2.5 rounded-lg bg-[#0A4086] hover:bg-[#06326E] text-white text-xs font-bold cursor-pointer"
            >
              Tambahkan Pengelola
            </button>
          </form>
        </div>
      )}

      {/* Article Editor Modal */}
      {artFormOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#041D3F]/75 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[92vh] flex flex-col overflow-hidden">
            <div className="bg-[#06326E] text-white px-5 py-4 flex items-center justify-between">
              <h2 className="text-base font-extrabold">
                {editingArticle ? 'Edit Artikel Buletin' : 'Tulis Artikel Baru'}
              </h2>
              <button
                type="button"
                onClick={() => setArtFormOpen(false)}
                className="p-1.5 rounded-lg bg-white/10 hover:bg-white/25 cursor-pointer"
                aria-label="Tutup editor"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSaveArticle} className="overflow-y-auto p-5 space-y-3.5">
              <input
                type="text"
                value={artTitle}
                onChange={(e) => setArtTitle(e.target.value)}
                placeholder="Judul Artikel *"
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300"
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-[#0F2442] mb-1">
                    Rubrik Tujuan
                  </label>
                  <select
                    value={artCategory}
                    onChange={(e) => {
                      const nextCat = e.target.value as CategorySlug;
                      setArtCategory(nextCat);
                      const nextOpts = CATEGORY_META[nextCat].subcategories.filter(
                        (s) => s !== 'Semua'
                      );
                      setArtSubcategory(nextOpts[0] || 'Kontribusi');
                    }}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 bg-white"
                  >
                    {(Object.keys(CATEGORY_META) as CategorySlug[])
                      .filter((slug) => slug !== 'perangkat-pembelajaran')
                      .map((slug) => (
                        <option key={slug} value={slug}>
                          {CATEGORY_META[slug].label}
                        </option>
                      ))}
                  </select>
                </div>
                <div>
                  <label
                    className={`block text-[11px] font-bold mb-1 ${
                      artCategory === 'perangkat-pembelajaran'
                        ? 'text-[#0E5A7A]'
                        : 'text-[#0F2442]'
                    }`}
                  >
                    {artCategory === 'perangkat-pembelajaran'
                      ? 'Mata Pelajaran *'
                      : 'Sub-Rubrik'}
                  </label>
                  <select
                    value={
                      CATEGORY_META[artCategory].subcategories
                        .filter((s) => s !== 'Semua')
                        .includes(artSubcategory)
                        ? artSubcategory
                        : CATEGORY_META[artCategory].subcategories.find((s) => s !== 'Semua') || ''
                    }
                    onChange={(e) => setArtSubcategory(e.target.value)}
                    className={`w-full px-3 py-2 text-sm rounded-lg border bg-white ${
                      artCategory === 'perangkat-pembelajaran'
                        ? 'border-[#0E5A7A] bg-[#F4FBFD]'
                        : 'border-slate-300'
                    }`}
                  >
                    {CATEGORY_META[artCategory].subcategories
                      .filter((s) => s !== 'Semua')
                      .map((sub) => (
                        <option key={sub} value={sub}>
                          {sub}
                        </option>
                      ))}
                  </select>
                </div>
              </div>
              <div className="p-3 rounded-xl bg-[#F4F8FD] border border-[#DCE6F3] flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                <div className="min-w-0">
                  <label
                    htmlFor="admin-article-date"
                    className="flex items-center gap-1.5 text-xs font-bold text-[#06326E]"
                  >
                    <Calendar className="w-3.5 h-3.5 text-[#0A4086]" />
                    <span>Hari / Tanggal / Bulan / Tahun Penulisan *</span>
                  </label>
                  <p className="text-xs font-semibold text-[#355070] mt-0.5">
                    Tampil di rubrik:{' '}
                    <strong className="text-[#062958]">
                      {formatFullIndonesianDate(artIsoDate)}
                    </strong>
                  </p>
                </div>
                <input
                  id="admin-article-date"
                  type="date"
                  value={artIsoDate}
                  onChange={(e) => setArtIsoDate(e.target.value || getTodayIsoDate())}
                  className="px-3 py-2 text-sm rounded-lg border border-slate-300 bg-white text-[#0F2442] shrink-0"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <input
                  type="text"
                  value={artAuthor}
                  onChange={(e) => setArtAuthor(e.target.value)}
                  placeholder="Nama penulis"
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300"
                />
                <input
                  type="text"
                  value={artRole}
                  onChange={(e) => setArtRole(e.target.value)}
                  placeholder="Jabatan"
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300"
                />
                <input
                  type="text"
                  value={artRegion}
                  onChange={(e) => setArtRegion(e.target.value)}
                  placeholder="Wilayah"
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300"
                />
              </div>
              <select
                value={artImage}
                onChange={(e) => setArtImage(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 bg-white"
              >
                {IMAGE_PRESETS.map((p) => (
                  <option key={p.value} value={p.value}>
                    Foto: {p.label}
                  </option>
                ))}
              </select>
              <input
                type="text"
                value={artExcerpt}
                onChange={(e) => setArtExcerpt(e.target.value)}
                placeholder="Ringkasan singkat (lead)"
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300"
              />
              <input
                type="text"
                value={artQuote}
                onChange={(e) => setArtQuote(e.target.value)}
                placeholder="Kutipan sorotan (opsional)"
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300"
              />
              <div className="space-y-2 pt-1">
                <DocumentImportControl
                  label="Isi Naskah / Artikel *"
                  currentBody={artBody}
                  currentTitle={artTitle}
                  onApplyText={(nextBody, suggestedTitle) => {
                    setArtBody(nextBody);
                    if (suggestedTitle && !artTitle.trim()) {
                      setArtTitle(suggestedTitle);
                    }
                  }}
                />
                <textarea
                  rows={7}
                  value={artBody}
                  onChange={(e) => setArtBody(e.target.value)}
                  placeholder="Isi artikel lengkap (pisahkan paragraf dengan Enter) *"
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 leading-relaxed"
                />
              </div>
              <div className="flex flex-wrap gap-5 text-xs font-semibold text-[#1E3A5F]">
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={artFeatured}
                    onChange={(e) => setArtFeatured(e.target.checked)}
                  />
                  Tampilkan di Artikel Pilihan
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={artLatest}
                    onChange={(e) => setArtLatest(e.target.checked)}
                  />
                  Tampilkan di Berita Terbaru
                </label>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setArtFormOpen(false)}
                  className="px-4 py-2 rounded-lg text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={busy}
                  className="px-5 py-2.5 rounded-lg bg-[#0A4086] hover:bg-[#06326E] text-white text-xs font-bold cursor-pointer"
                >
                  {busy ? 'Menyimpan...' : 'Simpan & Terbitkan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
