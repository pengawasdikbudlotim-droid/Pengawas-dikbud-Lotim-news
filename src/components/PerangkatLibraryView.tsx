import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Download,
  ExternalLink,
  FileArchive,
  FileSpreadsheet,
  FileText,
  FolderOpen,
  Layers,
  Loader2,
  RotateCcw,
  Search,
  ShieldCheck,
} from 'lucide-react';
import {
  ALL_TEACHING_RESOURCE_GRADES,
  PERANGKAT_SUBJECTS,
  TEACHING_RESOURCE_GRADES_BY_LEVEL,
  TEACHING_RESOURCE_LEVELS,
  TEACHING_RESOURCE_TYPES,
} from '../data/bulletinData';
import { downloadFirestoreResourceFile } from '../services/bulletinFirestore';
import { TeachingResource, TeachingResourceFormat } from '../types/bulletin';

interface PerangkatLibraryViewProps {
  initialSubject: string;
  resources: TeachingResource[];
  isAdmin: boolean;
  onBackHome: () => void;
  onOpenAdmin: () => void;
}

function getFormatStyle(fmt: TeachingResourceFormat): {
  bg: string;
  text: string;
  border: string;
  icon: typeof FileText;
} {
  switch (fmt) {
    case 'PDF':
      return { bg: 'bg-red-50', text: 'text-red-700', border: 'border-red-200', icon: FileText };
    case 'DOCX':
    case 'Google Docs':
      return { bg: 'bg-blue-50', text: 'text-blue-700', border: 'border-blue-200', icon: FileText };
    case 'PPTX':
    case 'Google Slides':
      return { bg: 'bg-amber-50', text: 'text-amber-700', border: 'border-amber-200', icon: FileText };
    case 'XLSX':
    case 'Google Sheets':
      return {
        bg: 'bg-emerald-50',
        text: 'text-emerald-700',
        border: 'border-emerald-200',
        icon: FileSpreadsheet,
      };
    case 'ZIP':
      return {
        bg: 'bg-purple-50',
        text: 'text-purple-700',
        border: 'border-purple-200',
        icon: FileArchive,
      };
    default:
      return { bg: 'bg-slate-50', text: 'text-slate-700', border: 'border-slate-200', icon: FileText };
  }
}

