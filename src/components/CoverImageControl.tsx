import { useRef, useState } from 'react';
import { HardDrive, Image as ImageIcon, Loader2, Trash2, Upload } from 'lucide-react';
import { compressImageToDataUrl } from '../services/imageUtils';
import { DriveImagePickerModal } from './DriveImagePickerModal';

interface CoverImageControlProps {
  label?: string;
  helperText?: string;
  value: string;
  onChange: (nextDataUrl: string) => void;
}

export function CoverImageControl({
  label = 'Gambar Sampul / Ilustrasi (Opsional)',
  helperText = 'Tidak wajib diisi. Jika dikosongkan, naskah tetap dapat diterbitkan tanpa gambar sampul bawaan.',
  value,
  onChange,
}: CoverImageControlProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [driveOpen, setDriveOpen] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [selectedName, setSelectedName] = useState<string | null>(null);

  const handleLocalPick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg(null);
    setProcessing(true);
    try {
      const dataUrl = await compressImageToDataUrl(file);
      setSelectedName(file.name);
      onChange(dataUrl);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal memproses gambar.');
    } finally {
      setProcessing(false);
      e.target.value = '';
    }
  };

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0F2442]">
          <ImageIcon className="w-3.5 h-3.5 text-[#0A4086]" />
          <span>{label}</span>
        </span>
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/*"
        onChange={handleLocalPick}
        className="hidden"
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        <button
          type="button"
          disabled={processing}
          onClick={() => {
            setErrorMsg(null);
            fileInputRef.current?.click();
          }}
          className="inline-flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-lg bg-[#EBF4FF] hover:bg-[#D5E7FD] border border-[#0A4086]/25 text-[#0A4086] text-xs font-bold transition-colors cursor-pointer disabled:opacity-60"
        >
          {processing ? (
            <Loader2 className="w-4 h-4 animate-spin shrink-0" />
          ) : (
            <Upload className="w-4 h-4 shrink-0" />
          )}
          <span>{processing ? 'Memproses...' : 'Sisipkan Gambar dari Perangkat'}</span>
        </button>

        <button
          type="button"
          disabled={processing}
          onClick={() => {
            setErrorMsg(null);
            setDriveOpen(true);
          }}
          className="inline-flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-lg bg-white hover:bg-[#F3F8FF] border border-slate-300 hover:border-[#0A4086] text-[#062958] text-xs font-bold transition-colors cursor-pointer disabled:opacity-60"
        >
          <HardDrive className="w-4 h-4 text-[#0A4086] shrink-0" />
          <span>Sisipkan Gambar dari Drive</span>
        </button>
      </div>

      {errorMsg && (
        <div className="p-2.5 rounded-lg bg-red-50 border border-red-200 text-xs font-semibold text-red-700">
          {errorMsg}
        </div>
      )}

      {value ? (
        <div className="p-2.5 rounded-xl bg-[#F4F8FD] border border-[#DCE6F3] flex items-center gap-3">
          <img
            src={value}
            alt="Pratinjau gambar sampul"
            referrerPolicy="no-referrer"
            className="w-24 h-16 rounded-lg object-cover bg-slate-200 shrink-0 border border-white shadow-xs"
          />
          <div className="min-w-0 flex-1">
            <p className="text-xs font-bold text-[#062958] truncate">
              {selectedName || 'Gambar sampul terpasang'}
            </p>
            <p className="text-[11px] text-[#4B617D]">
              Siap ditampilkan bersama naskah Anda.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setSelectedName(null);
              onChange('');
            }}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-700 text-xs font-bold cursor-pointer shrink-0"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Hapus</span>
          </button>
        </div>
      ) : (
        <p className="text-[11px] text-[#5B708A]">{helperText}</p>
      )}

      <DriveImagePickerModal
        open={driveOpen}
        onClose={() => setDriveOpen(false)}
        onSelectImage={(dataUrl, fileName) => {
          setSelectedName(fileName);
          setErrorMsg(null);
          onChange(dataUrl);
        }}
      />
    </div>
  );
}
