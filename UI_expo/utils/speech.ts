import { Platform } from 'react-native';
import * as Speech from 'expo-speech';

export interface SpeakOptions {
  rate?: number;
  pitch?: number;
  language?: string;
}

export function stopSpeaking(): void {
  if (Platform.OS === 'web' && typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // Ignore synthesis cancel errors
    }
  }
  try {
    void Speech.stop();
  } catch {
    // Ignore native stop errors
  }
}

export function speakText(text: string, options: SpeakOptions = {}): void {
  const clean = text.trim();
  if (!clean) return;

  const rate = options.rate ?? 0.96;
  const pitch = options.pitch ?? 1.0;
  const language = options.language ?? 'en-US';

  if (
    Platform.OS === 'web' &&
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    typeof window.SpeechSynthesisUtterance !== 'undefined'
  ) {
    try {
      window.speechSynthesis.cancel();
      const utterance = new window.SpeechSynthesisUtterance(clean);
      utterance.lang = language;
      utterance.rate = rate;
      utterance.pitch = pitch;
      window.speechSynthesis.speak(utterance);
      return;
    } catch {
      // Fall back to expo-speech
    }
  }

  Speech.stop();
  Speech.speak(clean, {
    language,
    rate,
    pitch,
  });
}
