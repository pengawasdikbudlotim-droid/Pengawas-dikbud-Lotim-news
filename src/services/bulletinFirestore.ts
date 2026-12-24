import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  auth,
  BOOTSTRAPPED_ADMIN_EMAIL,
  db,
  handleFirestoreError,
  OperationType,
} from '../lib/firebase';
import {
  Article,
  CategorySlug,
  ClinicQuestion,
  GalleryItem,
  RegulationDoc,
  TeachingResource,
  TeachingResourceFormat,
  TeachingResourceLevel,
  TeachingResourceSemester,
  TeachingResourceType,
} from '../types/bulletin';
import {
  formatFullIndonesianDate,
  formatTimestampToIndonesian,
  getTodayIsoDate,
} from '../utils/dateFormat';

export interface SubmissionRecord {
  id: string;
  title: string;
  excerpt: string;
  category: CategorySlug;
  subcategory?: string;
  image: string;
  authorName: string;
  authorRole: string;
  authorRegion: string;
  paragraphs: string[];
  date?: string;
  isoDate?: string;
  submittedAtLabel?: string;
  status: 'pending' | 'approved' | 'rejected';
  submitterUid: string;
}

export interface AdminRecord {
  uid: string;
  email: string;
  name: string;
  role: 'super_admin' | 'editor';
}

