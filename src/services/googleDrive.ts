import mammoth from 'mammoth';

export interface DriveFileItem {
  id: string;
  name: string;
  mimeType: string;
  modifiedTime?: string;
  size?: string;
  webViewLink?: string;
  webContentLink?: string;
  owners?: { displayName?: string }[];
}

export interface DriveListResult {
  files: DriveFileItem[];
  nextPageToken?: string;
}

export interface ImportedDocument {
  fileName: string;
  suggestedTitle: string;
  text: string;
  source: 'drive' | 'local';
}

export class DriveAuthError extends Error {
  constructor(message = 'Sesi akses Google Drive telah berakhir. Silakan hubungkan kembali.') {
    super(message);
    this.name = 'DriveAuthError';
  }
}

const MAX_FILE_BYTES = 10 * 1024 * 1024; // 10 MB

const GOOGLE_DOC_MIME = 'application/vnd.google-apps.document';
const DOCX_MIME = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
const SUPPORTED_DRIVE_MIMES = [
  GOOGLE_DOC_MIME,
  DOCX_MIME,
  'text/plain',
  'text/markdown',
  'text/html',
];

function escapeDriveQueryValue(value: string): string {
  return value.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
}

export function cleanDocumentTitle(filename: string): string {
  return filename
    .replace(/\.(docx|txt|md|markdown|html|htm)$/i, '')
    .replace(/[_]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function normalizeExtractedText(raw: string): string {
  return raw
    .replace(/^\uFEFF/, '') // Strip UTF-8 BOM
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export function getDriveFileTypeLabel(mimeType: string, name: string): string {
  if (mimeType === GOOGLE_DOC_MIME) return 'Google Docs';
  if (mimeType === DOCX_MIME || name.toLowerCase().endsWith('.docx')) return 'Word (.docx)';
  if (mimeType === 'text/markdown' || name.toLowerCase().endsWith('.md')) return 'Markdown (.md)';
  if (mimeType === 'text/html' || /\.html?$/i.test(name)) return 'HTML';
  return 'Teks (.txt)';
}

export function formatFileSize(bytesStr?: string | number): string {
  if (bytesStr === undefined || bytesStr === null || bytesStr === '') return 'Dokumen Cloud';
  const bytes = Number(bytesStr);
  if (!Number.isFinite(bytes) || bytes <= 0) return 'Dokumen Cloud';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1).replace('.', ',')} MB`;
}

function extractTextFromHtmlSafely(html: string): string {
  const parser = new DOMParser();
  const doc = parser.parseFromString(html, 'text/html');
  doc.querySelectorAll('script, style, noscript').forEach((el) => el.remove());

  const blockTags = doc.body.querySelectorAll('p, h1, h2, h3, h4, h5, h6, li, blockquote, div');
  if (blockTags.length > 0) {
    const blocks: string[] = [];
    blockTags.forEach((el) => {
      // Only extract leaf-ish blocks to avoid duplicating nested div text
      const hasNestedBlock = el.querySelector('p, h1, h2, h3, h4, h5, h6, li, blockquote');
      if (!hasNestedBlock) {
        const text = (el.textContent || '').replace(/\s+/g, ' ').trim();
        if (text) blocks.push(text);
      }
    });
    if (blocks.length > 0) return normalizeExtractedText(blocks.join('\n\n'));
  }

  return normalizeExtractedText(doc.body.textContent || '');
}

async function extractDocxText(arrayBuffer: ArrayBuffer): Promise<string> {
  const result = await mammoth.extractRawText({ arrayBuffer });
  return normalizeExtractedText(result.value || '');
}

export async function listDriveDocuments(
  accessToken: string,
  searchQuery = '',
  pageToken?: string
): Promise<DriveListResult> {
  const mimeClause = SUPPORTED_DRIVE_MIMES.map((m) => `mimeType = '${m}'`).join(' or ');
  const filters = [`trashed = false`, `(${mimeClause})`];

  const trimmed = searchQuery.trim();
  if (trimmed) {
    filters.push(`name contains '${escapeDriveQueryValue(trimmed)}'`);
  }

  const params = new URLSearchParams({
    pageSize: '25',
    fields: 'nextPageToken,files(id,name,mimeType,modifiedTime,size,owners(displayName))',
    orderBy: 'modifiedTime desc',
    supportsAllDrives: 'true',
    includeItemsFromAllDrives: 'true',
    q: filters.join(' and '),
  });
  if (pageToken) {
    params.set('pageToken', pageToken);
  }

  const res = await fetch(`https://www.googleapis.com/drive/v3/files?${params.toString()}`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  if (res.status === 401) {
    throw new DriveAuthError();
  }
  if (res.status === 403) {
    const body = await res.json().catch(() => ({}));
    const reason = body?.error?.errors?.[0]?.reason || '';
    if (reason === 'insufficientPermissions' || reason === 'accessNotConfigured') {
      throw new DriveAuthError(
        'Izin baca Google Drive belum aktif. Silakan hubungkan kembali akun Google Anda dan centang izin Google Drive.'
      );
    }
    throw new Error('Tidak dapat mengakses daftar file Google Drive saat ini.');
  }
  if (!res.ok) {
    throw new Error(`Gagal memuat daftar file Google Drive (kode ${res.status}).`);
  }

  const data = (await res.json()) as DriveListResult;
  return {
    files: Array.isArray(data.files) ? data.files : [],
    nextPageToken: data.nextPageToken,
  };
}

