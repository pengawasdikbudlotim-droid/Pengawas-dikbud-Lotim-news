import { useRef, useState } from 'react';
import {
  Download,
  ExternalLink,
  FolderOpen,
  HardDrive,
  Loader2,
  Pencil,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  PERANGKAT_SUBJECTS,
  TEACHING_RESOURCE_FORMATS,
  TEACHING_RESOURCE_GRADES_BY_LEVEL,
  TEACHING_RESOURCE_LEVELS,
  TEACHING_RESOURCE_TYPES,
} from '../data/bulletinData';
import {
  deleteTeachingResourceFromCloud,
  downloadFirestoreResourceFile,
  saveTeachingResourceToCloud,
  uploadTeachingResourceFileToCloud,
} from '../services/bulletinFirestore';
import {
  cleanDocumentTitle,
  formatFileSize,
  mapDriveMimeToResourceFormat,
  resolveDriveShareLinks,
} from '../services/googleDrive';
import {
  TeachingResource,
  TeachingResourceFormat,
  TeachingResourceLevel,
  TeachingResourceType,
} from '../types/bulletin';
import { getTodayIsoDate } from '../utils/dateFormat';
import { DriveResourcePickerModal, PickedDriveResource } from './DriveResourcePickerModal';

const MAX_UPLOAD_BYTES = 10 * 1024 * 1024; // 10 MB

interface AdminPerangkatTabProps {
  resources: TeachingResource[];
  defaultContributor?: string;
  onRefreshData: () => Promise<void>;
  onShowToast: (msg: string) => void;
}

