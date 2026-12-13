export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) return '0 B';
  if (bytes === 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  const index = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  const value = bytes / Math.pow(1024, index);
  return `${value >= 100 || index === 0 ? value.toFixed(0) : value.toFixed(2)} ${units[index]}`;
}

export interface FileValidationRule {
  allowedMimeTypes: string[];
  allowedExtensions: string[];
  maxSizeBytes: number;
  label: string;
}

export function validateFile(file: File, rule: FileValidationRule): string | null {
  if (file.size === 0) {
    return `"${file.name}" is empty (0 bytes). Please choose a valid ${rule.label} file.`;
  }

  if (file.size > rule.maxSizeBytes) {
    return `"${file.name}" (${formatBytes(file.size)}) exceeds the ${formatBytes(rule.maxSizeBytes)} limit.`;
  }

  const ext = file.name.includes('.') ? `.${file.name.split('.').pop()?.toLowerCase()}` : '';
  const mimeMatches = rule.allowedMimeTypes.includes(file.type.toLowerCase());
  const extMatches = rule.allowedExtensions.includes(ext);

  if (!mimeMatches && !extMatches) {
    return `"${file.name}" is not a supported ${rule.label} file. Accepted: ${rule.allowedExtensions.join(', ').toUpperCase()}.`;
  }

  return null;
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function downloadUint8Array(bytes: Uint8Array, filename: string, mimeType = 'application/pdf') {
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  const blob = new Blob([copy.buffer], { type: mimeType });
  downloadBlob(blob, filename);
}

export function readImageDimensions(src: string): Promise<{ width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve({ width: img.naturalWidth, height: img.naturalHeight });
    img.onerror = () => reject(new Error('Could not decode image dimensions.'));
    img.src = src;
  });
}

export function stripExtension(filename: string): string {
  const idx = filename.lastIndexOf('.');
  return idx > 0 ? filename.slice(0, idx) : filename;
}
