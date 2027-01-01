const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Nu am putut citi imaginea selectată.'));
      }
    };
    reader.onerror = () => {
      reject(new Error('A apărut o eroare la citirea imaginii.'));
    };
    reader.readAsDataURL(file);
  });
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Imaginea selectată nu poate fi procesată.'));
    img.src = src;
  });
}

/**
 * Validează și redimensionează logo-ul la maximum 400×400 px, apoi îl returnează ca Data URL Base64
 * pentru a păstra stocarea offline (localStorage) compactă.
 */
export async function convertImageFileToDataUrl(
  file: File,
  maxDimension = 400,
): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Te rog selectează o imagine validă (PNG, JPG sau WebP).');
  }

  if (file.size > MAX_IMAGE_BYTES) {
    throw new Error('Imaginea este prea mare. Dimensiunea maximă acceptată este 5 MB.');
  }

  const rawDataUrl = await readFileAsDataUrl(file);
  const img = await loadImage(rawDataUrl);

  const width = img.naturalWidth || img.width;
  const height = img.naturalHeight || img.height;

  if (!width || !height) {
    return rawDataUrl;
  }

  const scale = Math.min(1, maxDimension / Math.max(width, height));
  const targetWidth = Math.max(1, Math.round(width * scale));
  const targetHeight = Math.max(1, Math.round(height * scale));

  const canvas = document.createElement('canvas');
  canvas.width = targetWidth;
  canvas.height = targetHeight;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return rawDataUrl;
  }

  ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

  if (file.type === 'image/png' || file.type === 'image/webp') {
    return canvas.toDataURL('image/png');
  }

  return canvas.toDataURL('image/jpeg', 0.85);
}
