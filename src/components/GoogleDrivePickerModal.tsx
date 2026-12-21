import { useCallback, useEffect, useState } from 'react';
import {
  FileText,
  FolderOpen,
  HardDrive,
  Loader2,
  RefreshCw,
  Search,
  X,
} from 'lucide-react';
import {
  clearDriveAccessToken,
  getDriveAccessToken,
  requestDriveAccessToken,
} from '../lib/firebase';
import {
  DriveAuthError,
  DriveFileItem,
  formatFileSize,
  getDriveFileTypeLabel,
  ImportedDocument,
  listDriveDocuments,
  readDriveDocumentText,
} from '../services/googleDrive';

interface GoogleDrivePickerModalProps {
  open: boolean;
  onClose: () => void;
  onSelectDocument: (doc: ImportedDocument) => void;
}

function formatModifiedDate(iso?: string): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

function GoogleIcon() {
  return (
    <svg
      version="1.1"
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 48 48"
      className="w-4 h-4 shrink-0"
      aria-hidden="true"
    >
      <path
        fill="#EA4335"
        d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
      />
      <path
        fill="#4285F4"
        d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
      />
      <path
        fill="#FBBC05"
        d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
      />
      <path
        fill="#34A853"
        d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
      />
      <path fill="none" d="M0 0h48v48H0z" />
    </svg>
  );
}

