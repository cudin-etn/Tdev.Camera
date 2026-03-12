import { useState, useMemo } from 'react';
import { motion, AnimatePresence, Transition } from 'framer-motion';
import { invoke } from '@tauri-apps/api/core';
import { Search, AlertCircle, RefreshCw, CheckCircle2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import FirmwareResultPanel, { FirmwareLookupResult } from './FirmwareResultPanel';

const BRANDS = ['Sony', 'Nikon', 'Canon', 'Fujifilm', 'Panasonic', 'OM System'] as const;

// Đường cong chuyển động mượt mà chuẩn Apple
const appleTransition: Transition = { duration: 0.6, ease: [0.32, 0.72, 0, 1] };

export default function ManualLookupPanel() {
  const { t } = useTranslation();

  const [brand, setBrand] = useState<(typeof BRANDS)[number]>('Sony');
  const [model, setModel] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errorText, setErrorText] = useState<string | null>(null);
  const [result, setResult] = useState<FirmwareLookupResult | null>(null);

  const canSearch = useMemo(() => model.trim().length > 0 && !isLoading, [model, isLoading]);

  const handleLookup = async () => {
    if (!canSearch) return;

    setIsLoading(true);
    setErrorText(null);
    setResult(null);

    try {
      const response = await invoke<FirmwareLookupResult | null>('get_latest_firmware', {
        brand,
        model: model.trim(),
      });

      if (response) {
        setResult(response);
      } else {
        setErrorText(t('lookup.noRecord'));
      }
    } catch (error) {
      setErrorText(String(error));
    } finally {
      setIsLoading(false);
    }
  };

  const handleModelChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setModel(e.target.value);
    if (result || errorText) {
      setResult(null);
      setErrorText(null);
    }
  };

  return (
    <motion.div
      initial={false}
      animate={{ maxWidth: result ? 896 : 672 }}
      transition={appleTransition}
      className="flex flex-col items-center w-full mx-auto"
    >
      {/* --- THE SEARCH HERO CARD: Ép chuyển động height, tuyệt đối không dùng layout bên trong --- */}
      <motion.div
        initial={false}
        animate={{
          height: result ? 100 : 360, // Thu gọn thành 100px giống hệt BodyChecker
          borderRadius: result ? 32 : 40
        }}
        transition={appleTransition}
        className={`relative w-full overflow-hidden flex flex-col border border-white/10 shadow-2xl bg-gradient-to-br from-violet-500/80 to-fuchsia-700/80 ${
          result ? 'cursor-default' : ''
        }`}
      >
        <div className="absolute inset-0 backdrop-blur-2xl -z-10" />

        {/* Decor Icon nền */}
        <motion.div
          initial={false}
          animate={{ scale: result ? 0.5 : 1, opacity: result ? 0.05 : 0.1, rotate: result ? -15 : -12 }}
          transition={appleTransition}
          className="absolute -right-10 -top-10 pointer-events-none transform"
        >
          <Search size={300} />
        </motion.div>

        {/* NỘI DUNG CROSSFADE: Dùng absolute inset-0 để các layer chữ không xô đẩy nhau gây giật lag */}
        <div className="relative z-10 w-full h-full">
          <AnimatePresence initial={false}>
            {result ? (
              // --- GIAO DIỆN MINI HEADER (Giống hệt BodyChecker) ---
              <motion.div
                key="mini"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.3 }}
                className="absolute inset-0 flex items-center justify-between px-6 sm:px-8 w-full h-full text-white"
              >
                <div className="flex items-center gap-4 sm:gap-5">
                  <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-white/20 flex items-center justify-center shadow-inner backdrop-blur-md">
                    <CheckCircle2 size={24} className="text-white" />
                  </div>
                  <div className="text-left">
                    <div className="text-[9px] sm:text-[10px] font-bold tracking-widest opacity-80 capitalize">{brand}</div>
                    <div className="text-xl sm:text-2xl font-bold tracking-tight capitalize">{result.canonical_model}</div>
                  </div>
                </div>
              </motion.div>
            ) : (
              // --- GIAO DIỆN FORM TÌM KIẾM MẶC ĐỊNH ---
              <motion.div
                key="giant"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.3 }}
                className="absolute inset-0 flex flex-col justify-center w-full h-full text-white p-8 sm:p-12"
              >
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-full bg-white/20 flex items-center justify-center shadow-inner backdrop-blur-md shrink-0 border border-white/10">
                    <Search size={24} className="text-white" />
                  </div>
                  <div>
                    <h2 className="text-3xl font-bold tracking-tight capitalize drop-shadow-sm">{t('lookup.title')}</h2>
                    <p className="opacity-90 font-medium mt-1">{t('lookup.subtitle')}</p>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row gap-4 w-full mt-8">
                  <div className="relative shrink-0">
                    <select
                      value={brand}
                      onChange={(e) => {
                        setBrand(e.target.value as any);
                        setResult(null);
                        setErrorText(null);
                      }}
                      className="h-14 w-full sm:w-40 appearance-none rounded-2xl bg-black/20 px-5 text-white outline-none border border-white/10 backdrop-blur-md font-bold cursor-pointer hover:bg-black/30 focus:border-white/30 transition-colors"
                    >
                      {BRANDS.map((item) => (
                        <option key={item} value={item} className="text-slate-900">{item}</option>
                      ))}
                    </select>
                  </div>

                  <div className="relative flex-1">
                    <input
                      value={model}
                      onChange={handleModelChange}
                      onKeyDown={(e) => e.key === 'Enter' && handleLookup()}
                      placeholder={t('lookup.modelPlaceholder')}
                      className="h-14 w-full rounded-2xl bg-black/20 px-5 text-white outline-none border border-white/10 backdrop-blur-md font-medium placeholder:text-white/50 focus:border-white/40 transition-colors"
                    />
                  </div>

                  <button
                    onClick={handleLookup}
                    disabled={!canSearch}
                    className="h-14 px-8 rounded-2xl bg-white text-violet-600 font-bold shadow-lg hover:shadow-white/20 hover:scale-[1.03] active:scale-95 transition-all disabled:opacity-50 disabled:pointer-events-none flex items-center justify-center gap-2 shrink-0 cursor-pointer"
                  >
                    {isLoading ? <RefreshCw size={20} className="animate-spin" /> : <Search size={20} />}
                    <span className="capitalize">{isLoading ? t('lookup.searching') : t('lookup.search')}</span>
                  </button>
                </div>

                {/* Báo lỗi nếu tìm không thấy */}
                <AnimatePresence>
                  {errorText && (
                    <motion.div
                      initial={{ opacity: 0, height: 0, marginTop: 0 }}
                      animate={{ opacity: 1, height: 'auto', marginTop: 16 }}
                      exit={{ opacity: 0, height: 0, marginTop: 0 }}
                      transition={{ duration: 0.2 }}
                      className="bg-rose-500/20 border border-rose-500/30 rounded-2xl p-4 flex items-center gap-3 backdrop-blur-md overflow-hidden"
                    >
                      <AlertCircle size={20} className="text-rose-200 shrink-0" />
                      <span className="text-sm font-medium text-rose-100">{errorText}</span>
                    </motion.div>
                  )}
                </AnimatePresence>

              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </motion.div>

      {/* --- PANEL KẾT QUẢ FIRMWARE --- */}
      <AnimatePresence>
        {result && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={appleTransition}
            className="w-full overflow-hidden"
          >
            <div className="pt-6 pb-4">
              <FirmwareResultPanel data={result} onBack={() => { setResult(null); setModel(''); }} />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

    </motion.div>
  );
}