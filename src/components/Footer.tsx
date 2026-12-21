import { Bookmark, Mail, MapPin, PenSquare, ShieldCheck } from 'lucide-react';
import { NavView } from '../types/bulletin';
import { LenteraLogo } from './BrandMark';

interface FooterProps {
  bookmarkCount: number;
  isAdmin: boolean;
  onNavigate: (view: NavView) => void;
  onOpenSubmitModal: () => void;
}

export function Footer({ bookmarkCount, isAdmin, onNavigate, onOpenSubmitModal }: FooterProps) {
  return (
    <footer className="mt-8 bg-[#06326E] text-white no-print">
      <div className="max-w-[1360px] mx-auto px-4 md:px-6 py-8 grid grid-cols-1 md:grid-cols-3 gap-7">
        <div>
          <div className="flex items-center gap-3">
            <div className="bg-white rounded-lg p-1.5">
              <LenteraLogo size="sm" />
            </div>
            <div>
              <div className="text-lg font-extrabold tracking-tight leading-none">
                LENTERA <span className="text-[#F8C924]">EDU LOTIM</span>
              </div>
              <p className="text-xs italic text-white/80 mt-0.5">
                Literasi, Informasi, dan Transformasi Pendidikan
              </p>
            </div>
          </div>
          <p className="mt-3 text-xs text-white/80 leading-relaxed max-w-sm">
            Portal buletin dan majalah online yang dikelola oleh Pengawas DIKBUD Kabupaten Lombok
            Timur, Nusa Tenggara Barat.
          </p>
        </div>

        <div>
          <h3 className="text-sm font-extrabold text-[#F8C924] mb-3">Rubrik Utama</h3>
          <div className="grid grid-cols-2 gap-2 text-xs text-white/85">
            {[
              { label: 'Kabar Pendidikan', view: 'kabar-pendidikan' as NavView },
              { label: 'Suara Pengawas', view: 'suara-pengawas' as NavView },
              { label: 'Regulasi Pendidikan', view: 'regulasi-pendidikan' as NavView },
              { label: 'Praktik Baik', view: 'praktik-baik' as NavView },
              { label: 'Inspirasi Guru', view: 'inspirasi-guru' as NavView },
              { label: 'Perangkat Pembelajaran', view: 'perangkat-pembelajaran' as NavView },
              { label: 'E-Buletin', view: 'ebulletin' as NavView },
              { label: 'Galeri Kegiatan', view: 'galeri' as NavView },
              { label: 'Tentang Kami', view: 'tentang' as NavView },
            ].map((link) => (
              <button
                key={link.label}
                type="button"
                onClick={() => onNavigate(link.view)}
                className="text-left hover:text-[#F8C924] transition-colors cursor-pointer"
              >
                {link.label}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-3">
          <h3 className="text-sm font-extrabold text-[#F8C924]">Kontak & Partisipasi</h3>
          <p className="text-xs text-white/85 flex items-start gap-2">
            <MapPin className="w-4 h-4 text-[#F8C924] shrink-0 mt-0.5" />
            <span>Dinas DIKBUD Kabupaten Lombok Timur, Jl. Prof. M. Yamin, Selong, NTB</span>
          </p>
          <p className="text-xs text-white/85 flex items-center gap-2">
            <Mail className="w-4 h-4 text-[#F8C924] shrink-0" />
            <span>pengawasdikbud.lotim@gmail.com</span>
          </p>
          <div className="flex flex-wrap gap-2 pt-1">
            <button
              type="button"
              onClick={onOpenSubmitModal}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#F8C924] hover:bg-[#FFD94A] text-[#06326E] text-xs font-extrabold cursor-pointer"
            >
              <PenSquare className="w-3.5 h-3.5" />
              <span>Kirim Naskah</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('tersimpan')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white/12 hover:bg-white/20 text-white text-xs font-bold cursor-pointer"
            >
              <Bookmark className="w-3.5 h-3.5" />
              <span>Tersimpan ({bookmarkCount})</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('admin')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white/12 hover:bg-white/20 text-white text-xs font-bold cursor-pointer"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-[#F8C924]" />
              <span>{isAdmin ? 'Panel Admin' : 'Masuk Admin'}</span>
            </button>
          </div>
        </div>
      </div>

      <div className="border-t border-white/15 bg-[#052757]">
        <div className="max-w-[1360px] mx-auto px-4 md:px-6 py-3 flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] text-white/75">
          <span>© 2025 Pengawas DIKBUD Kabupaten Lombok Timur. Seluruh hak cipta dilindungi.</span>
          <span>Pendidikan Maju, Lotim Bermartabat</span>
        </div>
      </div>
    </footer>
  );
}
