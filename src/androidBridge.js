import { Capacitor } from '@capacitor/core';
import { Filesystem, Directory, Encoding } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';

export const isNativePlatform = () => Capacitor.isNativePlatform();

function bytesToBase64(bytes) {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 32768) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 32768));
  }
  return btoa(binary);
}

function triggerBrowserDownload(filename, content, mimeType) {
  const blob =
    content instanceof Uint8Array
      ? new Blob([content], { type: mimeType })
      : new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

/**
 * Save or share a UTF-8 text file (.casefolio, .json, .txt, .md).
 * On Android/iOS via Capacitor, writes to Cache and opens the native Share sheet.
 * On web, triggers a standard browser file download.
 */
export async function exportTextFile(filename, text, mimeType = 'application/octet-stream') {
  if (!isNativePlatform()) {
    triggerBrowserDownload(filename, text, mimeType);
    return { method: 'download', filename };
  }

  const result = await Filesystem.writeFile({
    path: filename,
    data: text,
    directory: Directory.Cache,
    encoding: Encoding.UTF8,
    recursive: true
  });

  await Share.share({
    title: filename,
    text: `Casefolio export: ${filename}`,
    url: result.uri,
    dialogTitle: 'Save or share Casefolio file'
  });

  return { method: 'share', uri: result.uri, filename };
}

/**
 * Save or share a binary attachment (Uint8Array).
 */
export async function exportBinaryFile(filename, bytes, mimeType = 'application/octet-stream') {
  if (!isNativePlatform()) {
    triggerBrowserDownload(filename, bytes, mimeType);
    return { method: 'download', filename };
  }

  const result = await Filesystem.writeFile({
    path: filename,
    data: bytesToBase64(bytes),
    directory: Directory.Cache,
    recursive: true
  });

  await Share.share({
    title: filename,
    url: result.uri,
    dialogTitle: 'Save or share attachment'
  });

  return { method: 'share', uri: result.uri, filename };
}