function safeId(prefix: string): string {
  const clean = `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  return clean.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 120);
}

function clamp(str: string, max: number): string {
  return str.trim().slice(0, max);
}

export async function checkIsAdminUser(): Promise<boolean> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) return false;
  if (user.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase()) {
    return true;
  }
  const path = `admins/${user.uid}`;
  try {
    const snap = await getDoc(doc(db, 'admins', user.uid));
    return snap.exists();
  } catch {
    return false;
  }
}

function mapArticleDoc(id: string, data: Record<string, unknown>): Article {
  return {
    id,
    title: String(data.title || ''),
    excerpt: String(data.excerpt || ''),
    category: data.category as CategorySlug,
    subcategory: String(data.subcategory || 'Berita Dinas'),
    date: String(data.date || ''),
    isoDate: String(data.isoDate || '2025-05-27'),
    readTime: String(data.readTime || '4 menit baca'),
    image: String(data.image || ''),
    author: {
      name: String(data.authorName || 'Redaksi Lentera Edu Lotim'),
      role: String(data.authorRole || 'Pengawas Sekolah'),
      region: String(data.authorRegion || 'Kabupaten Lombok Timur'),
    },
    featured: Boolean(data.featured),
    isLatest: Boolean(data.isLatest),
    views: typeof data.views === 'number' ? data.views : 0,
    pullQuote: typeof data.pullQuote === 'string' && data.pullQuote ? data.pullQuote : undefined,
    paragraphs: Array.isArray(data.paragraphs) ? data.paragraphs.map((p) => String(p)) : [],
    keyTakeaways: Array.isArray(data.keyTakeaways)
      ? data.keyTakeaways.map((k) => String(k))
      : undefined,
  };
}

export async function fetchPublishedArticles(): Promise<Article[]> {
  const path = 'articles';
  try {
    const q = query(collection(db, path), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => mapArticleDoc(d.id, d.data()));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchArticleById(articleId: string): Promise<Article | null> {
  const cleanId = articleId.trim();
  if (!/^[a-zA-Z0-9_-]{1,128}$/.test(cleanId)) return null;
  const path = `articles/${cleanId}`;
  try {
    const snap = await getDoc(doc(db, 'articles', cleanId));
    if (!snap.exists()) return null;
    return mapArticleDoc(snap.id, snap.data());
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveArticleToCloud(
  article: Article,
  isNew: boolean,
  forceSet: boolean = false
): Promise<string> {
  const user = auth.currentUser;
  if (!user) throw new Error('Silakan masuk sebagai admin terlebih dahulu.');
  const id = isNew && !forceSet ? safeId('art') : article.id.replace(/[^a-zA-Z0-9_-]/g, '');
  const path = `articles/${id}`;

  const basePayload = {
    title: clamp(article.title, 220),
    excerpt: clamp(article.excerpt || article.paragraphs[0] || article.title, 600),
    category: article.category,
    subcategory: clamp(article.subcategory || 'Berita Dinas', 80),
    date: clamp(article.date, 40),
    isoDate: /^\d{4}-\d{2}-\d{2}$/.test(article.isoDate)
      ? article.isoDate
      : new Date().toISOString().slice(0, 10),
    readTime: clamp(article.readTime || '4 menit baca', 32),
    image: clamp(article.image || '', 500000),
    authorName: clamp(article.author.name || 'Pengawas DIKBUD Lotim', 120),
    authorRole: clamp(article.author.role || 'Pengawas Sekolah', 120),
    authorRegion: clamp(article.author.region || 'Kabupaten Lombok Timur', 120),
    featured: Boolean(article.featured),
    isLatest: Boolean(article.isLatest),
    views: Math.max(0, Number(article.views) || 0),
    paragraphs: article.paragraphs.map((p) => clamp(p, 4000)).filter(Boolean).slice(0, 40),
    updatedAt: serverTimestamp(),
  };

  const optionalPayload: Record<string, unknown> = {};
  if (article.pullQuote !== undefined && article.pullQuote.trim()) {
    optionalPayload.pullQuote = clamp(article.pullQuote, 500);
  }
  if (article.keyTakeaways && article.keyTakeaways.length > 0) {
    optionalPayload.keyTakeaways = article.keyTakeaways
      .map((k) => clamp(k, 300))
      .filter(Boolean)
      .slice(0, 10);
  }

  try {
    if (isNew || forceSet) {
      await setDoc(doc(db, 'articles', id), {
        ...basePayload,
        ...optionalPayload,
        authorUid: user.uid,
        createdAt: serverTimestamp(),
      });
    } else {
      await updateDoc(doc(db, 'articles', id), {
        ...basePayload,
        ...optionalPayload,
      });
    }
    return id;
  } catch (error) {
    handleFirestoreError(error, isNew || forceSet ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function deleteArticleFromCloud(articleId: string): Promise<void> {
  const path = `articles/${articleId}`;
  try {
    await deleteDoc(doc(db, 'articles', articleId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchClinicQuestionsFromCloud(isAdmin: boolean): Promise<ClinicQuestion[]> {
  const path = 'clinicQuestions';
  try {
    const q = isAdmin
      ? query(collection(db, path), limit(50))
      : query(collection(db, path), where('status', '==', 'Terjawab'), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        question: String(data.question || ''),
        asker: String(data.asker || ''),
        school: String(data.school || ''),
        topic: String(data.topic || 'Kurikulum'),
        date: String(data.date || ''),
        status: data.status === 'Terjawab' ? 'Terjawab' : 'Menunggu Tanggapan',
        answer: typeof data.answer === 'string' && data.answer ? data.answer : undefined,
        responder: typeof data.responder === 'string' && data.responder ? data.responder : undefined,
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createClinicQuestionInCloud(
  input: Pick<ClinicQuestion, 'question' | 'asker' | 'school' | 'topic' | 'date'>
): Promise<string> {
  const user = auth.currentUser;
  if (!user) throw new Error('Silakan masuk dengan Google terlebih dahulu untuk mengirim pertanyaan.');
  const id = safeId('cq');
  const path = `clinicQuestions/${id}`;
  try {
    await setDoc(doc(db, 'clinicQuestions', id), {
      question: clamp(input.question, 1000),
      asker: clamp(input.asker, 120),
      school: clamp(input.school || 'Satuan Pendidikan Lotim', 160),
      topic: clamp(input.topic || 'Kurikulum', 80),
      date: clamp(input.date, 40),
      status: 'Menunggu Tanggapan',
      authorUid: user.uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function answerClinicQuestionInCloud(
  questionId: string,
  answer: string,
  responder: string
): Promise<void> {
  const path = `clinicQuestions/${questionId}`;
  try {
    await updateDoc(doc(db, 'clinicQuestions', questionId), {
      status: 'Terjawab',
      answer: clamp(answer, 2000),
      responder: clamp(responder || 'Pengawas DIKBUD Lombok Timur', 160),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteClinicQuestionFromCloud(questionId: string): Promise<void> {
  const path = `clinicQuestions/${questionId}`;
  try {
    await deleteDoc(doc(db, 'clinicQuestions', questionId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function createSubmissionInCloud(input: {
  title: string;
  excerpt: string;
  category: CategorySlug;
  subcategory?: string;
  image: string;
  authorName: string;
  authorRole: string;
  authorRegion: string;
  paragraphs: string[];
  date?: string;
  isoDate?: string;
}): Promise<string> {
  const user = auth.currentUser;
  if (!user) throw new Error('Silakan masuk dengan Google terlebih dahulu untuk mengirim naskah.');
  const id = safeId('sub');
  const path = `submissions/${id}`;
  const validIso =
    input.isoDate && /^\d{4}-\d{2}-\d{2}$/.test(input.isoDate)
      ? input.isoDate
      : getTodayIsoDate();
  const formattedDate = clamp(input.date || formatFullIndonesianDate(validIso), 40);
  const cleanSubcategory = input.subcategory ? clamp(input.subcategory, 80) : '';
  try {
    await setDoc(doc(db, 'submissions', id), {
      title: clamp(input.title, 220),
      excerpt: clamp(input.excerpt || input.paragraphs[0] || input.title, 600),
      category: input.category,
      ...(cleanSubcategory ? { subcategory: cleanSubcategory } : {}),
      image: clamp(input.image || '', 500000),
      authorName: clamp(input.authorName, 120),
      authorRole: clamp(input.authorRole || 'Kontributor Pendidikan', 120),
      authorRegion: clamp(input.authorRegion || 'Kabupaten Lombok Timur', 120),
      date: formattedDate,
      isoDate: validIso,
      paragraphs: input.paragraphs.map((p) => clamp(p, 4000)).filter(Boolean).slice(0, 40),
      status: 'pending',
      submitterUid: user.uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fetchSubmissionsForAdmin(): Promise<SubmissionRecord[]> {
  const path = 'submissions';
  try {
    const q = query(collection(db, path), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      const isoDate =
        typeof data.isoDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(data.isoDate)
          ? data.isoDate
          : undefined;
      return {
        id: d.id,
        title: String(data.title || ''),
        excerpt: String(data.excerpt || ''),
        category: data.category as CategorySlug,
        subcategory:
          typeof data.subcategory === 'string' && data.subcategory.trim()
            ? data.subcategory.trim()
            : undefined,
        image: String(data.image || ''),
        authorName: String(data.authorName || ''),
        authorRole: String(data.authorRole || 'Kontributor'),
        authorRegion: String(data.authorRegion || 'Lombok Timur'),
        paragraphs: Array.isArray(data.paragraphs) ? data.paragraphs.map(String) : [],
        date:
          typeof data.date === 'string' && data.date
            ? data.date
            : isoDate
              ? formatFullIndonesianDate(isoDate)
              : undefined,
        isoDate,
        submittedAtLabel: formatTimestampToIndonesian(data.createdAt),
        status:
          data.status === 'approved' || data.status === 'rejected'
            ? data.status
            : 'pending',
        submitterUid: String(data.submitterUid || ''),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function updateSubmissionStatusInCloud(
  submissionId: string,
  status: 'pending' | 'approved' | 'rejected'
): Promise<void> {
  const path = `submissions/${submissionId}`;
  try {
    await updateDoc(doc(db, 'submissions', submissionId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteSubmissionFromCloud(submissionId: string): Promise<void> {
  const path = `submissions/${submissionId}`;
  try {
    await deleteDoc(doc(db, 'submissions', submissionId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchGalleryFromCloud(): Promise<GalleryItem[]> {
  const path = 'gallery';
  try {
    const q = query(collection(db, path), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        title: String(data.title || ''),
        location: String(data.location || ''),
        date: String(data.date || ''),
        category: String(data.category || 'Kegiatan Sekolah'),
        image: String(data.image || ''),
        caption: String(data.caption || ''),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function addGalleryToCloud(item: Omit<GalleryItem, 'id'>): Promise<string> {
  const user = auth.currentUser;
  if (!user) throw new Error('Silakan masuk sebagai admin terlebih dahulu.');
  const id = safeId('gal');
  const path = `gallery/${id}`;
  try {
    await setDoc(doc(db, 'gallery', id), {
      title: clamp(item.title, 160),
      location: clamp(item.location, 160),
      date: clamp(item.date, 40),
      category: clamp(item.category, 60),
      image: clamp(item.image || '', 500000),
      caption: clamp(item.caption, 600),
      authorUid: user.uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteGalleryFromCloud(itemId: string): Promise<void> {
  const path = `gallery/${itemId}`;
  try {
    await deleteDoc(doc(db, 'gallery', itemId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchRegulationsFromCloud(): Promise<RegulationDoc[]> {
  const path = 'regulations';
  try {
    const q = query(collection(db, path), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        code: String(data.code || ''),
        title: String(data.title || ''),
        category: data.category as RegulationDoc['category'],
        year: String(data.year || '2025'),
        size: String(data.size || '1,0 MB'),
        summary: String(data.summary || ''),
        highlights: Array.isArray(data.highlights) ? data.highlights.map(String) : [],
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function addRegulationToCloud(docItem: Omit<RegulationDoc, 'id'>): Promise<string> {
  const user = auth.currentUser;
  if (!user) throw new Error('Silakan masuk sebagai admin terlebih dahulu.');
  const id = safeId('reg');
  const path = `regulations/${id}`;
  try {
    await setDoc(doc(db, 'regulations', id), {
      code: clamp(docItem.code, 100),
      title: clamp(docItem.title, 220),
      category: docItem.category,
      year: /^\d{4}$/.test(docItem.year) ? docItem.year : '2025',
      size: clamp(docItem.size || '1,0 MB', 24),
      summary: clamp(docItem.summary, 800),
      highlights: docItem.highlights.map((h) => clamp(h, 240)).filter(Boolean).slice(0, 10),
      authorUid: user.uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteRegulationFromCloud(docId: string): Promise<void> {
  const path = `regulations/${docId}`;
  try {
    await deleteDoc(doc(db, 'regulations', docId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchAdminsList(): Promise<AdminRecord[]> {
  const path = 'admins';
  try {
    const snap = await getDocs(query(collection(db, path), limit(25)));
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        uid: d.id,
        email: String(data.email || ''),
        name: String(data.name || ''),
        role: data.role === 'super_admin' ? 'super_admin' : 'editor',
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function addAdminToCloud(record: AdminRecord): Promise<void> {
  const uid = record.uid.trim().replace(/[^a-zA-Z0-9_-]/g, '');
  const path = `admins/${uid}`;
  try {
    await setDoc(doc(db, 'admins', uid), {
      uid,
      email: clamp(record.email, 200),
      name: clamp(record.name, 120),
      role: record.role,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function removeAdminFromCloud(uid: string): Promise<void> {
  const path = `admins/${uid}`;
  try {
    await deleteDoc(doc(db, 'admins', uid));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export interface BulletinState {
  hiddenArticleIds: string[];
  hiddenGalleryIds: string[];
  hiddenRegulationIds: string[];
  hiddenClinicIds: string[];
}

export const EMPTY_BULLETIN_STATE: BulletinState = {
  hiddenArticleIds: [],
  hiddenGalleryIds: [],
  hiddenRegulationIds: [],
  hiddenClinicIds: [],
};

export async function fetchBulletinState(): Promise<BulletinState> {
  const path = 'settings/bulletinState';
  try {
    const snap = await getDoc(doc(db, 'settings', 'bulletinState'));
    if (!snap.exists()) return EMPTY_BULLETIN_STATE;
    const data = snap.data();
    return {
      hiddenArticleIds: Array.isArray(data.hiddenArticleIds)
        ? data.hiddenArticleIds.map(String)
        : [],
      hiddenGalleryIds: Array.isArray(data.hiddenGalleryIds)
        ? data.hiddenGalleryIds.map(String)
        : [],
      hiddenRegulationIds: Array.isArray(data.hiddenRegulationIds)
        ? data.hiddenRegulationIds.map(String)
        : [],
      hiddenClinicIds: Array.isArray(data.hiddenClinicIds)
        ? data.hiddenClinicIds.map(String)
        : [],
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveBulletinState(next: BulletinState): Promise<void> {
  const path = 'settings/bulletinState';
  try {
    await setDoc(doc(db, 'settings', 'bulletinState'), {
      hiddenArticleIds: Array.from(new Set(next.hiddenArticleIds)).slice(0, 100),
      hiddenGalleryIds: Array.from(new Set(next.hiddenGalleryIds)).slice(0, 100),
      hiddenRegulationIds: Array.from(new Set(next.hiddenRegulationIds)).slice(0, 100),
      hiddenClinicIds: Array.from(new Set(next.hiddenClinicIds)).slice(0, 100),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

const MAX_RESOURCE_BYTES = 10 * 1024 * 1024; // 10 MB
const CHUNK_BYTE_SIZE = 600_000; // ~586 KB binary -> ~800 KB base64 (< 1 MB Firestore limit)

function uint8ArrayToBase64(bytes: Uint8Array): string {
  let binary = '';
  const step = 0x8000;
  for (let i = 0; i < bytes.length; i += step) {
    binary += String.fromCharCode(...bytes.subarray(i, i + step));
  }
  return btoa(binary);
}

function base64ToUint8Array(base64: string): Uint8Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export async function fetchTeachingResourcesFromCloud(): Promise<TeachingResource[]> {
  const path = 'teachingResources';
  try {
    const q = query(collection(db, path), limit(200));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      const isoDate =
        typeof data.isoDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(data.isoDate)
          ? data.isoDate
          : getTodayIsoDate();
      return {
        id: d.id,
        title: String(data.title || ''),
        subject: String(data.subject || 'Bahasa Indonesia'),
        resourceType: (data.resourceType || 'Modul Ajar') as TeachingResourceType,
        level: (data.level || 'SD / MI') as TeachingResourceLevel,
        grade: String(data.grade || 'Semua Kelas'),
        semester:
          typeof data.semester === 'string' && data.semester
            ? (data.semester as TeachingResourceSemester)
            : undefined,
        fileFormat: (data.fileFormat || 'PDF') as TeachingResourceFormat,
        fileSize: String(data.fileSize || 'Cloud'),
        storageType: data.storageType === 'firestore' ? 'firestore' : 'link',
        fileName: typeof data.fileName === 'string' && data.fileName ? data.fileName : undefined,
        mimeType: typeof data.mimeType === 'string' && data.mimeType ? data.mimeType : undefined,
        totalChunks: typeof data.totalChunks === 'number' ? data.totalChunks : undefined,
        downloadUrl:
          typeof data.downloadUrl === 'string' && data.downloadUrl ? data.downloadUrl : undefined,
        previewUrl:
          typeof data.previewUrl === 'string' && data.previewUrl ? data.previewUrl : undefined,
        driveFileId:
          typeof data.driveFileId === 'string' && data.driveFileId ? data.driveFileId : undefined,
        description:
          typeof data.description === 'string' && data.description ? data.description : undefined,
        contributor:
          typeof data.contributor === 'string' && data.contributor ? data.contributor : undefined,
        date: typeof data.date === 'string' && data.date ? data.date : undefined,
        isoDate,
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveTeachingResourceToCloud(
  item: Omit<TeachingResource, 'id'> & { id?: string },
  isNew: boolean
): Promise<string> {
  const user = auth.currentUser;
  if (!user) throw new Error('Silakan masuk sebagai admin terlebih dahulu.');
  const id = isNew || !item.id ? safeId('prk') : item.id.replace(/[^a-zA-Z0-9_-]/g, '');
  const path = `teachingResources/${id}`;
  const validIso = /^\d{4}-\d{2}-\d{2}$/.test(item.isoDate) ? item.isoDate : getTodayIsoDate();

  const isFirestoreFile = item.storageType === 'firestore';
  const cleanUrl = item.downloadUrl ? clamp(item.downloadUrl, 800) : '';
  if (!isFirestoreFile && !/^https:\/\/.+/i.test(cleanUrl)) {
    throw new Error('Link unduhan harus diawali https://');
  }

  const basePayload: Record<string, unknown> = {
    title: clamp(item.title, 220),
    subject: clamp(item.subject, 80),
    resourceType: item.resourceType,
    level: item.level,
    grade: clamp(item.grade || 'Semua Kelas', 60),
    fileFormat: item.fileFormat,
    fileSize: clamp(item.fileSize || 'Cloud', 40),
    storageType: isFirestoreFile ? 'firestore' : 'link',
    isoDate: validIso,
    updatedAt: serverTimestamp(),
  };

  if (cleanUrl && /^https:\/\/.+/i.test(cleanUrl)) {
    basePayload.downloadUrl = cleanUrl;
  }
  if (item.previewUrl && /^https:\/\/.+/i.test(item.previewUrl.trim())) {
    basePayload.previewUrl = clamp(item.previewUrl, 800);
  }
  if (item.driveFileId && item.driveFileId.trim()) {
    basePayload.driveFileId = clamp(item.driveFileId, 160);
  }
  if (item.fileName && item.fileName.trim()) {
    basePayload.fileName = clamp(item.fileName, 200);
  }
  if (item.mimeType && item.mimeType.trim()) {
    basePayload.mimeType = clamp(item.mimeType, 140);
  }
  if (typeof item.totalChunks === 'number' && item.totalChunks >= 1) {
    basePayload.totalChunks = item.totalChunks;
  }

  try {
    if (isNew || !item.id) {
      await setDoc(doc(db, 'teachingResources', id), {
        ...basePayload,
        authorUid: user.uid,
        createdAt: serverTimestamp(),
      });
    } else {
      await updateDoc(doc(db, 'teachingResources', id), basePayload);
    }
    return id;
  } catch (error) {
    handleFirestoreError(
      error,
      isNew || !item.id ? OperationType.CREATE : OperationType.UPDATE,
      path
    );
  }
}

export async function uploadTeachingResourceFileToCloud(
  file: File,
  metadata: {
    title: string;
    subject: string;
    resourceType: TeachingResourceType;
    level: TeachingResourceLevel;
    grade: string;
    fileFormat: TeachingResourceFormat;
    fileSize: string;
    isoDate: string;
  },
  onProgress?: (uploadedChunks: number, totalChunks: number) => void
): Promise<string> {
  const user = auth.currentUser;
  if (!user) throw new Error('Silakan masuk sebagai admin terlebih dahulu.');
  if (file.size <= 0) throw new Error('File yang dipilih kosong.');
  if (file.size > MAX_RESOURCE_BYTES) {
    throw new Error('Ukuran file melebihi batas maksimal 10 MB.');
  }

  const id = safeId('prk');
  const buf = new Uint8Array(await file.arrayBuffer());
  const totalChunks = Math.ceil(buf.byteLength / CHUNK_BYTE_SIZE);
  const validIso = /^\d{4}-\d{2}-\d{2}$/.test(metadata.isoDate)
    ? metadata.isoDate
    : getTodayIsoDate();

  try {
    // 1. Create parent metadata document first
    await setDoc(doc(db, 'teachingResources', id), {
      title: clamp(metadata.title, 220),
      subject: clamp(metadata.subject, 80),
      resourceType: metadata.resourceType,
      level: metadata.level,
      grade: clamp(metadata.grade || 'Semua Kelas', 60),
      fileFormat: metadata.fileFormat,
      fileSize: clamp(metadata.fileSize || 'Cloud', 40),
      storageType: 'firestore',
      fileName: clamp(file.name, 200),
      mimeType: clamp(file.type || 'application/octet-stream', 140),
      totalChunks,
      isoDate: validIso,
      authorUid: user.uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    // 2. Upload binary chunks sequentially with progress feedback
    for (let i = 0; i < totalChunks; i++) {
      const start = i * CHUNK_BYTE_SIZE;
      const end = Math.min(start + CHUNK_BYTE_SIZE, buf.byteLength);
      const base64Data = uint8ArrayToBase64(buf.subarray(start, end));
      await setDoc(doc(db, 'teachingResources', id, 'chunks', String(i)), {
        index: i,
        data: base64Data,
        createdAt: serverTimestamp(),
      });
      onProgress?.(i + 1, totalChunks);
    }

    return id;
  } catch (error) {
    // Best-effort cleanup if upload fails partway through
    try {
      for (let i = 0; i < totalChunks; i++) {
        await deleteDoc(doc(db, 'teachingResources', id, 'chunks', String(i))).catch(() => undefined);
      }
      await deleteDoc(doc(db, 'teachingResources', id)).catch(() => undefined);
    } catch {
      // ignore cleanup error
    }
    handleFirestoreError(error, OperationType.CREATE, `teachingResources/${id}`);
  }
}

export async function downloadFirestoreResourceFile(resource: TeachingResource): Promise<void> {
  const path = `teachingResources/${resource.id}/chunks`;
  try {
    const snap = await getDocs(collection(db, 'teachingResources', resource.id, 'chunks'));
    if (snap.empty) {
      throw new Error('Data file tidak ditemukan di penyimpanan cloud.');
    }
    const ordered = snap.docs
      .map((d) => ({
        index: Number(d.data().index ?? d.id),
        data: String(d.data().data || ''),
      }))
      .sort((a, b) => a.index - b.index);

    const arrays = ordered.map((c) => base64ToUint8Array(c.data));
    const blob = new Blob(arrays as BlobPart[], {
      type: resource.mimeType || 'application/octet-stream',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = resource.fileName || `${resource.title}.${resource.fileFormat.toLowerCase()}`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 4000);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function deleteTeachingResourceFromCloud(
  resourceId: string,
  totalChunks?: number
): Promise<void> {
  const path = `teachingResources/${resourceId}`;
  try {
    if (totalChunks && totalChunks > 0) {
      const deletions: Promise<void>[] = [];
      for (let i = 0; i < totalChunks; i++) {
        deletions.push(deleteDoc(doc(db, 'teachingResources', resourceId, 'chunks', String(i))));
      }
      await Promise.allSettled(deletions);
    }
    await deleteDoc(doc(db, 'teachingResources', resourceId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
