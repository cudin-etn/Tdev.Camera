import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import LanguageDetector from 'i18next-browser-languagedetector';

import enTranslation from './locales/en.json';
import viTranslation from './locales/vi.json';

i18n
  .use(LanguageDetector) // Tự động nhận diện ngôn ngữ máy tính
  .use(initReactI18next)
  .init({
    resources: {
      en: { translation: enTranslation },
      vi: { translation: viTranslation },
    },
    fallbackLng: 'en', // Nếu lỗi sẽ lùi về tiếng Anh
    interpolation: {
      escapeValue: false, // React đã chống XSS sẵn
    },
  });

export default i18n;