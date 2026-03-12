import { useState, useEffect } from 'react';
// FIX 1: Import thêm Transition để trị lỗi gạch đỏ
import { motion, AnimatePresence, Transition } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { invoke } from '@tauri-apps/api/core';
import { Usb, RefreshCw, AlertCircle, CheckCircle2, ShieldCheck, Cable } from 'lucide-react';
import { CameraDevice } from '../../App'; 
import FirmwareResultPanel, { FirmwareLookupResult } from './FirmwareResultPanel';

interface BodyCheckerProps {
  isScanning: boolean;
  usbError: string | null;
  connectedCam: CameraDevice | null;
  onScan: () => void;
}

// FIX 1: Ép đúng kiểu : Transition để TypeScript nín ngay lập tức
const appleTransition: Transition = { duration: 0.6, ease: [0.32, 0.72, 0, 1] };

export default function BodyChecker({ isScanning, usbError, connectedCam, onScan }: BodyCheckerProps) {
  const { t } = useTranslation();

  const [isChecking, setIsChecking] = useState(false);
  const [showResult, setShowResult] = useState(false);
  const [firmwareData, setFirmwareData] = useState<FirmwareLookupResult | null>(null);

  useEffect(() => {
    if (!connectedCam) {
      setShowResult(false);
      setFirmwareData(null);
    }
  }, [connectedCam]);

  const handleCheckFirmware = async () => {
    if (!connectedCam) return;
    setIsChecking(true);
    
    try {
      const res = await invoke<FirmwareLookupResult | null>('get_latest_firmware', {
        brand: connectedCam.brand,
        model: connectedCam.model
      });
      setFirmwareData(res);
      setShowResult(true);
    } catch (error) {
      console.error("Lỗi tra cứu:", error);
      setFirmwareData(null);
      setShowResult(true); 
    } finally {
      setIsChecking(false);
    }
  };

  const bgClass = connectedCam 
    ? 'bg-gradient-to-br from-emerald-500/80 to-teal-700/80 shadow-[0_20px_60px_rgba(16,185,129,0.25)]' 
    : usbError
    ? 'bg-gradient-to-br from-rose-500/80 to-red-700/80 shadow-[0_20px_60px_rgba(244,63,94,0.25)]'
    : 'bg-gradient-to-br from-sky-500/70 via-blue-600/70 to-indigo-600/70 shadow-[0_20px_60px_rgba(59,130,246,0.25)]';

  return (
    // FIX 2: Bỏ việc tự động nhảy các class margin (mt-4) làm lệch layout
    <motion.div 
      initial={false}
      animate={{ maxWidth: showResult ? 896 : 672 }} 
      transition={appleTransition}
      className="flex flex-col items-center w-full mx-auto"
    >
      
      {/* --- THE HERO CARD --- */}
      <motion.div
        initial={false}
        animate={{ 
          height: showResult ? 100 : 360,
          borderRadius: showResult ? 32 : 40 
        }}
        transition={appleTransition}
        onClick={(!isScanning && !showResult) ? onScan : undefined}
        whileHover={(!isScanning && !showResult) ? { scale: 1.01 } : {}}
        whileTap={(!isScanning && !showResult) ? { scale: 0.99 } : {}}
        className={`relative w-full overflow-hidden flex flex-col border border-white/10 ${bgClass} ${
          showResult ? 'cursor-default' : 'cursor-pointer'
        } ${isScanning ? 'pointer-events-none shadow-inner' : 'shadow-2xl'}`}
      >
        <div className="absolute inset-0 backdrop-blur-2xl -z-10" />
        
        <motion.div 
          initial={false}
          animate={{ scale: showResult ? 0.5 : 1, opacity: showResult ? 0.05 : 0.1 }}
          transition={appleTransition}
          className="absolute -right-20 -top-20 pointer-events-none transform rotate-12"
        >
          <Usb size={350} />
        </motion.div>

        <div className="relative z-10 w-full h-full">
          <AnimatePresence initial={false}>
            {showResult && connectedCam ? (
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
                       <div className="text-[9px] sm:text-[10px] font-bold tracking-widest opacity-80 capitalize">{connectedCam.manufacturer}</div>
                       <div className="text-xl sm:text-2xl font-bold tracking-tight capitalize">{connectedCam.brand} <span className="text-emerald-200">{connectedCam.model}</span></div>
                    </div>
                 </div>
                 <div className="hidden sm:flex items-center gap-2 bg-black/20 px-4 py-2 rounded-xl backdrop-blur-md border border-white/5">
                     <Cable size={16} className="opacity-70" />
                     <span className="text-xs font-bold capitalize">{connectedCam.connection_mode}</span>
                 </div>
              </motion.div>
            ) : (
              <motion.div 
                key="giant" 
                initial={{ opacity: 0 }} 
                animate={{ opacity: 1 }} 
                exit={{ opacity: 0 }} 
                transition={{ duration: 0.3 }}
                className="absolute inset-0 flex flex-col items-center justify-center w-full h-full text-white p-10"
              >
                {isScanning && (
                  <>
                    <div className="w-24 h-24 rounded-full bg-white/10 flex items-center justify-center mb-6 backdrop-blur-md border border-white/10">
                      <RefreshCw size={44} className="animate-spin text-white opacity-90" />
                    </div>
                    <h2 className="text-3xl font-bold tracking-tight mb-2 capitalize">{t('checker.scanning')}...</h2>
                    <p className="opacity-80 font-medium">{t('checker.keepCableConnected')}</p>
                  </>
                )}

                {!isScanning && connectedCam && (
                  <>
                    <div className="w-20 h-20 rounded-full bg-white flex items-center justify-center mb-6 shadow-lg shadow-black/10">
                      <CheckCircle2 size={44} className="text-emerald-500" />
                    </div>
                    <h2 className="text-4xl font-bold tracking-tight mb-6 drop-shadow-md capitalize">
                      {connectedCam.brand} <span className="text-emerald-200">{connectedCam.model}</span>
                    </h2>
                    <div className="grid grid-cols-2 gap-4 w-full max-w-[320px]">
                      <div className="flex flex-col items-center bg-black/10 dark:bg-black/20 rounded-2xl p-3 backdrop-blur-md">
                        <span className="text-xs font-semibold opacity-70 mb-1 capitalize">{t('checker.manufacturer')}</span>
                        <span className="text-sm font-bold capitalize">{connectedCam.manufacturer}</span>
                      </div>
                      <div className="flex flex-col items-center bg-black/10 dark:bg-black/20 rounded-2xl p-3 backdrop-blur-md">
                        <span className="text-xs font-semibold opacity-70 mb-1 capitalize">{t('checker.connectionMode')}</span>
                        <span className="text-sm font-bold capitalize">{connectedCam.connection_mode}</span>
                      </div>
                    </div>
                  </>
                )}

                {!isScanning && !connectedCam && usbError && (
                  <>
                    <div className="w-24 h-24 rounded-full bg-black/10 flex items-center justify-center mb-6 backdrop-blur-md">
                      <AlertCircle size={44} className="text-rose-200" />
                    </div>
                    <h2 className="text-3xl font-bold tracking-tight mb-2 drop-shadow-sm capitalize">{t('checker.errorTitle')}</h2>
                    <p className="opacity-90 font-medium max-w-md text-center">{usbError}</p>
                  </>
                )}

                {!isScanning && !connectedCam && !usbError && (
                  <div className="group flex flex-col items-center">
                    <div className="w-24 h-24 rounded-full bg-white/5 flex items-center justify-center mb-6 backdrop-blur-md shadow-sm transition-transform duration-300 group-hover:-translate-y-1 border border-white/10">
                      <Cable size={44} className="text-white opacity-80" />
                    </div>
                    <h2 className="text-3xl font-bold tracking-tight mb-2 drop-shadow-sm capitalize">{t('checker.scanUsb')}</h2>
                    <p className="opacity-80 font-medium max-w-md text-center">{t('checker.subtitle')}</p>
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </motion.div>

      {/* --- CÁC NÚT ACTION --- */}
      <AnimatePresence>
        {connectedCam && !isScanning && !showResult && (
          <motion.div
            initial={{ opacity: 0, height: 0, marginTop: 0 }}
            animate={{ opacity: 1, height: 'auto', marginTop: 32 }}
            exit={{ opacity: 0, height: 0, marginTop: 0 }}
            transition={appleTransition}
            className="flex gap-4 overflow-hidden"
          >
            <motion.button 
              onClick={handleCheckFirmware}
              disabled={isChecking}
              whileHover={{ scale: 1.03, boxShadow: '0 10px 30px rgba(16, 185, 129, 0.3)' }}
              whileTap={{ scale: 0.97 }}
              className="flex items-center gap-3 bg-gradient-to-r from-emerald-500 to-teal-500 text-white px-8 py-3.5 rounded-2xl font-bold shadow-lg cursor-pointer transition-all border border-emerald-400/30 disabled:opacity-70"
            >
              {isChecking ? <RefreshCw size={20} className="animate-spin" /> : <ShieldCheck size={20} />}
              <span className="capitalize">{isChecking ? 'Đang truy vấn...' : 'Kiểm tra Firmware'}</span>
            </motion.button>

            <motion.button 
              onClick={onScan}
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              className="flex items-center gap-2 bg-white/40 dark:bg-black/20 text-slate-800 dark:text-slate-200 px-5 py-3.5 rounded-2xl font-semibold shadow-sm hover:bg-white/60 dark:hover:bg-white/30 transition-colors cursor-pointer backdrop-blur-md border border-slate-300/50 dark:border-white/10"
            >
              <RefreshCw size={18} />
            </motion.button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* --- PANEL KẾT QUẢ FIRMWARE --- */}
      {/* FIX 2: Bọc Panel trong motion.div để nó tự động bóp nhỏ chiều cao (Collapse) mượt mà khi bấm Quay lại */}
      <AnimatePresence>
        {showResult && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={appleTransition}
            className="w-full overflow-hidden"
          >
            <div className="pb-4">
              <FirmwareResultPanel data={firmwareData} onBack={() => setShowResult(false)} />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

    </motion.div>
  );
}