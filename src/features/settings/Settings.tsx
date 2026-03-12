import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { Globe, Palette, Heart, CheckCircle2 } from 'lucide-react';

const SETTINGS_TABS = [
  { id: 'appearance', icon: Palette, color: '#8b5cf6', translationKey: 'settings.tabs.appearance' }, 
  { id: 'language', icon: Globe, color: '#3b82f6', translationKey: 'settings.tabs.language' },    
  { id: 'donate', icon: Heart, color: '#ec4899', translationKey: 'settings.tabs.donate' }         
];

export default function Settings() {
  // FIX: Gọi t và i18n đúng 1 lần ở đây
  const { t, i18n } = useTranslation();
  
  const [activeTab, setActiveTab] = useState('appearance');
  const [hoverTab, setHoverTab] = useState<string | null>(null);
  const [theme, setTheme] = useState<'light' | 'dark' | 'system'>(
    (localStorage.getItem('theme') as 'light' | 'dark' | 'system') || 'system'
  );

  // Đổi Theme thực tế (Gắn class .dark vào html)
  useEffect(() => {
    const root = document.documentElement;
    const body = document.body;

    const applyTheme = (mode: 'light' | 'dark') => {
      if (mode === 'dark') {
        root.classList.add('dark');
      } else {
        root.classList.remove('dark');
      }

      root.style.colorScheme = mode;
      body.style.colorScheme = mode;
    };

    if (theme === 'system') {
      const media = window.matchMedia('(prefers-color-scheme: dark)');

      applyTheme(media.matches ? 'dark' : 'light');

      const listener = (e: MediaQueryListEvent) => {
        applyTheme(e.matches ? 'dark' : 'light');
      };

      media.addEventListener('change', listener);
      localStorage.setItem('theme', 'system');

      return () => media.removeEventListener('change', listener);
    }

    applyTheme(theme);
    localStorage.setItem('theme', theme);
  }, [theme]);

  return (
    <div className="flex flex-col h-full w-full animation-fade-in">
      <div className="mb-8 pl-2 border-l-4 border-[#8b5cf6]">
        <h2 className="text-3xl font-bold tracking-tighter mb-2 opacity-95">{t('settings.title')}</h2>
        <p className="opacity-60 text-base font-medium">{t('settings.desc')}</p>
      </div>

      {/* TABS NGANG */}
      <div className="flex gap-2 p-1.5 mb-8 bg-white/40 dark:bg-black/20 backdrop-blur-md rounded-2xl w-fit shadow-inner border border-white/10" onMouseLeave={() => setHoverTab(null)}>
        {SETTINGS_TABS.map((tab) => {
          const isActive = activeTab === tab.id;
          const isHovered = hoverTab === tab.id;
          const Icon = tab.icon;

          return (
            <motion.button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              onMouseEnter={() => setHoverTab(tab.id)}
              whileTap={{ scale: 0.95 }}
              className="relative flex items-center gap-2 px-6 py-3 rounded-xl font-bold transition-colors z-10"
              style={{ color: isActive ? tab.color : 'var(--text-primary)' }}
            >
              {isHovered && !isActive && (
                <motion.div layoutId="settings-hover-pill" className="absolute inset-0 rounded-xl bg-black/5 dark:bg-white/5" transition={{ type: 'spring', stiffness: 400, damping: 25 }} />
              )}
              {isActive && (
                <motion.div layoutId="settings-active-pill" className="absolute inset-0 rounded-xl shadow-sm" style={{ backgroundColor: tab.color, opacity: 0.15 }} transition={{ type: 'spring', stiffness: 400, damping: 25 }} />
              )}
              <motion.div animate={{ y: isHovered ? -2 : 0, filter: isHovered ? `drop-shadow(0 0 8px ${tab.color})` : 'none' }}>
                <Icon size={20} style={{ color: tab.color }} className={(isActive || isHovered) ? "opacity-100" : "opacity-60"} />
              </motion.div>
              <span className={`z-10 ${(isActive || isHovered) ? 'opacity-100' : 'opacity-60'}`}>{t(tab.translationKey)}</span>
            </motion.button>
          );
        })}
      </div>

      {/* NỘI DUNG TABS */}
      <div className="flex-1 p-8 rounded-3xl bg-white/40 dark:bg-black/20 backdrop-blur-md border border-white/20 shadow-lg relative overflow-hidden">
        
        {/* Tab Giao diện */}
        {activeTab === 'appearance' && (
          <div className="animation-fade-in flex flex-col gap-4">
            <h3 className="text-xl font-bold mb-4">{t('settings.appearance.title')}</h3>
            <div className="flex gap-4">
              {(['light', 'dark', 'system'] as const).map((tMode) => (
                <button
                  key={tMode}
                  onClick={() => setTheme(tMode as 'light' | 'dark' | 'system')}
                  className={`flex flex-col items-center gap-3 p-6 rounded-2xl border-2 transition-all w-32 ${theme === tMode ? 'border-[#8b5cf6] bg-[#8b5cf6]/10' : 'border-transparent bg-black/5 dark:bg-white/5 hover:bg-black/10 dark:hover:bg-white/10'}`}
                >
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center ${theme === tMode ? 'bg-[#8b5cf6] text-white' : 'bg-black/10 dark:bg-white/10'}`}>
                    {theme === tMode && <CheckCircle2 size={20} />}
                  </div>
                  <span className="font-bold capitalize">{tMode}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Tab Ngôn ngữ */}
        {activeTab === 'language' && (
          <div className="animation-fade-in flex flex-col gap-4">
            <h3 className="text-xl font-bold mb-4">{t('settings.language.title')}</h3>
            <div className="flex gap-4">
              {['vi', 'en'].map((lng) => (
                <button
                  key={lng}
                  onClick={() => i18n.changeLanguage(lng)}
                  className={`flex flex-col items-center gap-3 p-6 rounded-2xl border-2 transition-all w-32 ${i18n.language === lng ? 'border-[#3b82f6] bg-[#3b82f6]/10' : 'border-transparent bg-black/5 dark:bg-white/5 hover:bg-black/10 dark:hover:bg-white/10'}`}
                >
                  <div className={`w-12 h-8 rounded shadow-sm overflow-hidden border border-black/10 ${i18n.language === lng ? 'ring-2 ring-offset-2 ring-[#3b82f6]' : ''}`}>
                     <img src={`https://flagcdn.com/w40/${lng === 'en' ? 'us' : 'vn'}.png`} alt={lng} className="w-full h-full object-cover" />
                  </div>
                  <span className="font-bold uppercase">{lng}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Tab Donate */}
        {activeTab === 'donate' && (
          <div className="animation-fade-in flex flex-col items-center justify-center h-full text-center">
             <div className="w-24 h-24 bg-gradient-to-br from-pink-400 to-rose-600 rounded-3xl flex items-center justify-center text-white mb-6 shadow-xl shadow-pink-500/30 transform rotate-12">
               <Heart size={48} className="animate-pulse" />
             </div>
             <h3 className="text-2xl font-bold mb-2">{t('settings.donate.title')}</h3>
             <p className="opacity-70 max-w-md mb-8">{t('settings.donate.desc')}</p>
             <button className="px-8 py-4 bg-gradient-to-r from-pink-500 to-rose-500 text-white rounded-xl font-bold shadow-lg hover:shadow-pink-500/50 hover:scale-105 transition-all">
               {t('settings.donate.btn')}
             </button>
          </div>
        )}
      </div>
    </div>
  );
}