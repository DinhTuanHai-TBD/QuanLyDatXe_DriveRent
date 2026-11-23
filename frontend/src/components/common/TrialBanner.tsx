import React from 'react';
import { useApp } from '../../context/AppContext';
import { Sparkles, RefreshCw, ShieldAlert } from 'lucide-react';

export const TrialBanner: React.FC = () => {
  const { isBackendConnected, isSyncing, refreshData } = useApp();

  // Khi đã kết nối cơ sở dữ liệu thật thì ẩn hoàn toàn banner này
  if (isBackendConnected) {
    return null;
  }

  return (
    <div className="bg-amber-50 border-b border-amber-200 px-4 py-1.5 text-xs text-amber-900 flex flex-wrap items-center justify-between gap-2 no-print">
      <div className="flex items-center gap-2">
        <span className="flex items-center justify-center w-4 h-4 rounded-full bg-amber-600 text-white text-[10px] font-bold">
          !
        </span>
        <span className="font-semibold">Đang chờ kết nối Backend (http://localhost:5075):</span>
        <span className="text-amber-700 hidden sm:inline">
          Hệ thống sẵn sàng đồng bộ dữ liệu thật trực tiếp từ Supabase Database.
        </span>
      </div>
      <div className="flex items-center gap-3">
        <button
          onClick={refreshData}
          disabled={isSyncing}
          className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold text-amber-800 bg-white border border-amber-300 rounded-md hover:bg-amber-50 transition-colors shadow-2xs cursor-pointer"
          title="Kết nối lại với Backend"
        >
          <RefreshCw className={`w-3 h-3 text-amber-700 ${isSyncing ? 'animate-spin' : ''}`} />
          <span>{isSyncing ? 'Đang kết nối...' : 'Thử kết nối lại'}</span>
        </button>
      </div>
    </div>
  );
};
