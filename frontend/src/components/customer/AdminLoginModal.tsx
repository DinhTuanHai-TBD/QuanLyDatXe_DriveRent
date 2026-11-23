import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import logoIcon from '../../assets/images/logo_icon.png';
import { Car, Lock, User, ArrowRight, X, ShieldAlert, CheckCircle2, AlertCircle, RefreshCw } from 'lucide-react';

export const AdminLoginModal: React.FC = () => {
  const {
    isAdminLoginModalOpen,
    setIsAdminLoginModalOpen,
    setAppMode,
    login,
    users,
    currentUser,
    isLoggedIn,
    showToast,
    isBackendConnected,
    isSyncing,
    refreshData
  } = useApp();

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  if (!isAdminLoginModalOpen) return null;

  const handleClose = () => {
    setIsAdminLoginModalOpen(false);
    setErrorMessage('');
  };

  const handleDirectAccess = () => {
    // If already logged in, switch directly to admin mode
    setAppMode('admin');
    setIsAdminLoginModalOpen(false);
    showToast(`Đã chuyển sang Không gian Quản trị viên (${currentUser.name})`, 'info');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');

    if (!isBackendConnected) {
      setErrorMessage('Không có kết nối với máy chủ. Vui lòng khởi động Backend trước khi đăng nhập.');
      return;
    }

    if (!username.trim()) {
      setErrorMessage('Vui lòng nhập tên đăng nhập');
      return;
    }
    if (!password) {
      setErrorMessage('Vui lòng nhập mật khẩu');
      return;
    }

    setIsLoading(true);
    setErrorMessage('');
    try {
      const ok = await login(username, password);
      setIsLoading(false);
      if (ok) {
        setAppMode('admin');
        setIsAdminLoginModalOpen(false);
      } else {
        setErrorMessage('Tên đăng nhập hoặc mật khẩu không chính xác.');
      }
    } catch (err: any) {
      setIsLoading(false);
      setErrorMessage(err.message || 'Không có kết nối với máy chủ.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/70 backdrop-blur-md flex items-center justify-center p-4">
      <div className="bg-white/90 backdrop-blur-3xl rounded-3xl max-w-md w-full border border-white/90 shadow-[0_25px_60px_rgba(0,0,0,0.25),inset_0_1px_2px_rgba(255,255,255,1)] p-6 sm:p-7 space-y-5 animate-in fade-in zoom-in-95">
        <div className="flex items-center justify-between pb-3.5 border-b border-slate-200/60">
          <div className="flex items-center gap-3">
            <img
              src={logoIcon}
              alt="Nha Trang Car"
              className="w-10 h-10 object-contain drop-shadow-sm"
            />
            <div>
              <h3 className="font-extrabold text-base text-slate-900">Đăng nhập Trang quản trị</h3>
              <p className="text-[11px] text-slate-500">Hệ thống điều hành Nha Trang Car</p>
            </div>
          </div>
          <button
            onClick={handleClose}
            className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {isLoggedIn && (
          <div className="p-3.5 bg-sky-500/10 border border-sky-500/20 backdrop-blur-md rounded-2xl flex items-center justify-between text-xs">
            <div>
              <p className="font-bold text-sky-950">Phiên làm việc: {currentUser.name}</p>
              <p className="text-sky-700 text-[11px]">{currentUser.roleTitle}</p>
            </div>
            <button
              onClick={handleDirectAccess}
              className="px-3 py-1.5 bg-gradient-to-r from-sky-600 to-cyan-600 hover:from-sky-700 hover:to-cyan-700 text-white rounded-xl font-bold text-xs shadow-sm transition-colors cursor-pointer"
            >
              Mở ngay
            </button>
          </div>
        )}

        {!isBackendConnected && (
          <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
              <div>
                <p className="font-bold">Không có kết nối với máy chủ</p>
                <p className="text-[11px] text-amber-700">Chưa kết nối Backend (http://localhost:5075)</p>
              </div>
            </div>
            <button
              type="button"
              onClick={refreshData}
              disabled={isSyncing}
              className="px-2.5 py-1 bg-white border border-amber-300 rounded-lg text-xs font-bold text-amber-900 hover:bg-amber-100 flex items-center gap-1 cursor-pointer shrink-0"
            >
              <RefreshCw className={`w-3 h-3 ${isSyncing ? 'animate-spin' : ''}`} />
              <span>{isSyncing ? '...' : 'Thử lại'}</span>
            </button>
          </div>
        )}

        {errorMessage && (
          <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl text-xs flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          <div>
            <label className="block font-bold text-slate-700 uppercase tracking-wider mb-1.5">
              Tên đăng nhập
            </label>
            <div className="relative">
              <User className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="VD: admin, sales, tech"
                className="w-full pl-9 pr-3.5 py-2.5 border border-slate-200/80 rounded-xl bg-white/70 focus:bg-white focus:border-sky-500 focus:outline-hidden text-xs shadow-2xs font-medium"
              />
            </div>
          </div>

          <div>
            <label className="block font-bold text-slate-700 uppercase tracking-wider mb-1.5">
              Mật khẩu
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Nhập mật khẩu"
                className="w-full pl-9 pr-3.5 py-2.5 border border-slate-200/80 rounded-xl bg-white/70 focus:bg-white focus:border-sky-500 focus:outline-hidden text-xs shadow-2xs font-medium"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full py-3 bg-gradient-to-r from-sky-600 via-cyan-600 to-teal-500 hover:from-sky-700 hover:via-cyan-700 hover:to-teal-600 text-white font-extrabold rounded-xl text-xs shadow-md shadow-sky-600/25 transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-98"
          >
            {isLoading ? 'Đang xác thực...' : 'Đăng nhập vào Hệ thống quản trị'}
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
};
