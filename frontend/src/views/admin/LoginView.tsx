import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import logoTransparent from '../../assets/images/logo_transparent.png';
import { Car, Lock, User, ArrowRight, ShieldCheck, AlertCircle, RefreshCw } from 'lucide-react';

export const LoginView: React.FC = () => {
  const { login, users, setAppMode, setCustomerTab, isBackendConnected, isSyncing, refreshData } = useApp();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);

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
      if (!ok) {
        setErrorMessage('Tên đăng nhập hoặc mật khẩu không đúng. Vui lòng thử lại.');
      }
    } catch (err: any) {
      setIsLoading(false);
      setErrorMessage(err.message || 'Không có kết nối với máy chủ.');
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-center py-12 sm:px-6 lg:px-8 relative">
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
        <img
          src={logoTransparent}
          alt="Nha Trang Car - Thuê xe Online"
          className="mx-auto h-24 w-auto object-contain mb-2 drop-shadow-sm"
        />
        <p className="mt-1 text-sm text-slate-600 font-medium">
          Hệ thống Quản lý Dịch vụ Cho thuê Xe máy & Ô tô Tự lái
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md px-4 sm:px-0">
        <div className="bg-white py-8 px-6 shadow-sm border border-slate-200 sm:rounded-2xl sm:px-10">
          {!isBackendConnected && (
            <div className="mb-4 p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-center justify-between gap-3">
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

          <form className="space-y-4" onSubmit={handleSubmit}>
            {errorMessage && (
              <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
                <span>{errorMessage}</span>
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Tên đăng nhập
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                  <User className="w-4 h-4" />
                </div>
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Nhập tên đăng nhập"
                  className="block w-full pl-10 pr-3 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:outline-hidden focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Mật khẩu
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                  <Lock className="w-4 h-4" />
                </div>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Nhập mật khẩu (tối thiểu 4 ký tự)"
                  className="block w-full pl-10 pr-3 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:outline-hidden focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full flex justify-center items-center gap-2 py-2.5 px-4 border border-transparent rounded-lg text-sm font-bold text-white bg-blue-600 hover:bg-blue-700 focus:outline-hidden focus:ring-2 focus:ring-blue-500 disabled:opacity-50 transition-colors shadow-xs cursor-pointer active:scale-98"
            >
              {isLoading ? 'Đang xác thực...' : 'Đăng nhập'}
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          {/* Back to Customer Website */}
          <div className="mt-6 pt-5 border-t border-slate-100">
            <button
              type="button"
              onClick={() => {
                setAppMode('customer');
                setCustomerTab('home');
              }}
              className="w-full py-2.5 px-3 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <ArrowRight className="w-3.5 h-3.5 rotate-180 text-sky-600" />
              <span>Quay lại Trang web khách hàng</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
