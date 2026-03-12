import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Download, Calendar, FileText, ChevronLeft, ShieldCheck, AlertCircle, Loader2, Usb, CheckCircle2, ChevronRight } from 'lucide-react';
import { invoke } from '@tauri-apps/api/core';
import { listen } from '@tauri-apps/api/event';

export interface FirmwareLookupResult {
  canonical_model: string;
  latest_version: string;
  release_date: string;
  download_url: string; // LƯU Ý: Đây phải là link file direct (.bin, .dat, .zip)
  notes: string;
}

interface FirmwareResultPanelProps {
  data: FirmwareLookupResult | null;
  onBack: () => void;
}

export default function FirmwareResultPanel({ data, onBack }: FirmwareResultPanelProps) {
  // States quản lý luồng: Tải -> Chép -> Hướng dẫn
  const [downloadProgress, setDownloadProgress] = useState(0);
  const [isDownloading, setIsDownloading] = useState(false);
  const [downloadedPath, setDownloadedPath] = useState<string | null>(null);
  
  const [isTransferring, setIsTransferring] = useState(false);
  const [transferDone, setTransferDone] = useState(false);
  const [errorText, setErrorText] = useState<string | null>(null);

  // Lắng nghe % từ Rust bắn lên
  useEffect(() => {
    let unlisten: () => void;
    async function setupListener() {
      unlisten = await listen<{ percentage: number }>('download-progress', (event) => {
        setDownloadProgress(event.payload.percentage);
      });
    }
    setupListener();
    return () => { if (unlisten) unlisten(); };
  }, []);

  // Hàm kích hoạt Tải file
  const startDownload = async () => {
    if (!data) return;
    setIsDownloading(true);
    setErrorText(null);
    setDownloadProgress(0);

    try {
      // Gọi hàm Rust để tải file
      const path = await invoke<string>('download_firmware', {
        url: data.download_url,
        fileName: `${data.canonical_model.replace(/\s+/g, '_')}_${data.latest_version}.bin` 
      });
      setDownloadedPath(path);
    } catch (err) {
      setErrorText(String(err));
    } finally {
      setIsDownloading(false);
    }
  };

  // Hàm kích hoạt Chép file vào thẻ
  const startTransfer = async () => {
    if (!downloadedPath) return;
    setIsTransferring(true);
    setErrorText(null);

    try {
      await invoke('transfer_to_sd_card', { filePath: downloadedPath });
      setTransferDone(true);
    } catch (err) {
      setErrorText(String(err));
    } finally {
      setIsTransferring(false);
    }
  };

  return (
    <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 20 }} className="w-full mt-6">
      
      {/* Nút quay lại */}
      <div className="flex items-center mb-4">
         <button onClick={onBack} className="flex items-center gap-2 text-slate-500 hover:text-white transition-colors font-semibold text-sm">
            <ChevronLeft size={18} /> Quay lại
         </button>
      </div>

      {!data ? (
        <div className="bg-rose-500/10 border border-rose-500/20 rounded-3xl p-10 text-center">
           <AlertCircle size={48} className="text-rose-400 mx-auto mb-4" />
           <h3 className="text-xl font-bold text-rose-300 mb-2">Chưa có dữ liệu Firmware</h3>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
           
           {/* CỘT TRÁI: THÔNG TIN & TIẾN TRÌNH */}
           <div className="md:col-span-1 flex flex-col gap-4">
              <div className="bg-white/40 dark:bg-black/20 backdrop-blur-md rounded-3xl p-6 border border-white/20 shadow-lg relative overflow-hidden">
                 
                 {/* Báo lỗi nếu có */}
                 <AnimatePresence>
                   {errorText && (
                     <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} className="bg-rose-500/20 text-rose-200 text-sm p-3 rounded-xl mb-4 font-medium border border-rose-500/30">
                       {errorText}
                     </motion.div>
                   )}
                 </AnimatePresence>

                 <div className="flex items-center gap-3 mb-5">
                    <div className="w-12 h-12 rounded-full bg-emerald-500/20 flex items-center justify-center text-emerald-400 shadow-inner">
                       <ShieldCheck size={24} />
                    </div>
                    <div>
                       <div className="text-[11px] font-bold tracking-widest opacity-60 capitalize">Phiên bản mới</div>
                       <div className="text-2xl font-black text-emerald-400">{data.latest_version}</div>
                    </div>
                 </div>

                 {/* LUỒNG ACTION: TẢI -> CHÉP */}
                 <div className="mt-6">
                   {!isDownloading && !downloadedPath && (
                     <button onClick={startDownload} className="w-full bg-gradient-to-r from-sky-500 to-blue-600 text-white py-4 rounded-2xl font-bold shadow-lg hover:scale-[1.02] transition-all flex items-center justify-center gap-2">
                        <Download size={18} /> Tải về Firmware
                     </button>
                   )}

                   {/* Thanh Progress Bar tuyệt đẹp */}
                   {isDownloading && (
                     <div className="bg-black/30 p-4 rounded-2xl border border-white/10">
                        <div className="flex justify-between text-xs font-bold mb-2">
                          <span className="text-blue-300 animate-pulse">Đang tải xuống...</span>
                          <span className="text-white">{downloadProgress}%</span>
                        </div>
                        <div className="w-full h-3 bg-black/50 rounded-full overflow-hidden shadow-inner">
                          <motion.div 
                            className="h-full bg-gradient-to-r from-sky-400 to-blue-500 relative"
                            initial={{ width: 0 }}
                            animate={{ width: `${downloadProgress}%` }}
                          >
                             <div className="absolute inset-0 bg-white/20 w-full h-full animate-[shimmer_1s_infinite] -skew-x-12" />
                          </motion.div>
                        </div>
                     </div>
                   )}

                   {/* Nút Chép vào Thẻ (Hiện khi tải xong) */}
                   {downloadedPath && !transferDone && (
                     <motion.button 
                       initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }}
                       onClick={startTransfer} 
                       disabled={isTransferring}
                       className="w-full bg-gradient-to-r from-violet-500 to-fuchsia-600 text-white py-4 rounded-2xl font-bold shadow-lg hover:scale-[1.02] transition-all flex items-center justify-center gap-2 disabled:opacity-70"
                     >
                        {isTransferring ? <Loader2 size={18} className="animate-spin" /> : <Usb size={18} />}
                        {isTransferring ? 'Đang chép vào thẻ...' : 'Chép vào Thẻ Nhớ'}
                     </motion.button>
                   )}

                   {/* Trạng thái Hoàn thành All */}
                   {transferDone && (
                     <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="w-full bg-emerald-500/20 border border-emerald-500/30 text-emerald-300 py-4 rounded-2xl font-bold flex items-center justify-center gap-2">
                        <CheckCircle2 size={20} /> Đã chép sẵn sàng!
                     </motion.div>
                   )}
                 </div>
              </div>
           </div>

           {/* CỘT PHẢI: RELEASE NOTES HOẶC HƯỚNG DẪN UPDATE */}
           <div className="md:col-span-2 relative h-full">
             <AnimatePresence mode="wait">
               
               {/* Màn hình 1: Release Notes (Hiển thị mặc định) */}
               {!transferDone && (
                 <motion.div key="notes" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="bg-white/40 dark:bg-black/20 backdrop-blur-md rounded-3xl p-6 border border-white/20 shadow-lg h-full flex flex-col">
                    <div className="flex items-center gap-2 mb-4 text-white">
                       <FileText size={18} className="opacity-70" />
                       <h3 className="font-bold text-lg">Chi tiết bản cập nhật</h3>
                    </div>
                    <div className="flex-1 bg-black/20 rounded-2xl p-5 overflow-y-auto border border-white/5 text-slate-200">
                       <p className="whitespace-pre-wrap text-[14px] font-medium leading-relaxed opacity-90">{data.notes}</p>
                    </div>
                 </motion.div>
               )}

               {/* Màn hình 2: Guide Hướng dẫn thao tác (Hiện ra khi chép thẻ thành công) */}
               {transferDone && (
                 <motion.div key="guide" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="bg-gradient-to-br from-emerald-900/80 to-teal-900/80 backdrop-blur-md rounded-3xl p-6 border border-emerald-500/30 shadow-lg h-full flex flex-col">
                    <div className="flex items-center gap-2 mb-6 text-emerald-300">
                       <ShieldCheck size={24} />
                       <h3 className="font-bold text-xl">Hướng dẫn Flash Firmware</h3>
                    </div>
                    
                    <div className="flex-1 space-y-4">
                      <div className="flex gap-4 items-start bg-black/20 p-4 rounded-2xl border border-white/5">
                        <div className="w-8 h-8 rounded-full bg-emerald-500/20 text-emerald-400 font-black flex items-center justify-center shrink-0">1</div>
                        <p className="text-emerald-100 font-medium pt-1">Rút thẻ nhớ khỏi máy Mac, cắm vào <b>Khe số 1</b> của máy ảnh {data.canonical_model}.</p>
                      </div>
                      
                      <div className="flex gap-4 items-start bg-black/20 p-4 rounded-2xl border border-white/5">
                        <div className="w-8 h-8 rounded-full bg-emerald-500/20 text-emerald-400 font-black flex items-center justify-center shrink-0">2</div>
                        <div className="pt-1">
                          <p className="text-emerald-100 font-medium mb-2">Bật máy ảnh lên. Truy cập Menu và đi theo đường dẫn sau:</p>
                          <div className="flex flex-wrap items-center gap-2 text-sm font-bold text-white bg-black/40 p-2 rounded-lg w-fit">
                            <span>MENU</span> <ChevronRight size={14} className="opacity-50"/> 
                            <span className="text-yellow-400">Cờ lê (Setup Menu)</span> <ChevronRight size={14} className="opacity-50"/> 
                            <span>Firmware Version</span> <ChevronRight size={14} className="opacity-50"/>
                            <span className="text-emerald-400">Update</span>
                          </div>
                        </div>
                      </div>

                      <div className="flex gap-4 items-start bg-rose-500/10 p-4 rounded-2xl border border-rose-500/20 mt-4">
                        <AlertCircle size={24} className="text-rose-400 shrink-0" />
                        <p className="text-rose-200 text-sm font-medium leading-relaxed">Tuyệt đối KHÔNG TẮT MÁY ảnh trong quá trình cập nhật (khoảng 3-5 phút). Đảm bảo pin đang còn trên 50%.</p>
                      </div>
                    </div>
                 </motion.div>
               )}
             </AnimatePresence>
           </div>
        </div>
      )}
    </motion.div>
  );
}