import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { Globe, Palette, Heart, CheckCircle2, MonitorSmartphone, Moon, Sun } from 'lucide-react';

export default function Settings() {
  const { t, i18n } = useTranslation();
  const [activeTab, setActiveTab] = useState('appearance');
  const [theme, setTheme] = useState<'light' | 'dark' | 'system'>(
    (localStorage.getItem('theme') as 'light' | 'dark' | 'system') || 'system'
  );

  // LOGIC ĐỔI THEME THẬT CỦA USER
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

  // Cấu hình Tabs
  const tabs = [
    { id: 'appearance', icon: Palette, color: '#8b5cf6', label: t('settings.tabs.appearance') }, 
    { id: 'language', icon: Globe, color: '#3b82f6', label: t('settings.tabs.language') },    
    { id: 'donate', icon: Heart, color: '#ec4899', label: t('settings.tabs.donate') }
  ];

  return (
    <div className="flex flex-col h-full w-full animation-fade-in">
      <div className="mb-6 pl-2 border-l-4 border-[#8b5cf6]">
        <h2 className="text-3xl font-bold tracking-tighter mb-1 opacity-95">{t('settings.title')}</h2>
        <p className="opacity-60 text-sm font-medium">{t('settings.desc')}</p>
      </div>

      {/* Thẻ Card duy nhất bao trọn Tab và Nội dung, fix cứng height 420px cho gọn */}
      <div className="flex w-full h-[420px] bg-white/40 dark:bg-black/20 backdrop-blur-md rounded-3xl shadow-lg border border-white/20 dark:border-white/10 overflow-hidden">
        
        {/* Cột Trái: Chứa các Tab */}
        <div className="w-1/3 p-4 bg-black/5 dark:bg-white/5 border-r border-black/5 dark:border-white/5 flex flex-col gap-2">
          {tabs.map((tab) => {
            const isActive = activeTab === tab.id;
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`group relative flex items-center gap-3 p-3 rounded-2xl transition-all duration-300 font-bold overflow-hidden ${
                  isActive
                    ? 'text-white shadow-md'
                    : 'text-gray-600 dark:text-gray-300 hover:bg-black/10 dark:hover:bg-white/10'
                }`}
              >
                {/* Hiệu ứng nền khi Active */}
                {isActive && (
                  <motion.div 
                    layoutId="active-tab-bg" 
                    className="absolute inset-0 z-0" 
                    style={{ backgroundColor: tab.color }} 
                    transition={{ type: 'spring', stiffness: 400, damping: 30 }}
                  />
                )}
                <Icon 
                  size={20} 
                  className={`relative z-10 transition-transform duration-300 ${!isActive && 'group-hover:-translate-y-1'}`} 
                  style={{ color: isActive ? '#ffffff' : tab.color }}
                />
                <span className="relative z-10">{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Cột Phải: Chứa Nội dung */}
        <div className="w-2/3 p-8 overflow-y-auto relative">
          <AnimatePresence mode="wait">
            {/* TÍNH NĂNG THỰC: ĐỔI THEME */}
            {activeTab === 'appearance' && (
              <motion.div key="appearance" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="flex flex-col gap-6">
                <h3 className="text-xl font-bold">{t('settings.tabs.appearance')}</h3>
                <div className="grid grid-cols-3 gap-4">
                  {(['light', 'dark', 'system'] as const).map((tMode) => {
                    const icons = { light: Sun, dark: Moon, system: MonitorSmartphone };
                    const ModeIcon = icons[tMode];
                    const isActive = theme === tMode;
                    return (
                      <button
                        key={tMode}
                        onClick={() => setTheme(tMode)}
                        className={`flex flex-col items-center gap-3 p-4 rounded-2xl border-2 transition-all group ${
                          isActive 
                            ? 'border-[#8b5cf6] bg-[#8b5cf6]/10 shadow-[0_0_15px_rgba(139,92,246,0.2)]' 
                            : 'border-transparent bg-black/5 dark:bg-white/5 hover:bg-black/10 dark:hover:bg-white/10'
                        }`}
                      >
                        <div className={`w-12 h-12 rounded-full flex items-center justify-center transition-transform group-hover:scale-110 ${isActive ? 'bg-[#8b5cf6] text-white shadow-lg shadow-purple-500/30' : 'bg-black/10 dark:bg-white/10 text-gray-500 dark:text-gray-400'}`}>
                           <ModeIcon size={24} />
                        </div>
                        <span className="font-bold capitalize">{tMode}</span>
                      </button>
                    )
                  })}
                </div>
              </motion.div>
            )}

            {/* TÍNH NĂNG THỰC: ĐỔI NGÔN NGỮ */}
            {activeTab === 'language' && (
              <motion.div key="language" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="flex flex-col gap-6">
                <h3 className="text-xl font-bold">{t('settings.tabs.language')}</h3>
                <div className="grid grid-cols-2 gap-4">
                  {[{ id: 'vi', label: 'Tiếng Việt', flag: 'vn' }, { id: 'en', label: 'English', flag: 'us' }].map((lng) => {
                    const isActive = i18n.language === lng.id;
                    return (
                      <button
                        key={lng.id}
                        onClick={() => i18n.changeLanguage(lng.id)}
                        className={`flex flex-col items-center gap-4 p-6 rounded-2xl border-2 transition-all group ${
                          isActive 
                            ? 'border-[#3b82f6] bg-[#3b82f6]/10 shadow-[0_0_15px_rgba(59,130,246,0.2)]' 
                            : 'border-transparent bg-black/5 dark:bg-white/5 hover:bg-black/10 dark:hover:bg-white/10'
                        }`}
                      >
                        <div className={`w-16 h-12 rounded-lg shadow-sm overflow-hidden border border-black/10 transition-transform group-hover:scale-105 ${isActive ? 'ring-2 ring-offset-2 ring-[#3b82f6] dark:ring-offset-gray-900' : ''}`}>
                          <img src={`https://flagcdn.com/w80/${lng.flag}.png`} alt={lng.label} className="w-full h-full object-cover" />
                        </div>
                        <span className="font-bold text-lg flex items-center gap-2">
                          {lng.label}
                          {isActive && <CheckCircle2 size={18} className="text-[#3b82f6]" />}
                        </span>
                      </button>
                    )
                  })}
                </div>
              </motion.div>
            )}

            {/* TAB DONATE */}
            {activeTab === 'donate' && (
              <motion.div key="donate" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="flex flex-col items-center justify-center h-full text-center pt-4">
                 <div className="w-20 h-20 bg-gradient-to-br from-pink-400 to-rose-600 rounded-3xl flex items-center justify-center text-white mb-4 shadow-xl shadow-pink-500/30 transform rotate-12">
                   <Heart size={40} className="animate-pulse" />
                 </div>
                 <h3 className="text-2xl font-bold mb-2">{t('settings.donate.title') || 'Ủng hộ dự án'}</h3>
                 <p className="opacity-70 max-w-sm mb-6 text-sm">{t('settings.donate.desc') || 'Giúp chúng tôi duy trì máy chủ và phát triển thêm nhiều tính năng mới cho phần mềm.'}</p>
                 <button className="px-8 py-3 bg-gradient-to-r from-pink-500 to-rose-500 text-white rounded-xl font-bold shadow-lg hover:shadow-pink-500/50 hover:scale-105 transition-all flex items-center gap-2">
                   <Heart size={18} fill="currentColor" /> {t('settings.donate.btn') || 'Donate ngay'}
                 </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}