export function GoogleDrivePickerModal({
  open,
  onClose,
  onSelectDocument,
}: GoogleDrivePickerModalProps) {
  const [needsAuth, setNeedsAuth] = useState(true);
  const [connecting, setConnecting] = useState(false);
  const [loadingList, setLoadingList] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [readingFileId, setReadingFileId] = useState<string | null>(null);
  const [searchInput, setSearchInput] = useState('');
  const [activeQuery, setActiveQuery] = useState('');
  const [files, setFiles] = useState<DriveFileItem[]>([]);
  const [nextPageToken, setNextPageToken] = useState<string | undefined>(undefined);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const fetchFiles = useCallback(
    async (query: string, tokenOverride?: string, appendPageToken?: string) => {
      const token = tokenOverride ?? getDriveAccessToken();
      if (!token) {
        setNeedsAuth(true);
        setFiles([]);
        setNextPageToken(undefined);
        return;
      }

      if (appendPageToken) {
        setLoadingMore(true);
      } else {
        setLoadingList(true);
      }
      setErrorMsg(null);

      try {
        const res = await listDriveDocuments(token, query, appendPageToken);
        setNeedsAuth(false);
        setFiles((prev) => (appendPageToken ? [...prev, ...res.files] : res.files));
        setNextPageToken(res.nextPageToken);
      } catch (err) {
        if (err instanceof DriveAuthError) {
          clearDriveAccessToken();
          setNeedsAuth(true);
          setFiles([]);
          setNextPageToken(undefined);
          setErrorMsg(err.message);
        } else {
          setErrorMsg(
            err instanceof Error ? err.message : 'Gagal memuat daftar dokumen dari Google Drive.'
          );
        }
      } finally {
        setLoadingList(false);
        setLoadingMore(false);
      }
    },
    []
  );

  useEffect(() => {
    if (!open) return;
    setErrorMsg(null);
    setReadingFileId(null);
    const existingToken = getDriveAccessToken();
    if (existingToken) {
      setNeedsAuth(false);
      fetchFiles(activeQuery, existingToken);
    } else {
      setNeedsAuth(true);
      setFiles([]);
      setNextPageToken(undefined);
    }
  }, [open]);

  if (!open) return null;

  const handleConnectDrive = async (forceConsent = false) => {
    setConnecting(true);
    setErrorMsg(null);
    try {
      const token = await requestDriveAccessToken(forceConsent);
      setNeedsAuth(false);
      await fetchFiles(activeQuery, token);
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (msg.includes('user-mismatch')) {
        setErrorMsg(
          'Pilih akun Google yang sama dengan akun yang sedang Anda gunakan untuk masuk.'
        );
      } else if (msg.includes('popup-closed')) {
        setErrorMsg('Jendela persetujuan Google ditutup sebelum selesai.');
      } else if (msg.includes('popup-blocked')) {
        setErrorMsg('Popup diblokir oleh browser. Izinkan popup lalu coba kembali.');
      } else {
        setErrorMsg('Gagal menghubungkan Google Drive. Silakan coba lagi.');
      }
    } finally {
      setConnecting(false);
    }
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setActiveQuery(searchInput);
    fetchFiles(searchInput);
  };

  const handlePickFile = async (file: DriveFileItem) => {
    const token = getDriveAccessToken();
    if (!token) {
      setNeedsAuth(true);
      return;
    }
    setReadingFileId(file.id);
    setErrorMsg(null);
    try {
      const imported = await readDriveDocumentText(token, file);
      onSelectDocument(imported);
      onClose();
    } catch (err) {
      if (err instanceof DriveAuthError) {
        clearDriveAccessToken();
        setNeedsAuth(true);
        setFiles([]);
        setErrorMsg(err.message);
      } else {
        setErrorMsg(
          err instanceof Error ? err.message : `Gagal membaca isi dokumen "${file.name}".`
        );
      }
    } finally {
      setReadingFileId(null);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[70] bg-[#041D3F]/75 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label="Pilih dokumen dari Google Drive"
      onClick={(e) => {
        if (e.target === e.currentTarget && !readingFileId) onClose();
      }}
    >
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[88vh] flex flex-col overflow-hidden border border-[#DCE6F3]">
        {/* Header */}
        <div className="bg-[#06326E] text-white px-5 py-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-white/15 flex items-center justify-center shrink-0">
              <HardDrive className="w-4 h-4 text-[#F8C924]" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm sm:text-base font-extrabold truncate">
                Pilih Dokumen dari Google Drive
              </h3>
              <p className="text-[11px] text-white/80 truncate">
                Google Docs, Microsoft Word (.docx), atau file teks (.txt / .md)
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={Boolean(readingFileId)}
            onClick={onClose}
            aria-label="Tutup jendela Google Drive"
            className="p-1.5 rounded-lg bg-white/10 hover:bg-white/25 cursor-pointer disabled:opacity-50"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        {needsAuth ? (
          <div className="p-6 sm:p-8 flex flex-col items-center text-center space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-[#EBF4FF] text-[#0A4086] flex items-center justify-center">
              <HardDrive className="w-7 h-7" />
            </div>
            <div className="space-y-1.5 max-w-md">
              <h4 className="text-base font-extrabold text-[#062958]">
                Hubungkan Google Drive Anda
              </h4>
              <p className="text-xs sm:text-sm text-[#4B617D] leading-relaxed">
                Izinkan akses baca ke Google Drive agar aplikasi dapat menampilkan daftar dokumen
                dan menyalin isi naskah Anda secara otomatis tanpa perlu mengetik ulang.
              </p>
            </div>

            {errorMsg && (
              <div className="w-full max-w-md p-3 rounded-lg bg-red-50 border border-red-200 text-xs font-semibold text-red-700">
                {errorMsg}
              </div>
            )}

            <button
              type="button"
              disabled={connecting}
              onClick={() => handleConnectDrive(true)}
              className="inline-flex items-center justify-center gap-2.5 px-5 py-2.5 rounded-full bg-white hover:bg-slate-50 border border-[#747775] text-[#1F1F1F] text-sm font-medium shadow-xs transition-colors cursor-pointer disabled:opacity-60"
            >
              {connecting ? <Loader2 className="w-4 h-4 animate-spin text-[#0A4086]" /> : <GoogleIcon />}
              <span>{connecting ? 'Menghubungkan...' : 'Sign in with Google'}</span>
            </button>

            <p className="text-[11px] text-[#5B708A]">
              Aplikasi hanya membaca dokumen yang Anda pilih dan tidak mengubah file di Drive Anda.
            </p>
          </div>
        ) : (
          <div className="flex flex-col flex-1 min-h-0">
            {/* Search & Refresh bar */}
            <div className="p-4 border-b border-slate-100 bg-[#F9FBFE] flex items-center gap-2">
              <form onSubmit={handleSearchSubmit} className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder="Cari nama dokumen di Google Drive..."
                  className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-[#0A4086]"
                />
              </form>
              <button
                type="button"
                disabled={loadingList}
                onClick={() => {
                  setActiveQuery(searchInput);
                  fetchFiles(searchInput);
                }}
                className="px-3 py-2 rounded-lg bg-[#0A4086] hover:bg-[#06326E] text-white text-xs font-bold cursor-pointer disabled:opacity-60 shrink-0"
              >
                Cari
              </button>
              <button
                type="button"
                disabled={loadingList}
                onClick={() => fetchFiles(activeQuery)}
                title="Muat ulang daftar file"
                aria-label="Muat ulang daftar file"
                className="p-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-[#0F2442] cursor-pointer disabled:opacity-60 shrink-0"
              >
                <RefreshCw className={`w-4 h-4 ${loadingList ? 'animate-spin' : ''}`} />
              </button>
            </div>

            {errorMsg && (
              <div className="mx-4 mt-3 p-3 rounded-lg bg-red-50 border border-red-200 text-xs font-semibold text-red-700 flex items-center justify-between gap-2">
                <span>{errorMsg}</span>
                <button
                  type="button"
                  onClick={() => handleConnectDrive(true)}
                  className="underline font-bold shrink-0 cursor-pointer"
                >
                  Hubungkan Ulang
                </button>
              </div>
            )}

            {/* File list */}
            <div className="flex-1 overflow-y-auto p-4 space-y-2">
              {loadingList ? (
                <div className="space-y-2.5" aria-label="Memuat daftar dokumen">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <div
                      key={n}
                      className="h-16 rounded-xl bg-slate-100 animate-pulse border border-slate-200/70"
                    />
                  ))}
                </div>
              ) : files.length === 0 ? (
                <div className="py-12 px-4 text-center space-y-2">
                  <FolderOpen className="w-10 h-10 text-slate-300 mx-auto" />
                  <p className="text-sm font-bold text-[#0F2442]">
                    {activeQuery.trim()
                      ? `Tidak ada dokumen yang cocok dengan "${activeQuery.trim()}"`
                      : 'Belum ada dokumen yang ditemukan di Google Drive Anda'}
                  </p>
                  <p className="text-xs text-[#5B708A]">
                    Pastikan file Anda berformat Google Docs, Word (.docx), atau teks (.txt / .md).
                  </p>
                </div>
              ) : (
                <>
                  {files.map((file) => {
                    const isReading = readingFileId === file.id;
                    const typeLabel = getDriveFileTypeLabel(file.mimeType, file.name);
                    const modDate = formatModifiedDate(file.modifiedTime);
                    return (
                      <button
                        key={file.id}
                        type="button"
                        disabled={Boolean(readingFileId)}
                        onClick={() => handlePickFile(file)}
                        className="w-full text-left p-3 rounded-xl border border-[#DCE6F3] hover:border-[#0A4086] hover:bg-[#F3F8FF] transition-colors flex items-center gap-3 cursor-pointer disabled:opacity-60"
                      >
                        <div className="w-10 h-10 rounded-lg bg-[#EBF4FF] text-[#0A4086] flex items-center justify-center shrink-0">
                          {isReading ? (
                            <Loader2 className="w-5 h-5 animate-spin" />
                          ) : (
                            <FileText className="w-5 h-5" />
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-bold text-[#062958] truncate">{file.name}</p>
                          <p className="text-[11px] text-[#4B617D] mt-0.5 truncate">
                            <span className="font-semibold text-[#0A4086]">{typeLabel}</span>
                            {modDate ? ` · Diubah ${modDate}` : ''}
                            {` · ${formatFileSize(file.size)}`}
                          </p>
                        </div>
                        <span className="text-xs font-bold text-[#0A4086] shrink-0">
                          {isReading ? 'Membaca...' : 'Pilih'}
                        </span>
                      </button>
                    );
                  })}

                  {nextPageToken && (
                    <div className="pt-2 text-center">
                      <button
                        type="button"
                        disabled={loadingMore}
                        onClick={() => fetchFiles(activeQuery, undefined, nextPageToken)}
                        className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-300 hover:bg-slate-50 text-xs font-bold text-[#0F2442] cursor-pointer disabled:opacity-60"
                      >
                        {loadingMore && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                        <span>Muat Lebih Banyak</span>
                      </button>
                    </div>
                  )}
                </>
              )}
            </div>

            {/* Footer */}
            <div className="px-4 py-3 border-t border-slate-100 bg-[#F9FBFE] flex items-center justify-between gap-2">
              <span className="text-[11px] text-[#5B708A]">
                {files.length > 0 ? `${files.length} dokumen ditampilkan` : 'Terhubung ke Google Drive'}
              </span>
              <button
                type="button"
                disabled={Boolean(readingFileId)}
                onClick={onClose}
                className="px-3.5 py-1.5 rounded-lg text-xs font-bold text-slate-600 hover:bg-slate-200 cursor-pointer"
              >
                Tutup
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
