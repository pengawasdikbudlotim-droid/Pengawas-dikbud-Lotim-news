import { useState } from 'react';
import { Calendar, Send, X } from 'lucide-react';
import { Article, CategorySlug } from '../types/bulletin';
import { CATEGORY_META } from '../data/bulletinData';
import { DocumentImportControl } from './DocumentImportControl';
import { formatFullIndonesianDate, getTodayIsoDate } from '../utils/dateFormat';

interface SubmissionModalProps {
  open: boolean;
  onClose: () => void;
  onSubmitArticle: (article: Article) => void;
}

const IMAGE_CHOICES = [
  { label: 'Gedung Pendidikan', value: '/assets/lentera/artikel_pilihan.png' },
  { label: 'Rapat Pengawas', value: '/assets/lentera/news_2.png' },
  { label: 'Kegiatan Literasi', value: '/assets/lentera/news_3.png' },
  { label: 'Menulis & Kurikulum', value: '/assets/lentera/klinik_pendidikan.png' },
];

export function SubmissionModal({ open, onClose, onSubmitArticle }: SubmissionModalProps) {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<CategorySlug>('suara-pengawas');
  const [subcategory, setSubcategory] = useState<string>(
    () => CATEGORY_META['suara-pengawas'].subcategories.filter((s) => s !== 'Semua')[0] || 'Opini & Esai'
  );
  const [authorName, setAuthorName] = useState('');
  const [authorRole, setAuthorRole] = useState('Pengawas Sekolah');
  const [region, setRegion] = useState('Kabupaten Lombok Timur');
  const [excerpt, setExcerpt] = useState('');
  const [body, setBody] = useState('');
  const [image, setImage] = useState(IMAGE_CHOICES[0].value);
  const [isoDate, setIsoDate] = useState(() => getTodayIsoDate());
  const [error, setError] = useState('');

  if (!open) return null;

  const subcategoryOptions = CATEGORY_META[category].subcategories.filter((s) => s !== 'Semua');
  const isPerangkat = category === 'perangkat-pembelajaran';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !authorName.trim() || !body.trim()) {
      setError('Mohon lengkapi judul naskah, nama penulis, dan isi tulisan.');
      return;
    }
    const validIso = /^\d{4}-\d{2}-\d{2}$/.test(isoDate) ? isoDate : getTodayIsoDate();
    const formattedDate = formatFullIndonesianDate(validIso);

    const newArticle: Article = {
      id: `user-art-${Date.now()}`,
      title: title.trim(),
      excerpt: excerpt.trim() || body.trim().slice(0, 140) + '...',
      category,
      subcategory: subcategoryOptions.includes(subcategory)
        ? subcategory
        : subcategoryOptions[0] || 'Kontribusi',
      date: formattedDate,
      isoDate: validIso,
      readTime: `${Math.max(2, Math.ceil(body.trim().split(/\s+/).length / 160))} menit baca`,
      image,
      isLatest: true,
      views: 1,
      author: {
        name: authorName.trim(),
        role: authorRole.trim() || 'Kontributor Pendidikan',
        region: region.trim() || 'Kabupaten Lombok Timur',
      },
      paragraphs: body
        .split(/\n+/)
        .map((p) => p.trim())
        .filter(Boolean),
      userSubmitted: true,
    };

    onSubmitArticle(newArticle);
    setTitle('');
    setAuthorName('');
    setExcerpt('');
    setBody('');
    setIsoDate(getTodayIsoDate());
    setError('');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#041D3F]/75 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label="Kirim naskah artikel buletin"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[92vh] overflow-hidden flex flex-col">
        <div className="bg-[#06326E] text-white px-5 py-4 flex items-center justify-between">
          <div>
            <h2 className="text-base sm:text-lg font-extrabold">Kirim Naskah ke Lentera Edu Lotim</h2>
            <p className="text-xs text-white/80">
              Bagikan gagasan kepengawasan, opini pendidikan, atau praktik baik sekolah Anda.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup formulir kirim naskah"
            className="p-2 rounded-lg bg-white/10 hover:bg-white/25 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="overflow-y-auto p-5 sm:p-6 space-y-4">
          {error && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs font-semibold text-red-700">
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-[#0F2442] mb-1">
              Judul Artikel / Esai *
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Contoh: Inovasi Supervisi Akademik di SDN Binaan"
              className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#0A4086]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-[#0F2442] mb-1">Rubrik Tujuan</label>
              <select
                value={category}
                onChange={(e) => {
                  const nextCat = e.target.value as CategorySlug;
                  setCategory(nextCat);
                  const nextOpts = CATEGORY_META[nextCat].subcategories.filter((s) => s !== 'Semua');
                  setSubcategory(nextOpts[0] || 'Kontribusi');
                }}
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-[#0A4086]"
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
                className={`block text-xs font-bold mb-1 ${
                  isPerangkat ? 'text-[#0E5A7A]' : 'text-[#0F2442]'
                }`}
              >
                {isPerangkat ? 'Mata Pelajaran *' : 'Sub-Rubrik'}
              </label>
              <select
                value={subcategoryOptions.includes(subcategory) ? subcategory : subcategoryOptions[0] || ''}
                onChange={(e) => setSubcategory(e.target.value)}
                className={`w-full px-3.5 py-2.5 text-sm rounded-lg border bg-white focus:outline-none focus:ring-2 focus:ring-[#0A4086] ${
                  isPerangkat ? 'border-[#0E5A7A] bg-[#F4FBFD]' : 'border-slate-300'
                }`}
              >
                {subcategoryOptions.map((sub) => (
                  <option key={sub} value={sub}>
                    {sub}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-[#0F2442] mb-1">Pilih Ilustrasi Sampul</label>
            <select
              value={image}
              onChange={(e) => setImage(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-[#0A4086]"
            >
              {IMAGE_CHOICES.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>

          <div className="p-3.5 rounded-xl bg-[#F4F8FD] border border-[#DCE6F3] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="min-w-0">
              <label
                htmlFor="submission-date"
                className="flex items-center gap-1.5 text-xs font-bold text-[#06326E]"
              >
                <Calendar className="w-3.5 h-3.5 text-[#0A4086]" />
                <span>Hari / Tanggal / Bulan / Tahun Penulisan *</span>
              </label>
              <p className="text-xs font-semibold text-[#355070] mt-1">
                Tampil di rubrik: <strong className="text-[#062958]">{formatFullIndonesianDate(isoDate)}</strong>
              </p>
            </div>
            <input
              id="submission-date"
              type="date"
              value={isoDate}
              onChange={(e) => setIsoDate(e.target.value || getTodayIsoDate())}
              className="px-3 py-2 text-sm rounded-lg border border-slate-300 bg-white text-[#0F2442] focus:outline-none focus:ring-2 focus:ring-[#0A4086] shrink-0"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-bold text-[#0F2442] mb-1">Nama Penulis *</label>
              <input
                type="text"
                value={authorName}
                onChange={(e) => setAuthorName(e.target.value)}
                placeholder="Nama lengkap & gelar"
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#0A4086]"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#0F2442] mb-1">Peran / Jabatan</label>
              <input
                type="text"
                value={authorRole}
                onChange={(e) => setAuthorRole(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#0A4086]"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#0F2442] mb-1">Wilayah / Sekolah</label>
              <input
                type="text"
                value={region}
                onChange={(e) => setRegion(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#0A4086]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-[#0F2442] mb-1">
              Ringkasan Singkat (Lead)
            </label>
            <input
              type="text"
              value={excerpt}
              onChange={(e) => setExcerpt(e.target.value)}
              placeholder="Satu atau dua kalimat pembuka yang menarik pembaca..."
              className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#0A4086]"
            />
          </div>

          <div className="space-y-2">
            <DocumentImportControl
              label="Isi Naskah *"
              currentBody={body}
              currentTitle={title}
              onApplyText={(nextBody, suggestedTitle) => {
                setBody(nextBody);
                if (suggestedTitle && !title.trim()) {
                  setTitle(suggestedTitle);
                }
                if (error) setError('');
              }}
            />
            <textarea
              rows={6}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="Tuliskan gagasan atau laporan Anda, atau gunakan tombol Tambahkan File / Ambil dari Drive di atas. Pisahkan antar paragraf dengan tombol Enter."
              className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#0A4086] leading-relaxed"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg text-sm font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#0A4086] hover:bg-[#06326E] text-white text-sm font-bold shadow-sm cursor-pointer"
            >
              <Send className="w-4 h-4" />
              <span>Terbitkan ke Buletin</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