export function PerangkatLibraryView({
  initialSubject,
  resources,
  isAdmin,
  onBackHome,
  onOpenAdmin,
}: PerangkatLibraryViewProps) {
  const [selectedSubject, setSelectedSubject] = useState(initialSubject || 'Semua');
  const [selectedType, setSelectedType] = useState('Semua');
  const [selectedLevel, setSelectedLevel] = useState('Semua');
  const [selectedGrade, setSelectedGrade] = useState('Semua');
  const [searchText, setSearchText] = useState('');
  const [sortBy, setSortBy] = useState<'terbaru' | 'judul'>('terbaru');
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [downloadError, setDownloadError] = useState<string | null>(null);

  const gradeFilterOptions =
    selectedLevel === 'Semua'
      ? ALL_TEACHING_RESOURCE_GRADES
      : TEACHING_RESOURCE_GRADES_BY_LEVEL[selectedLevel] || ALL_TEACHING_RESOURCE_GRADES;

  const countBySubject = useMemo(() => {
    const map = new Map<string, number>();
    for (const item of resources) {
      map.set(item.subject, (map.get(item.subject) || 0) + 1);
    }
    return map;
  }, [resources]);

  const filtered = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    return resources
      .filter((r) => {
        if (selectedSubject !== 'Semua' && r.subject !== selectedSubject) return false;
        if (selectedType !== 'Semua' && r.resourceType !== selectedType) return false;
        if (selectedLevel !== 'Semua' && r.level !== selectedLevel) return false;
        if (selectedGrade !== 'Semua' && r.grade !== selectedGrade) return false;
        if (q) {
          const hay = `${r.title} ${r.subject} ${r.resourceType} ${r.level} ${r.grade} ${r.fileFormat}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) =>
        sortBy === 'judul' ? a.title.localeCompare(b.title, 'id') : b.isoDate.localeCompare(a.isoDate)
      );
  }, [resources, selectedSubject, selectedType, selectedLevel, selectedGrade, searchText, sortBy]);

  const hasActiveFilters =
    selectedSubject !== 'Semua' ||
    selectedType !== 'Semua' ||
    selectedLevel !== 'Semua' ||
    selectedGrade !== 'Semua' ||
    searchText.trim().length > 0;

  const resetFilters = () => {
    setSelectedSubject('Semua');
    setSelectedType('Semua');
    setSelectedLevel('Semua');
    setSelectedGrade('Semua');
    setSearchText('');
  };

  const handleDownloadStoredFile = async (item: TeachingResource) => {
    setDownloadError(null);
    setDownloadingId(item.id);
    try {
      await downloadFirestoreResourceFile(item);
    } catch {
      setDownloadError(`Gagal mengunduh "${item.title}". Silakan coba kembali.`);
    } finally {
      setDownloadingId(null);
    }
  };

  return (
    <div className="space-y-5">
      {/* Header Banner */}
      <div className="bg-white rounded-xl border border-[#DCE6F3] shadow-xs p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <button
            type="button"
            onClick={onBackHome}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0E5A7A] hover:text-[#09425B] mb-2 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Kembali ke Beranda</span>
          </button>
          <h1 className="text-2xl sm:text-[28px] font-extrabold text-[#062958] tracking-tight">
            Gudang Unduhan Perangkat Pembelajaran
          </h1>
          <p className="text-sm text-[#4B617D] mt-1">
            Pilih, saring, dan unduh file Modul Ajar, ATP, CP, LKPD, Prota/Promes, serta perangkat
            ajar sesuai mata pelajaran, jenjang, dan kelas/fase.
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenAdmin}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#0E5A7A] hover:bg-[#09425B] text-white text-xs sm:text-sm font-bold shrink-0 cursor-pointer whitespace-nowrap"
        >
          <ShieldCheck className="w-4 h-4 text-[#F8C924]" />
          <span>{isAdmin ? 'Kelola File Perangkat' : 'Unggah (Admin)'}</span>
        </button>
      </div>

      {/* 14 Mata Pelajaran Directory Grid */}
      <section
        aria-label="Pilih Mata Pelajaran"
        className="bg-white rounded-xl border border-[#DCE6F3] shadow-xs p-4 sm:p-5 space-y-3.5"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Layers className="w-4 h-4 text-[#0E5A7A]" />
            <h2 className="text-sm sm:text-base font-extrabold text-[#062958]">
              Pilih Mata Pelajaran ({PERANGKAT_SUBJECTS.length} Sub-Rubrik)
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setSelectedSubject('Semua')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
              selectedSubject === 'Semua'
                ? 'bg-[#0E5A7A] text-white'
                : 'bg-[#E9F6FA] text-[#0E5A7A] hover:bg-[#D4EEF6]'
            }`}
          >
            Semua Mata Pelajaran ({resources.length} file)
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
          {PERANGKAT_SUBJECTS.map((subj) => {
            const count = countBySubject.get(subj) || 0;
            const active = selectedSubject === subj;
            return (
              <button
                key={subj}
                type="button"
                onClick={() => setSelectedSubject(subj)}
                className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between min-h-[78px] ${
                  active
                    ? 'bg-[#0E5A7A] border-[#0E5A7A] text-white shadow-sm'
                    : 'bg-[#F8FBFD] border-[#DCE6F3] text-[#062958] hover:border-[#0E5A7A] hover:bg-[#E9F6FA]'
                }`}
              >
                <span className="text-xs font-extrabold leading-snug line-clamp-2">{subj}</span>
                <span
                  className={`text-[11px] font-semibold mt-1.5 tabular-nums ${
                    active ? 'text-[#F8C924]' : 'text-[#4B617D]'
                  }`}
                >
                  {count} file
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Search & Multi-Filter Toolbar */}
      <section
        aria-label="Saring file perangkat pembelajaran"
        className="bg-white rounded-xl border border-[#DCE6F3] shadow-xs p-4 space-y-3"
      >
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-[minmax(0,1.4fr)_repeat(3,minmax(0,1fr))_auto] gap-2.5">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              placeholder="Cari nama file perangkat..."
              className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-[#0E5A7A]"
            />
          </div>

          <select
            value={selectedType}
            onChange={(e) => setSelectedType(e.target.value)}
            aria-label="Filter jenis perangkat"
            className="w-full px-3 py-2 text-xs sm:text-sm rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-[#0E5A7A]"
          >
            <option value="Semua">Semua Jenis Perangkat</option>
            {TEACHING_RESOURCE_TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>

          <select
            value={selectedLevel}
            onChange={(e) => {
              setSelectedLevel(e.target.value);
              setSelectedGrade('Semua');
            }}
            aria-label="Filter jenjang"
            className="w-full px-3 py-2 text-xs sm:text-sm rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-[#0E5A7A]"
          >
            <option value="Semua">Semua Jenjang</option>
            {TEACHING_RESOURCE_LEVELS.map((lv) => (
              <option key={lv} value={lv}>
                {lv}
              </option>
            ))}
          </select>

          <select
            value={selectedGrade}
            onChange={(e) => setSelectedGrade(e.target.value)}
            aria-label="Filter kelas atau fase"
            className="w-full px-3 py-2 text-xs sm:text-sm rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-[#0E5A7A]"
          >
            <option value="Semua">Semua Kelas / Fase</option>
            {gradeFilterOptions.map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </select>

          <div className="inline-flex items-center gap-1 p-1 bg-slate-50 border border-slate-200 rounded-lg justify-self-start">
            <button
              type="button"
              onClick={() => setSortBy('terbaru')}
              className={`px-3 py-1.5 rounded-md text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                sortBy === 'terbaru' ? 'bg-[#0E5A7A] text-white' : 'text-[#4B617D] hover:bg-slate-200'
              }`}
            >
              Terbaru
            </button>
            <button
              type="button"
              onClick={() => setSortBy('judul')}
              className={`px-3 py-1.5 rounded-md text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                sortBy === 'judul' ? 'bg-[#0E5A7A] text-white' : 'text-[#4B617D] hover:bg-slate-200'
              }`}
            >
              A–Z
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#4B617D]">
          <span className="font-semibold tabular-nums">
            Menampilkan <strong className="text-[#062958]">{filtered.length}</strong> file
            {selectedSubject !== 'Semua' ? ` untuk ${selectedSubject}` : ''}
          </span>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1 font-bold text-[#0E5A7A] hover:underline cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Filter</span>
            </button>
          )}
        </div>
      </section>

      {downloadError && (
        <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs font-semibold text-red-700">
          {downloadError}
        </div>
      )}

      {/* Downloadable Files List */}
      {filtered.length > 0 ? (
        <div className="grid grid-cols-1 gap-3">
          {filtered.map((item) => {
            const style = getFormatStyle(item.fileFormat);
            const FormatIcon = style.icon;
            const isDownloading = downloadingId === item.id;
            return (
              <article
                key={item.id}
                className="bg-white rounded-xl border border-[#DCE6F3] shadow-xs hover:border-[#0E5A7A]/60 transition-colors p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div className="flex items-start gap-3.5 min-w-0 flex-1">
                  <div
                    className={`w-12 h-14 rounded-xl border ${style.bg} ${style.border} ${style.text} flex flex-col items-center justify-center shrink-0 gap-0.5`}
                  >
                    <FormatIcon className="w-5 h-5" />
                    <span className="text-[9px] font-extrabold tracking-tight uppercase text-center px-0.5 leading-none">
                      {item.fileFormat.replace('Google ', 'G-')}
                    </span>
                  </div>

                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] font-bold">
                      <span className="text-[#0E5A7A]">{item.subject}</span>
                      <span className="text-slate-300">•</span>
                      <span className="text-[#06326E]">{item.resourceType}</span>
                      <span className="text-slate-300">•</span>
                      <span className="text-[#4B617D]">
                        {item.level} — {item.grade}
                      </span>
                    </div>

                    <h3 className="text-base sm:text-[17px] font-extrabold text-[#062958] leading-snug">
                      {item.title}
                    </h3>

                    <p className="text-xs font-semibold text-[#0E5A7A] tabular-nums">
                      {item.fileFormat} · {item.fileSize}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0 lg:justify-end">
                  {item.previewUrl && item.previewUrl !== item.downloadUrl && (
                    <a
                      href={item.previewUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-lg border border-[#CFE0F5] bg-[#F4F9FC] hover:bg-[#E5F2F8] text-[#0E5A7A] text-xs font-bold transition-colors whitespace-nowrap"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>Lihat</span>
                    </a>
                  )}
                  {item.storageType === 'firestore' ? (
                    <button
                      type="button"
                      disabled={isDownloading}
                      onClick={() => handleDownloadStoredFile(item)}
                      className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#0E5A7A] hover:bg-[#09425B] text-white text-xs sm:text-sm font-extrabold shadow-xs transition-colors whitespace-nowrap cursor-pointer disabled:opacity-60"
                    >
                      {isDownloading ? (
                        <Loader2 className="w-4 h-4 animate-spin text-[#F8C924]" />
                      ) : (
                        <Download className="w-4 h-4 text-[#F8C924]" />
                      )}
                      <span>{isDownloading ? 'Mengunduh...' : 'Unduh File'}</span>
                    </button>
                  ) : (
                    <a
                      href={item.downloadUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#0E5A7A] hover:bg-[#09425B] text-white text-xs sm:text-sm font-extrabold shadow-xs transition-colors whitespace-nowrap"
                    >
                      <Download className="w-4 h-4 text-[#F8C924]" />
                      <span>Unduh File</span>
                    </a>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-[#DCE6F3] p-10 text-center space-y-2.5">
          <FolderOpen className="w-10 h-10 text-[#0E5A7A]/40 mx-auto" />
          <p className="text-base font-bold text-[#062958]">
            {hasActiveFilters
              ? 'Tidak ada file perangkat yang sesuai dengan filter pilihan Anda.'
              : 'Belum ada file perangkat pembelajaran yang diunggah.'}
          </p>
          <p className="text-sm text-[#4B617D] max-w-xl mx-auto">
            {hasActiveFilters
              ? 'Coba ubah mata pelajaran, jenjang, kelas/fase, atau kata kunci pencarian.'
              : 'Pengelola dapat mengunggah file dari komputer (maks. 10 MB) atau tautan Google Drive melalui Panel Admin pada tab File Perangkat.'}
          </p>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="mt-2 inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#E9F6FA] hover:bg-[#D4EEF6] text-[#0E5A7A] text-xs font-bold cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Tampilkan Semua File</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
}