export async function readDriveDocumentText(
  accessToken: string,
  file: DriveFileItem
): Promise<ImportedDocument> {
  const fileSizeNum = file.size ? Number(file.size) : 0;
  if (fileSizeNum > MAX_FILE_BYTES) {
    throw new Error('Ukuran file terlalu besar (maksimal 10 MB).');
  }

  let res: Response;
  if (file.mimeType === GOOGLE_DOC_MIME) {
    const exportUrl = `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(
      file.id
    )}/export?mimeType=text/plain`;
    res = await fetch(exportUrl, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
  } else {
    const mediaUrl = `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(
      file.id
    )}?alt=media&supportsAllDrives=true`;
    res = await fetch(mediaUrl, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
  }

  if (res.status === 401) {
    throw new DriveAuthError();
  }
  if (!res.ok) {
    throw new Error(`Gagal membaca isi file "${file.name}".`);
  }

  let text = '';
  const lower = file.name.toLowerCase();
  if (file.mimeType === DOCX_MIME || lower.endsWith('.docx')) {
    const buf = await res.arrayBuffer();
    text = await extractDocxText(buf);
  } else if (file.mimeType === 'text/html' || /\.html?$/i.test(lower)) {
    const html = await res.text();
    text = extractTextFromHtmlSafely(html);
  } else {
    const raw = await res.text();
    text = normalizeExtractedText(raw);
  }

  if (!text) {
    throw new Error(`Dokumen "${file.name}" tidak memiliki teks yang dapat diambil.`);
  }

  return {
    fileName: file.name,
    suggestedTitle: cleanDocumentTitle(file.name),
    text,
    source: 'drive',
  };
}

export async function extractLocalFileText(file: File): Promise<ImportedDocument> {
  if (file.size > MAX_FILE_BYTES) {
    throw new Error('Ukuran file terlalu besar (maksimal 10 MB).');
  }

  const lower = file.name.toLowerCase();
  if (lower.endsWith('.doc')) {
    throw new Error(
      'Format Word lama (.doc) belum dapat dibaca langsung. Simpan ulang sebagai .docx atau unggah ke Google Docs terlebih dahulu.'
    );
  }
  if (lower.endsWith('.pdf')) {
    throw new Error(
      'File PDF belum dapat diekstrak otomatis. Gunakan format Word (.docx), Google Docs, atau teks (.txt).'
    );
  }

  let text = '';
  if (
    file.type === DOCX_MIME ||
    lower.endsWith('.docx')
  ) {
    const buf = await file.arrayBuffer();
    text = await extractDocxText(buf);
  } else if (file.type === 'text/html' || /\.html?$/i.test(lower)) {
    const html = await file.text();
    text = extractTextFromHtmlSafely(html);
  } else if (
    file.type.startsWith('text/') ||
    lower.endsWith('.txt') ||
    lower.endsWith('.md') ||
    lower.endsWith('.markdown')
  ) {
    const raw = await file.text();
    text = normalizeExtractedText(raw);
  } else {
    throw new Error(
      'Format file tidak didukung. Pilih file Word (.docx), teks (.txt), Markdown (.md), atau HTML.'
    );
  }

  if (!text) {
    throw new Error(`File "${file.name}" kosong atau tidak berisi teks yang dapat dibaca.`);
  }

  return {
    fileName: file.name,
    suggestedTitle: cleanDocumentTitle(file.name),
    text,
    source: 'local',
  };
}

const RESOURCE_DRIVE_MIMES = [
  'application/pdf',
  GOOGLE_DOC_MIME,
  'application/vnd.google-apps.presentation',
  'application/vnd.google-apps.spreadsheet',
  DOCX_MIME,
  'application/msword',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  'application/vnd.ms-powerpoint',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/vnd.ms-excel',
  'application/zip',
  'application/x-zip-compressed',
];

export function mapDriveMimeToResourceFormat(
  mimeType: string,
  name: string
):
  | 'PDF'
  | 'DOCX'
  | 'PPTX'
  | 'XLSX'
  | 'ZIP'
  | 'Google Docs'
  | 'Google Slides'
  | 'Google Sheets'
  | 'Lainnya' {
  const lower = name.toLowerCase();
  if (mimeType === 'application/pdf' || lower.endsWith('.pdf')) return 'PDF';
  if (mimeType === GOOGLE_DOC_MIME) return 'Google Docs';
  if (mimeType === 'application/vnd.google-apps.presentation') return 'Google Slides';
  if (mimeType === 'application/vnd.google-apps.spreadsheet') return 'Google Sheets';
  if (mimeType === DOCX_MIME || lower.endsWith('.docx') || lower.endsWith('.doc')) return 'DOCX';
  if (
    mimeType.includes('presentationml') ||
    mimeType === 'application/vnd.ms-powerpoint' ||
    lower.endsWith('.pptx') ||
    lower.endsWith('.ppt')
  ) {
    return 'PPTX';
  }
  if (
    mimeType.includes('spreadsheetml') ||
    mimeType === 'application/vnd.ms-excel' ||
    lower.endsWith('.xlsx') ||
    lower.endsWith('.xls')
  ) {
    return 'XLSX';
  }
  if (mimeType.includes('zip') || lower.endsWith('.zip') || lower.endsWith('.rar')) return 'ZIP';
  return 'Lainnya';
}

export function resolveDriveShareLinks(rawUrl: string): {
  downloadUrl: string;
  previewUrl?: string;
  driveFileId?: string;
} {
  const trimmed = rawUrl.trim();
  if (!trimmed) return { downloadUrl: '' };

  // Google Drive file share URL: /file/d/<id>/...
  const fileMatch = trimmed.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/i);
  if (fileMatch) {
    const id = fileMatch[1];
    return {
      downloadUrl: `https://drive.google.com/uc?export=download&id=${id}`,
      previewUrl: `https://drive.google.com/file/d/${id}/view`,
      driveFileId: id,
    };
  }

  // Google Drive ?id=<id> URL
  const openIdMatch = trimmed.match(/drive\.google\.com\/(?:open|uc)\?.*id=([a-zA-Z0-9_-]+)/i);
  if (openIdMatch) {
    const id = openIdMatch[1];
    return {
      downloadUrl: `https://drive.google.com/uc?export=download&id=${id}`,
      previewUrl: `https://drive.google.com/file/d/${id}/view`,
      driveFileId: id,
    };
  }

  // Google Docs/Slides/Sheets
  const docsMatch = trimmed.match(/docs\.google\.com\/(document|presentation|spreadsheets)\/d\/([a-zA-Z0-9_-]+)/i);
  if (docsMatch) {
    const kind = docsMatch[1].toLowerCase();
    const id = docsMatch[2];
    const exportFmt = kind === 'spreadsheets' ? 'xlsx' : kind === 'presentation' ? 'pptx' : 'docx';
    return {
      downloadUrl: `https://docs.google.com/${kind}/d/${id}/export?format=${exportFmt}`,
      previewUrl: `https://docs.google.com/${kind}/d/${id}/view`,
      driveFileId: id,
    };
  }

  return { downloadUrl: trimmed };
}

export async function listDriveResourceFiles(
  accessToken: string,
  searchQuery = '',
  pageToken?: string
): Promise<DriveListResult> {
  const mimeClause = RESOURCE_DRIVE_MIMES.map((m) => `mimeType = '${m}'`).join(' or ');
  const filters = [`trashed = false`, `(${mimeClause})`];

  const trimmed = searchQuery.trim();
  if (trimmed) {
    filters.push(`name contains '${escapeDriveQueryValue(trimmed)}'`);
  }

  const params = new URLSearchParams({
    pageSize: '25',
    fields:
      'nextPageToken,files(id,name,mimeType,modifiedTime,size,webViewLink,webContentLink,owners(displayName))',
    orderBy: 'modifiedTime desc',
    supportsAllDrives: 'true',
    includeItemsFromAllDrives: 'true',
    q: filters.join(' and '),
  });
  if (pageToken) {
    params.set('pageToken', pageToken);
  }

  const res = await fetch(`https://www.googleapis.com/drive/v3/files?${params.toString()}`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  if (res.status === 401) {
    throw new DriveAuthError();
  }
  if (res.status === 403) {
    const body = await res.json().catch(() => ({}));
    const reason = body?.error?.errors?.[0]?.reason || '';
    if (reason === 'insufficientPermissions' || reason === 'accessNotConfigured') {
      throw new DriveAuthError(
        'Izin baca Google Drive belum aktif. Silakan hubungkan kembali akun Google Anda dan centang izin Google Drive.'
      );
    }
    throw new Error('Tidak dapat mengakses daftar file Google Drive saat ini.');
  }
  if (!res.ok) {
    throw new Error(`Gagal memuat daftar file Google Drive (kode ${res.status}).`);
  }

  const data = (await res.json()) as DriveListResult;
  return {
    files: Array.isArray(data.files) ? data.files : [],
    nextPageToken: data.nextPageToken,
  };
}

export async function listDriveImageFiles(
  accessToken: string,
  searchQuery = '',
  pageToken?: string
): Promise<DriveListResult> {
  const filters = [`trashed = false`, `mimeType contains 'image/'`];
  const trimmed = searchQuery.trim();
  if (trimmed) {
    filters.push(`name contains '${escapeDriveQueryValue(trimmed)}'`);
  }

  const params = new URLSearchParams({
    pageSize: '24',
    fields:
      'nextPageToken,files(id,name,mimeType,modifiedTime,size,webViewLink,owners(displayName))',
    orderBy: 'modifiedTime desc',
    supportsAllDrives: 'true',
    includeItemsFromAllDrives: 'true',
    q: filters.join(' and '),
  });
  if (pageToken) {
    params.set('pageToken', pageToken);
  }

  const res = await fetch(`https://www.googleapis.com/drive/v3/files?${params.toString()}`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  if (res.status === 401) {
    throw new DriveAuthError();
  }
  if (res.status === 403) {
    const body = await res.json().catch(() => ({}));
    const reason = body?.error?.errors?.[0]?.reason || '';
    if (reason === 'insufficientPermissions' || reason === 'accessNotConfigured') {
      throw new DriveAuthError(
        'Izin baca Google Drive belum aktif. Silakan hubungkan kembali akun Google Anda dan centang izin Google Drive.'
      );
    }
    throw new Error('Tidak dapat mengakses daftar gambar Google Drive saat ini.');
  }
  if (!res.ok) {
    throw new Error(`Gagal memuat daftar gambar Google Drive (kode ${res.status}).`);
  }

  const data = (await res.json()) as DriveListResult;
  return {
    files: Array.isArray(data.files) ? data.files : [],
    nextPageToken: data.nextPageToken,
  };
}

export async function readDriveImageAsBlob(
  accessToken: string,
  file: DriveFileItem
): Promise<Blob> {
  const fileSizeNum = file.size ? Number(file.size) : 0;
  if (fileSizeNum > MAX_FILE_BYTES) {
    throw new Error('Ukuran gambar terlalu besar (maksimal 10 MB).');
  }
  const mediaUrl = `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(
    file.id
  )}?alt=media&supportsAllDrives=true`;
  const res = await fetch(mediaUrl, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  if (res.status === 401) {
    throw new DriveAuthError();
  }
  if (!res.ok) {
    throw new Error(`Gagal mengambil gambar "${file.name}" dari Google Drive.`);
  }
  return await res.blob();
}
