import React from 'react';
import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { Camera, Focus, Cable, Settings, Search, Heart, CircleDashed, CheckCircle2 } from 'lucide-react';

export type AppView = 'body' | 'lens' | 'flasher' | 'settings' | 'lookup' | 'donate';

interface CameraDevice {
  vendor_id: string;
  product_id: string;
  brand: string;
  model: string;
}

interface FlashFlowLayoutProps {
  children: React.ReactNode;
  activeView: AppView;
  setActiveView: (view: AppView) => void;
  usbStatus: 'idle' | 'scanning' | 'connected' | 'error';
  connectedCam: CameraDevice | null;
}

export default function FlashFlowLayout({ children, activeView, setActiveView, usbStatus, connectedCam }: FlashFlowLayoutProps) {
  const { t } = useTranslation();

  // ĐÃ ĐƯỢC CHUYỂN LÊN TRÊN: Tab Tra cứu
  const MAIN_TABS = [
    { id: 'body', label: t('menu.body'), icon: Camera },
    { id: 'lens', label: t('menu.lens'), icon: Focus },
    { id: 'lookup', label: t('lookup.search'), icon: Search },
    { id: 'flasher', label: t('menu.flasher'), icon: Cable },
  ] as const;

  const BOTTOM_TOOLS = [
    { id: 'settings', label: t('menu.settings'), icon: Settings, color: 'text-slate-400' },
    { id: 'donate', label: t('settings.tabs.donate'), icon: Heart, color: 'text-pink-400' },
  ] as const;

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-[var(--bg-gradient-from)] text-slate-800 dark:text-slate-100 transition-colors duration-500">
      
      {/* --- TOP BAR --- */}
      <div data-tauri-drag-region className="relative flex h-20 items-center justify-between px-8 select-none z-50">
        
        {/* Góc trái: NÉ 3 NÚT MAC VÀ BỎ ALL CAPS */}
        <div data-tauri-drag-region className="flex items-center gap-3 pointer-events-none">
          <div className="w-[74px] shrink-0" /> 
          
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-sky-500 to-violet-500 text-white shadow-lg shadow-sky-500/20">
            <Camera size={20} />
          </div>
          <div>
            <h1 className="text-lg font-black tracking-tight flex items-center gap-2">
              Tdev.Camera <span className="text-[10px] bg-white/10 dark:bg-black/20 px-1.5 py-0.5 rounded-md border border-slate-200 dark:border-white/10 opacity-80 font-medium">v0.1</span>
            </h1>
            <p className="text-[11px] font-medium opacity-60 tracking-wide">Camera utility</p>
          </div>
        </div>

        {/* Góc phải: Trạng thái USB */}
        <div className="pointer-events-none flex items-center">
          <div className={`flex items-center gap-2 px-4 py-1.5 rounded-full border backdrop-blur-md shadow-sm transition-all duration-300 ${
            usbStatus === 'connected' 
              ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-600 dark:text-emerald-400' 
              : usbStatus === 'scanning'
              ? 'bg-sky-500/10 border-sky-500/20 text-sky-600 dark:text-sky-400'
              : 'bg-black/5 dark:bg-white/5 border-black/5 dark:border-white/5 opacity-70'
          }`}>
            {usbStatus === 'scanning' ? (
              <CircleDashed size={14} className="animate-spin" />
            ) : usbStatus === 'connected' ? (
              <CheckCircle2 size={14} />
            ) : (
              <div className="w-2 h-2 rounded-full bg-slate-400 dark:bg-slate-500" />
            )}
            <span className="text-xs font-bold tracking-wide capitalize">
              {usbStatus === 'connected' ? `${connectedCam?.brand} ${connectedCam?.model}` : 
               usbStatus === 'scanning' ? t('checker.scanning') : t('checker.idleTitle')}
            </span>
          </div>
        </div>
      </div>

      {/* --- UPPER CENTER: Menu Tabs --- */}
      <div className="flex justify-center mt-2 z-40">
        <div className="flex items-center gap-1 bg-black/5 dark:bg-white/5 p-1 rounded-full border border-black/5 dark:border-white/10 backdrop-blur-md shadow-inner">
          {MAIN_TABS.map((tab) => {
            const isActive = activeView === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveView(tab.id as AppView)}
                className={`relative flex items-center gap-2 px-6 py-2 rounded-full text-sm font-bold transition-all duration-300 z-10 ${
                  isActive ? 'text-white shadow-lg' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {isActive && (
                  <motion.div
                    layoutId="main-nav-pill"
                    className="absolute inset-0 bg-gradient-to-r from-sky-500 to-blue-600 rounded-full -z-10"
                    transition={{ type: 'spring', stiffness: 400, damping: 25 }}
                  />
                )}
                <tab.icon size={16} />
                <span className="capitalize">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* --- MAIN CONTENT --- */}
      <main className="flex-1 w-full relative z-10 overflow-y-auto overflow-x-hidden p-4 sm:p-8 scroll-smooth">
        <div className="min-h-full w-full flex flex-col items-center justify-center animation-fade-in">
          {children}
        </div>
      </main>

      {/* --- BOTTOM CENTER: Dock siêu gọn --- */}
      <div className="flex justify-center gap-8 pb-8 z-40">
        {BOTTOM_TOOLS.map((tool) => (
          <button
            key={tool.id}
            onClick={() => setActiveView(tool.id as AppView)}
            className="group flex flex-col items-center gap-2"
          >
            <div className={`flex h-12 w-12 items-center justify-center rounded-2xl bg-black/5 dark:bg-white/5 border border-black/5 dark:border-white/10 shadow-sm backdrop-blur-md transition-all duration-300 group-hover:-translate-y-1 group-hover:shadow-xl group-hover:bg-white dark:group-hover:bg-white/10 ${activeView === tool.id ? 'ring-2 ring-sky-500 ring-offset-2 ring-offset-[var(--bg-gradient-from)]' : ''}`}>
              <tool.icon size={20} className={`${tool.color} opacity-80 group-hover:opacity-100 transition-opacity`} />
            </div>
            <span className="text-[11px] font-bold tracking-wide opacity-60 group-hover:opacity-100 transition-opacity capitalize">
              {tool.label}
            </span>
          </button>
        ))}
      </div>

      {/* Credits */}
      <div className="absolute bottom-4 left-6 pointer-events-none opacity-40 text-[11px] font-bold tracking-wide">
        <span className="text-sky-500 mr-1">•</span> Thiết kế bởi Tùng Hà
      </div>
      <div className="absolute bottom-4 right-6 pointer-events-none">
        <div className="px-2 py-1 rounded border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 text-[11px] font-mono font-bold bg-emerald-500/10">
          Tdev.Studio (Pro)
        </div>
      </div>

    </div>
  );
}