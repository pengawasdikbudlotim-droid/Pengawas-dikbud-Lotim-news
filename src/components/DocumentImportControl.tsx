import { useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  HardDrive,
  Loader2,
  Paperclip,
  X,
} from 'lucide-react';
import { extractLocalFileText, ImportedDocument } from '../services/googleDrive';
import { GoogleDrivePickerModal } from './GoogleDrivePickerModal';

interface DocumentImportControlProps {
  label?: string;
  currentBody: string;
  currentTitle: string;
  onApplyText: (nextBody: string, suggestedTitle?: string) => void;
}

export function DocumentImportControl({
  label = 'Isi Naskah *',
  currentBody,
  currentTitle,
  onApplyText,
}: DocumentImportControlProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [driveModalOpen, setDriveModalOpen] = useState(false);
  const [readingLocal, setReadingLocal] = useState(false);
  const [pendingDoc, setPendingDoc] = useState<ImportedDocument | null>(null);
  const [status, setStatus] = useState<{ type: 'success' | 'error'; message: string } | null>(
    null
  );

  const countWords = (text: string) => text.trim().split(/\s+/).filter(Boolean).length;

  const commitDocument = (doc: ImportedDocument, mode: 'replace' | 'append') => {
    const nextBody =
      mode === 'append' && currentBody.trim()
        ? `${currentBody.trim()}\n\n${doc.text}`
        : doc.text;
    const autoTitle = !currentTitle.trim() && doc.suggestedTitle ? doc.suggestedTitle : undefined;
    onApplyText(nextBody, autoTitle);
    setPendingDoc(null);
    const words = countWords(doc.text);
    const origin = doc.source === 'drive' ? 'Google Drive' : 'perangkat';
    setStatus({
      type: 'success',
      message: `Berhasil memuat "${doc.fileName}" dari ${origin} (${words.toLocaleString('id-ID')} kata)${
        autoTitle ? ' · Judul diisi otomatis' : ''
      }.`,
    });
  };

  const handleIncomingDocument = (doc: ImportedDocument) => {
    if (currentBody.trim().length > 0) {
      setPendingDoc(doc);
      setStatus(null);
    } else {
      commitDocument(doc, 'replace');
    }
  };

  const handleLocalFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setReadingLocal(true);
    setStatus(null);
    setPendingDoc(null);
    try {
      const doc = await extractLocalFileText(file);
      handleIncomingDocument(doc);
    } catch (err) {
      setStatus({
        type: 'error',
        message: err instanceof Error ? err.message : 'Gagal membaca file dari perangkat.',
      });
    } finally {
      setReadingLocal(false);
    }
  };

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label className="text-xs font-bold text-[#0F2442]">{label}</label>

        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept=".docx,.txt,.md,.markdown,.html,.htm"
            onChange={handleLocalFileChange}
            className="hidden"
          />

          <button
            type="button"
            disabled={readingLocal}
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#0A4086]/30 bg-white hover:bg-[#F0F6FD] text-[#0A4086] text-xs font-bold transition-colors cursor-pointer disabled:opacity-60"
          >
            {readingLocal ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Paperclip className="w-3.5 h-3.5" />
            )}
            <span>Tambahkan File</span>
          </button>

          <button
            type="button"
            onClick={() => setDriveModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#EBF4FF] hover:bg-[#D5E7FD] text-[#06326E] text-xs font-bold transition-colors cursor-pointer"
          >
            <HardDrive className="w-3.5 h-3.5 text-[#0A4086]" />
            <span>Ambil dari Drive</span>
          </button>
        </div>
      </div>

      <p className="text-[11px] text-[#5B708A]">
        Tidak perlu menulis ulang — unggah file Word (.docx), teks (.txt / .md), atau ambil langsung
        dari Google Drive (Google Docs / .docx).
      </p>

      {/* Non-destructive confirmation when body already has text */}
      {pendingDoc && (
        <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <p className="text-xs font-semibold text-amber-900">
            Isi naskah sudah berisi tulisan. Masukkan{' '}
            <strong className="font-extrabold">“{pendingDoc.fileName}”</strong> dengan cara:
          </p>
          <div className="flex flex-wrap items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => commitDocument(pendingDoc, 'replace')}
              className="px-2.5 py-1 rounded-md bg-[#0A4086] hover:bg-[#06326E] text-white text-[11px] font-bold cursor-pointer"
            >
              Ganti Isi
            </button>
            <button
              type="button"
              onClick={() => commitDocument(pendingDoc, 'append')}
              className="px-2.5 py-1 rounded-md bg-white border border-amber-400 hover:bg-amber-100 text-amber-900 text-[11px] font-bold cursor-pointer"
            >
              Tambahkan di Bawah
            </button>
            <button
              type="button"
              onClick={() => setPendingDoc(null)}
              className="px-2 py-1 rounded-md text-[11px] font-bold text-slate-600 hover:bg-slate-200 cursor-pointer"
            >
              Batal
            </button>
          </div>
        </div>
      )}

      {/* Inline import status */}
      {status && (
        <div
          className={`px-3 py-2 rounded-lg border text-xs font-semibold flex items-start justify-between gap-2 ${
            status.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-red-50 border-red-200 text-red-700'
          }`}
        >
          <div className="flex items-start gap-2 min-w-0">
            {status.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-600" />
            )}
            <span className="leading-snug">{status.message}</span>
          </div>
          <button
            type="button"
            onClick={() => setStatus(null)}
            aria-label="Tutup pemberitahuan"
            className="text-current opacity-70 hover:opacity-100 cursor-pointer shrink-0"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      <GoogleDrivePickerModal
        open={driveModalOpen}
        onClose={() => setDriveModalOpen(false)}
        onSelectDocument={handleIncomingDocument}
      />
    </div>
  );
}
