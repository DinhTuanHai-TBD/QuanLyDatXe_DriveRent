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
    <div className="bg-amber-500 text-white border-b border-amber-600 px-4 py-2 text-xs font-medium flex flex-wrap items-center justify-between gap-2 shadow-sm no-print z-50 relative">
      <div className="flex items-center gap-2">
        <span className="flex items-center justify-center w-5 h-5 rounded-full bg-white text-amber-700 text-xs font-black shadow-xs">
          !
        </span>
        <span className="font-bold">Không có kết nối với máy chủ Backend:</span>
        <span className="text-amber-100 hidden sm:inline">
          Chưa kết nối được tới dịch vụ máy chủ http://localhost:5075. Vui lòng khởi động backend để đồng bộ dữ liệu.
        </span>
      </div>
      <div className="flex items-center gap-3">
        <button
          onClick={refreshData}
          disabled={isSyncing}
          className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-bold text-amber-900 bg-white border border-transparent rounded-lg hover:bg-amber-50 transition-colors shadow-xs cursor-pointer"
          title="Kết nối lại với máy chủ"
        >
          <RefreshCw className={`w-3.5 h-3.5 text-amber-800 ${isSyncing ? 'animate-spin' : ''}`} />
          <span>{isSyncing ? 'Đang kết nối...' : 'Thử kết nối lại'}</span>
        </button>
      </div>
    </div>
  );
};
