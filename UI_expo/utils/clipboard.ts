import { Platform, Share } from 'react-native';

export async function copyToClipboard(text: string): Promise<boolean> {
  if (!text) return false;

  if (Platform.OS === 'web' && typeof navigator !== 'undefined') {
    if (navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(text);
        return true;
      } catch {
        // Fallback below
      }
    }

    if (typeof document !== 'undefined') {
      try {
        const textarea = document.createElement('textarea');
        textarea.value = text;
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.focus();
        textarea.select();
        const ok = document.execCommand('copy');
        document.body.removeChild(textarea);
        return ok;
      } catch {
        return false;
      }
    }
  }

  try {
    await Share.share({ message: text });
    return true;
  } catch {
    return false;
  }
}
