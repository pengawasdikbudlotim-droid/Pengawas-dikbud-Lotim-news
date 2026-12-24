const MAX_INPUT_IMAGE_BYTES = 10 * 1024 * 1024; // 10 MB source limit
const MAX_DATA_URL_LENGTH = 420_000; // safely below 500 KB Firestore rule cap

function loadImageFromBlob(blob: Blob): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('File gambar tidak dapat dibaca. Gunakan format JPG, PNG, atau WebP.'));
    };
    img.src = objectUrl;
  });
}

export async function compressImageToDataUrl(fileOrBlob: Blob): Promise<string> {
  if (fileOrBlob.size <= 0) {
    throw new Error('File gambar kosong.');
  }
  if (fileOrBlob.size > MAX_INPUT_IMAGE_BYTES) {
    throw new Error('Ukuran gambar terlalu besar (maksimal 10 MB).');
  }

  const img = await loadImageFromBlob(fileOrBlob);
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Browser tidak mendukung pemrosesan gambar.');
  }

  let targetWidth = Math.min(1200, img.naturalWidth || 1200);
  const aspectRatio = img.naturalWidth > 0 ? img.naturalHeight / img.naturalWidth : 9 / 16;

  const qualitySteps = [0.82, 0.72, 0.62, 0.52, 0.42];
  for (let pass = 0; pass < 3; pass++) {
    const width = Math.max(320, Math.round(targetWidth));
    const height = Math.max(180, Math.round(width * aspectRatio));
    canvas.width = width;
    canvas.height = height;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(img, 0, 0, width, height);

    for (const q of qualitySteps) {
      const dataUrl = canvas.toDataURL('image/jpeg', q);
      if (dataUrl.length <= MAX_DATA_URL_LENGTH) {
        return dataUrl;
      }
    }

    targetWidth *= 0.75;
  }

  throw new Error('Gambar terlalu kompleks untuk dikompresi. Coba pilih gambar yang lebih kecil.');
}