export function AdminPerangkatTab({
  resources,
  onRefreshData,
  onShowToast,
}: AdminPerangkatTabProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [busy, setBusy] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<string | null>(null);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [drivePickerOpen, setDrivePickerOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<TeachingResource | null>(null);
  const [confirmClearAll, setConfirmClearAll] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [filterSubject, setFilterSubject] = useState('Semua');

  const [localFile, setLocalFile] = useState<File | null>(null);
  const [title, setTitle] = useState('');
  const [subject, setSubject] = useState<string>(PERANGKAT_SUBJECTS[0] || 'Bahasa Indonesia');
  const [resourceType, setResourceType] = useState<TeachingResourceType>('Modul Ajar');
  const [level, setLevel] = useState<TeachingResourceLevel>('SD / MI');
  const [grade, setGrade] = useState<string>(
    TEACHING_RESOURCE_GRADES_BY_LEVEL['SD / MI'][0] || 'Kelas 1 / Fase A'
  );
  const [fileFormat, setFileFormat] = useState<TeachingResourceFormat>('PDF');
  const [fileSize, setFileSize] = useState('');
  const [downloadUrl, setDownloadUrl] = useState('');
  const [previewUrl, setPreviewUrl] = useState('');
  const [driveFileId, setDriveFileId] = useState('');

  const gradeOptions =
    TEACHING_RESOURCE_GRADES_BY_LEVEL[level] || TEACHING_RESOURCE_GRADES_BY_LEVEL['SD / MI'];

  const resetForm = () => {
    setEditingItem(null);
    setLocalFile(null);
    setUploadProgress(null);
    setTitle('');
    setFileSize('');
    setDownloadUrl('');
    setPreviewUrl('');
    setDriveFileId('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleLevelChange = (nextLevel: TeachingResourceLevel) => {
    setLevel(nextLevel);
    const nextGrades = TEACHING_RESOURCE_GRADES_BY_LEVEL[nextLevel] || ['Semua Kelas'];
    if (!nextGrades.includes(grade)) {
      setGrade(nextGrades[0]);
    }
  };

  const handleLocalFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > MAX_UPLOAD_BYTES) {
      onShowToast('Ukuran file melebihi batas maksimal 10 MB.');
      e.target.value = '';
      return;
    }
    if (file.size <= 0) {
      onShowToast('File yang dipilih kosong.');
      e.target.value = '';
      return;
    }
    setLocalFile(file);
    setDownloadUrl('');
    setPreviewUrl('');
    setDriveFileId('');
    if (!title.trim()) {
      setTitle(cleanDocumentTitle(file.name));
    }
    setFileFormat(mapDriveMimeToResourceFormat(file.type, file.name));
    setFileSize(formatFileSize(file.size));
    onShowToast(`File "${file.name}" (${formatFileSize(file.size)}) siap diunggah.`);
  };

  const handleEdit = (item: TeachingResource) => {
    setEditingItem(item);
    setLocalFile(null);
    setTitle(item.title);
    setSubject(item.subject);
    setResourceType(item.resourceType);
    setLevel(item.level);
    setGrade(item.grade);
    setFileFormat(item.fileFormat);
    setFileSize(item.fileSize);
    setDownloadUrl(item.downloadUrl || '');
    setPreviewUrl(item.previewUrl || '');
    setDriveFileId(item.driveFileId || '');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handlePickedFromDrive = (picked: PickedDriveResource) => {
    setLocalFile(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
    setTitle(picked.title);
    setFileFormat(picked.fileFormat);
    setFileSize(picked.fileSize);
    setDownloadUrl(picked.downloadUrl);
    setPreviewUrl(picked.previewUrl || '');
    setDriveFileId(picked.driveFileId);
    onShowToast(`File "${picked.title}" berhasil ditautkan dari Google Drive.`);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      onShowToast('Judul file perangkat wajib diisi.');
      return;
    }

    // 1. Direct upload from computer (max 10 MB)
    if (localFile && !editingItem) {
      setBusy(true);
      setUploadProgress('Menyiapkan unggahan...');
      try {
        await uploadTeachingResourceFileToCloud(
          localFile,
          {
            title: title.trim(),
            subject,
            resourceType,
            level,
            grade,
            fileFormat,
            fileSize: fileSize.trim() || formatFileSize(localFile.size),
            isoDate: getTodayIsoDate(),
          },
          (done, total) => {
            setUploadProgress(`Mengunggah ${done}/${total} bagian...`);
          }
        );
        await onRefreshData();
        onShowToast('File perangkat berhasil diunggah ke gudang unduhan!');
        resetForm();
      } catch (err) {
        onShowToast(err instanceof Error ? err.message : 'Gagal mengunggah file perangkat.');
      } finally {
        setBusy(false);
        setUploadProgress(null);
      }
      return;
    }

    // 2. Editing metadata of existing Firestore-stored file
    if (editingItem && editingItem.storageType === 'firestore' && !downloadUrl.trim()) {
      setBusy(true);
      try {
        await saveTeachingResourceToCloud(
          {
            id: editingItem.id,
            title: title.trim(),
            subject,
            resourceType,
            level,
            grade,
            fileFormat,
            fileSize: fileSize.trim() || editingItem.fileSize,
            storageType: 'firestore',
            fileName: editingItem.fileName,
            mimeType: editingItem.mimeType,
            totalChunks: editingItem.totalChunks,
            isoDate: editingItem.isoDate || getTodayIsoDate(),
          },
          false
        );
        await onRefreshData();
        onShowToast('Data file perangkat berhasil diperbarui.');
        resetForm();
      } catch (err) {
        onShowToast(err instanceof Error ? err.message : 'Gagal memperbarui data file.');
      } finally {
        setBusy(false);
      }
      return;
    }

    // 3. External link / Google Drive share URL
    if (!downloadUrl.trim()) {
      onShowToast('Pilih file dari komputer (maks. 10 MB), Google Drive, atau tempel tautan file.');
      return;
    }

    const resolved = resolveDriveShareLinks(downloadUrl);
    const finalDownloadUrl = resolved.downloadUrl || downloadUrl.trim();
    if (!/^https:\/\/.+/i.test(finalDownloadUrl)) {
      onShowToast('Tautan file harus diawali https:// (mis. link Google Drive).');
      return;
    }

    setBusy(true);
    try {
      await saveTeachingResourceToCloud(
        {
          id: editingItem?.id,
          title: title.trim(),
          subject,
          resourceType,
          level,
          grade,
          fileFormat,
          fileSize: fileSize.trim() || 'Cloud',
          storageType: 'link',
          downloadUrl: finalDownloadUrl,
          previewUrl: previewUrl.trim() || resolved.previewUrl || undefined,
          driveFileId: driveFileId.trim() || resolved.driveFileId || undefined,
          isoDate: editingItem?.isoDate || getTodayIsoDate(),
        },
        !editingItem
      );
      await onRefreshData();
      onShowToast(
        editingItem
          ? 'Data file perangkat berhasil diperbarui.'
          : 'File perangkat pembelajaran berhasil ditambahkan ke gudang unduhan!'
      );
      resetForm();
    } catch (err) {
      onShowToast(err instanceof Error ? err.message : 'Gagal menyimpan file perangkat.');
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async (item: TeachingResource) => {
    setBusy(true);
    try {
      await deleteTeachingResourceFromCloud(
        item.id,
        item.storageType === 'firestore' ? item.totalChunks : undefined
      );
      setConfirmDeleteId(null);
      if (editingItem?.id === item.id) resetForm();
      await onRefreshData();
      onShowToast('File perangkat berhasil dihapus.');
    } catch {
      onShowToast('Gagal menghapus file perangkat.');
    } finally {
      setBusy(false);
    }
  };

  const handleClearAll = async () => {
    setBusy(true);
    try {
      for (const r of resources) {
        await deleteTeachingResourceFromCloud(
          r.id,
          r.storageType === 'firestore' ? r.totalChunks : undefined
        );
      }
      setConfirmClearAll(false);
      resetForm();
      await onRefreshData();
      onShowToast('Seluruh file perangkat berhasil dikosongkan.');
    } catch {
      onShowToast('Gagal mengosongkan daftar file perangkat.');
    } finally {
      setBusy(false);
    }
  };

  const handleTestDownload = async (item: TeachingResource) => {
    if (item.storageType === 'firestore') {
      setDownloadingId(item.id);
      try {
        await downloadFirestoreResourceFile(item);
      } catch {
        onShowToast('Gagal mengunduh file dari penyimpanan.');
      } finally {
        setDownloadingId(null);
      }
    }
  };

  const visibleList =
    filterSubject === 'Semua' ? resources : resources.filter((r) => r.subject === filterSubject);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[380px_minmax(0,1fr)] gap-5">
      {/* Add / Edit Form */}
      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-xl border border-[#DCE6F3] p-5 space-y-3 h-fit"
      >
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base font-extrabold text-[#062958]">
            {editingItem ? 'Edit File Perangkat' : 'Tambah File Perangkat'}
          </h2>
          {editingItem && (
            <button
              type="button"
              onClick={resetForm}
              className="inline-flex items-center gap-1 text-xs font-bold text-slate-500 hover:text-slate-800 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
              <span>Batal Edit</span>
            </button>
          )}
        </div>

        {/* File source pickers: Computer (max 10 MB) + Google Drive */}
        {!editingItem && (
          <div className="space-y-2">
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.zip,.rar,.txt"
              onChange={handleLocalFileChange}
              className="hidden"
            />
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled={busy}
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-lg bg-[#0A4086] hover:bg-[#06326E] text-white text-[11.5px] font-bold transition-colors cursor-pointer disabled:opacity-60"
              >
                <Upload className="w-3.5 h-3.5 text-[#F8C924] shrink-0" />
                <span>Dari Komputer</span>
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => setDrivePickerOpen(true)}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-lg bg-[#E9F6FA] hover:bg-[#D4EEF6] border border-[#0E5A7A]/35 text-[#0E5A7A] text-[11.5px] font-bold transition-colors cursor-pointer disabled:opacity-60"
              >
                <HardDrive className="w-3.5 h-3.5 shrink-0" />
                <span>Dari Google Drive</span>
              </button>
            </div>
            <p className="text-[10.5px] text-[#5B708A]">
              Maksimal ukuran file unggahan dari komputer: <strong>10 MB</strong> (PDF, Word, PPT, Excel, ZIP).
            </p>
            {localFile && (
              <div className="p-2.5 rounded-lg bg-[#EEF6FD] border border-[#BBD6F5] flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-xs font-bold text-[#062958] truncate">{localFile.name}</p>
                  <p className="text-[10.5px] text-[#0A4086] font-semibold">
                    File komputer · {formatFileSize(localFile.size)}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => {
                    setLocalFile(null);
                    if (fileInputRef.current) fileInputRef.current.value = '';
                  }}
                  aria-label="Hapus file terpilih"
                  className="p-1 rounded hover:bg-white/80 text-slate-500 hover:text-red-600 cursor-pointer shrink-0"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>
        )}

        <div>
          <label className="block text-[11px] font-bold text-[#0F2442] mb-1">
            Judul File Perangkat *
          </label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Contoh: Modul Ajar Matematika Kelas 5 — Pecahan"
            className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300"
          />
        </div>

        <div>
          <label className="block text-[11px] font-bold text-[#0E5A7A] mb-1">
            Mata Pelajaran *
          </label>
          <select
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            className="w-full px-3 py-2 text-sm rounded-lg border border-[#0E5A7A] bg-[#F4FBFD]"
          >
            {PERANGKAT_SUBJECTS.map((subj) => (
              <option key={subj} value={subj}>
                {subj}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <div>
            <label className="block text-[11px] font-bold text-[#0F2442] mb-1">Jenis Dokumen</label>
            <select
              value={resourceType}
              onChange={(e) => setResourceType(e.target.value as TeachingResourceType)}
              className="w-full px-2.5 py-2 text-xs rounded-lg border border-slate-300 bg-white"
            >
              {TEACHING_RESOURCE_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-bold text-[#0F2442] mb-1">Jenjang</label>
            <select
              value={level}
              onChange={(e) => handleLevelChange(e.target.value as TeachingResourceLevel)}
              className="w-full px-2.5 py-2 text-xs rounded-lg border border-slate-300 bg-white"
            >
              {TEACHING_RESOURCE_LEVELS.map((lv) => (
                <option key={lv} value={lv}>
                  {lv}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="block text-[11px] font-bold text-[#0F2442] mb-1">Kelas / Fase</label>
          <select
            value={gradeOptions.includes(grade) ? grade : gradeOptions[0]}
            onChange={(e) => setGrade(e.target.value)}
            className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white"
          >
            {gradeOptions.map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <div>
            <label className="block text-[11px] font-bold text-[#0F2442] mb-1">Format File</label>
            <select
              value={fileFormat}
              onChange={(e) => setFileFormat(e.target.value as TeachingResourceFormat)}
              className="w-full px-2.5 py-2 text-xs rounded-lg border border-slate-300 bg-white"
            >
              {TEACHING_RESOURCE_FORMATS.map((f) => (
                <option key={f} value={f}>
                  {f}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-bold text-[#0F2442] mb-1">Ukuran File</label>
            <input
              type="text"
              value={fileSize}
              onChange={(e) => setFileSize(e.target.value)}
              placeholder="Mis. 2,4 MB"
              className="w-full px-2.5 py-2 text-xs rounded-lg border border-slate-300"
            />
          </div>
        </div>

        {!localFile && editingItem?.storageType !== 'firestore' && (
          <div>
            <label className="block text-[11px] font-bold text-[#0F2442] mb-1">
              Atau Tempel Tautan Google Drive *
            </label>
            <input
              type="url"
              value={downloadUrl}
              onChange={(e) => setDownloadUrl(e.target.value)}
              placeholder="https://drive.google.com/file/d/..."
              className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300"
            />
            <p className="text-[10.5px] text-[#5B708A] mt-1">
              Khusus tautan Google Drive, pastikan izin berbagi disetel{' '}
              <strong>Siapa saja yang memiliki link</strong>.
            </p>
          </div>
        )}

        {editingItem?.storageType === 'firestore' && (
          <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 text-[11px] text-[#4B617D]">
            File tersimpan langsung di server: <strong>{editingItem.fileName || editingItem.title}</strong> ({editingItem.fileSize})
          </div>
        )}

        {uploadProgress && (
          <div className="p-2.5 rounded-lg bg-[#E9F6FA] border border-[#BBD6E2] text-xs font-bold text-[#0E5A7A] flex items-center gap-2">
            <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
            <span>{uploadProgress}</span>
          </div>
        )}

        <button
          type="submit"
          disabled={busy}
          className="w-full py-2.5 rounded-lg bg-[#0E5A7A] hover:bg-[#09425B] text-white text-xs font-extrabold cursor-pointer disabled:opacity-60"
        >
          {busy
            ? uploadProgress || 'Menyimpan...'
            : editingItem
              ? 'Simpan Perubahan File'
              : 'Tambahkan ke Gudang Unduhan'}
        </button>
      </form>

      {/* Published Files List */}
      <div className="bg-white rounded-xl border border-[#DCE6F3] p-5 space-y-4 h-fit">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div>
            <h3 className="text-base font-extrabold text-[#062958]">
              Daftar File Perangkat ({visibleList.length})
            </h3>
            <p className="text-xs text-[#4B617D]">
              Semua file di sini tampil di menu <strong>Perangkat Pembelajaran</strong> untuk diunduh pengunjung.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={filterSubject}
              onChange={(e) => setFilterSubject(e.target.value)}
              className="px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 bg-white"
            >
              <option value="Semua">Semua Mapel ({resources.length})</option>
              {PERANGKAT_SUBJECTS.map((subj) => (
                <option key={subj} value={subj}>
                  {subj}
                </option>
              ))}
            </select>
            {resources.length > 0 &&
              (confirmClearAll ? (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={handleClearAll}
                    className="px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-bold cursor-pointer"
                  >
                    Ya, Hapus Semua
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmClearAll(false)}
                    className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
                  >
                    Batal
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => setConfirmClearAll(true)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-700 text-xs font-bold cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Hapus Semua</span>
                </button>
              ))}
          </div>
        </div>

        {visibleList.length > 0 ? (
          <div className="divide-y divide-slate-100">
            {visibleList.map((item) => {
              const isConfirming = confirmDeleteId === item.id;
              return (
                <div
                  key={item.id}
                  className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-[11px] font-bold text-[#0E5A7A]">
                      {item.subject} · {item.resourceType} · {item.level} ({item.grade})
                    </p>
                    <p className="text-sm font-bold text-[#062958] truncate">{item.title}</p>
                    <p className="text-xs text-[#5B708A] mt-0.5">
                      {item.fileFormat} ({item.fileSize})
                      {item.storageType === 'firestore' ? ' · Tersimpan Langsung' : ' · Tautan Drive'}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                    {item.previewUrl && item.previewUrl !== item.downloadUrl && (
                      <a
                        href={item.previewUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700"
                        title="Lihat pratinjau"
                        aria-label="Lihat pratinjau"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    )}
                    {item.storageType === 'firestore' ? (
                      <button
                        type="button"
                        disabled={downloadingId === item.id}
                        onClick={() => handleTestDownload(item)}
                        className="p-1.5 rounded-lg bg-[#E9F6FA] hover:bg-[#D4EEF6] text-[#0E5A7A] cursor-pointer disabled:opacity-60"
                        title="Tes unduhan"
                        aria-label="Tes unduhan"
                      >
                        {downloadingId === item.id ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Download className="w-3.5 h-3.5" />
                        )}
                      </button>
                    ) : (
                      <a
                        href={item.downloadUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="p-1.5 rounded-lg bg-[#E9F6FA] hover:bg-[#D4EEF6] text-[#0E5A7A]"
                        title="Tes unduhan"
                        aria-label="Tes unduhan"
                      >
                        <Download className="w-3.5 h-3.5" />
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={() => handleEdit(item)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#EBF4FF] hover:bg-[#D5E7FD] text-[#0A4086] text-xs font-bold cursor-pointer"
                    >
                      <Pencil className="w-3 h-3" />
                      <span>Edit</span>
                    </button>
                    {isConfirming ? (
                      <>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleDelete(item)}
                          className="px-2.5 py-1.5 rounded-lg bg-red-600 text-white text-xs font-bold cursor-pointer"
                        >
                          Ya, Hapus
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="px-2 py-1.5 rounded-lg bg-slate-100 text-slate-700 text-xs font-bold cursor-pointer"
                        >
                          Batal
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => setConfirmDeleteId(item.id)}
                        className="p-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-700 cursor-pointer"
                        aria-label="Hapus file"
                        title="Hapus file"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="py-10 text-center rounded-xl border border-dashed border-slate-200 bg-slate-50/70 space-y-1.5">
            <FolderOpen className="w-8 h-8 text-slate-300 mx-auto" />
            <p className="text-sm font-bold text-[#062958]">
              Belum ada file perangkat pembelajaran
              {filterSubject !== 'Semua' ? ` untuk ${filterSubject}` : ''}.
            </p>
            <p className="text-xs text-[#4B617D]">
              Klik <strong>Dari Komputer</strong> (maks. 10 MB) atau <strong>Dari Google Drive</strong> di formulir samping.
            </p>
          </div>
        )}
      </div>

      <DriveResourcePickerModal
        open={drivePickerOpen}
        onClose={() => setDrivePickerOpen(false)}
        onPickResource={handlePickedFromDrive}
      />
    </div>
  );
}
