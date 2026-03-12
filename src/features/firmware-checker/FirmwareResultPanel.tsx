import { motion } from 'framer-motion';
import { Download, Calendar, FileText, ChevronLeft, ShieldCheck, AlertCircle } from 'lucide-react';

export interface FirmwareLookupResult {
  canonical_model: string;
  latest_version: string;
  release_date: string;
  download_url: string;
  notes: string;
}

interface FirmwareResultPanelProps {
  data: FirmwareLookupResult | null;
  onBack: () => void;
}

export default function FirmwareResultPanel({ data, onBack }: FirmwareResultPanelProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 30 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 20 }}
      className="w-full mt-6"
    >
      {/* Nút quay lại */}
      <div className="flex items-center mb-4">
         <button onClick={onBack} className="flex items-center gap-2 text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white transition-colors font-semibold text-sm">
            <ChevronLeft size={18} /> Quay lại
         </button>
      </div>

      {/* Trạng thái 1: Không có dữ liệu */}
      {!data ? (
        <div className="bg-rose-500/10 border border-rose-500/20 rounded-3xl p-10 flex flex-col items-center text-center backdrop-blur-md shadow-lg">
           <AlertCircle size={48} className="text-rose-400 mb-4" />
           <h3 className="text-xl font-bold text-rose-700 dark:text-rose-300 mb-2 capitalize">Chưa có dữ liệu Firmware</h3>
           <p className="text-rose-600/80 dark:text-rose-400/80 font-medium">Hệ thống chưa tìm thấy bản cập nhật nào cho thiết bị này trong cơ sở dữ liệu.</p>
        </div>
      ) : (
        /* Trạng thái 2: Có bản cập nhật */
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
           
           {/* Cột trái: Thông tin phiên bản & Nút Tải */}
           <div className="md:col-span-1 flex flex-col gap-4">
              <div className="bg-white/40 dark:bg-black/20 backdrop-blur-md rounded-3xl p-6 border border-white/20 shadow-lg">
                 <div className="flex items-center gap-3 mb-5">
                    <div className="w-12 h-12 rounded-full bg-emerald-500/20 flex items-center justify-center text-emerald-600 dark:text-emerald-400 shadow-inner">
                       <ShieldCheck size={24} />
                    </div>
                    <div>
                       <div className="text-[11px] font-bold tracking-widest opacity-60 capitalize">Phiên bản mới nhất</div>
                       <div className="text-2xl font-black text-emerald-600 dark:text-emerald-400">{data.latest_version}</div>
                    </div>
                 </div>
                 <div className="flex items-center gap-3 mb-6">
                    <div className="w-12 h-12 rounded-full bg-amber-500/20 flex items-center justify-center text-amber-600 dark:text-amber-400 shadow-inner">
                       <Calendar size={24} />
                    </div>
                    <div>
                       <div className="text-[11px] font-bold tracking-widest opacity-60 capitalize">Ngày phát hành</div>
                       <div className="text-sm font-bold">{data.release_date}</div>
                    </div>
                 </div>
                 <a href={data.download_url} target="_blank" rel="noreferrer" className="flex items-center justify-center gap-2 w-full bg-gradient-to-r from-sky-500 to-blue-600 text-white py-4 rounded-2xl font-bold shadow-lg shadow-blue-500/30 hover:shadow-blue-500/50 hover:scale-[1.02] transition-all">
                    <Download size={18} /> Tải về Firmware
                 </a>
              </div>
           </div>

           {/* Cột phải: Khung hiển thị Release Notes */}
           <div className="md:col-span-2 bg-white/40 dark:bg-black/20 backdrop-blur-md rounded-3xl p-6 border border-white/20 shadow-lg flex flex-col min-h-[250px]">
              <div className="flex items-center gap-2 mb-4 text-slate-800 dark:text-slate-200">
                 <FileText size={18} className="opacity-70" />
                 <h3 className="font-bold text-lg capitalize">Chi tiết bản cập nhật</h3>
              </div>
              <div className="flex-1 bg-black/5 dark:bg-black/40 rounded-2xl p-5 overflow-y-auto border border-black/5 dark:border-white/5">
                 <p className="whitespace-pre-wrap text-[14px] font-medium leading-relaxed opacity-80">{data.notes}</p>
              </div>
           </div>
        </div>
      )}
    </motion.div>
  );
}