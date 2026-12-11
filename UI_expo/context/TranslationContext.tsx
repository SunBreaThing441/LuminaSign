import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { Translation } from '@/components/TranslationHistory';
import { useAuth } from '@/context/AuthContext';
import { apiClient } from '@/services/apiClient';

interface TranslationContextType {
  translations: Translation[];
  addTranslation: (text: string, source?: string, sessionId?: string) => void;
  clearHistory: () => void;
  refreshTranslations: () => Promise<void>;
  currentTranslation: string;
  setCurrentTranslation: React.Dispatch<React.SetStateAction<string>>;
}

const TranslationContext = createContext<TranslationContextType | undefined>(undefined);

export function TranslationProvider({ children }: { children: React.ReactNode }) {
  const { isAuthenticated } = useAuth();
  const [translations, setTranslations] = useState<Translation[]>([]);
  const [currentTranslation, setCurrentTranslation] = useState<string>('');

  const refreshTranslations = useCallback(async () => {
    try {
      const records = await apiClient.fetchTranslations();
      setTranslations(
        records.map((item) => ({
          id: item.id,
          text: item.text,
          source: item.source,
          timestamp: new Date(item.timestamp),
        }))
      );
    } catch (error) {
      console.warn('Could not load translations from backend:', error);
    }
  }, []);

  useEffect(() => {
    if (!isAuthenticated) {
      setTranslations([]);
      setCurrentTranslation('');
      return;
    }
    void refreshTranslations();
  }, [isAuthenticated, refreshTranslations]);

  const addTranslation = (text: string, source: string = 'camera', sessionId?: string) => {
    const tempId = Date.now().toString();
    const newTranslation: Translation = {
      id: tempId,
      text,
      source,
      timestamp: new Date(),
    };
    setTranslations((prev) => [newTranslation, ...prev]);

    apiClient
      .saveTranslation({ text, source, session_id: sessionId ?? null })
      .then((saved) => {
        setTranslations((prev) =>
          prev.map((item) =>
            item.id === tempId
              ? {
                  id: saved.id,
                  text: saved.text,
                  source: saved.source,
                  timestamp: new Date(saved.timestamp),
                }
              : item
          )
        );
      })
      .catch((error) => {
        console.warn('Could not persist translation to backend:', error);
      });
  };

  const clearHistory = () => {
    setTranslations([]);
    apiClient.clearTranslations().catch((error) => {
      console.warn('Could not clear translations on backend:', error);
    });
  };

  return (
    <TranslationContext.Provider
      value={{
        translations,
        addTranslation,
        clearHistory,
        refreshTranslations,
        currentTranslation,
        setCurrentTranslation,
      }}
    >
      {children}
    </TranslationContext.Provider>
  );
}

export const useTranslation = () => {
  const context = useContext(TranslationContext);
  if (!context) {
    throw new Error('useTranslation must be used within a TranslationProvider');
  }
  return context;
};
