import React, { useEffect, useState } from 'react';
import { useApp } from '../../context/AppContext';
import logoIcon from '../../assets/images/logo_icon.png';
import { checkUsernameAvailableApi } from '../../services/api';
import {
  X,
  User,
  Lock,
  Phone,
  MapPin,
  ArrowRight,
  ShieldAlert,
  CheckCircle2,
  Loader2,
  Eye,
  EyeOff,
  UserPlus,
  LogIn
} from 'lucide-react';

export const CustomerAuthModal: React.FC = () => {
  const {
    isCustomerAuthModalOpen,
    setIsCustomerAuthModalOpen,
    customerAuthTab,
    setCustomerAuthTab,
    login,
    registerCustomer,
    logout,
    setAppMode,
    isBackendConnected
  } = useApp();

  // Login tab state
  const [loginIdentifier, setLoginIdentifier] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPassword, setShowLoginPassword] = useState(false);

  // Register tab state
  const [regName, setRegName] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regUsername, setRegUsername] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirmPassword, setRegConfirmPassword] = useState('');
  const [regAddress, setRegAddress] = useState('');
  const [showRegPassword, setShowRegPassword] = useState(false);
  const [showRegConfirmPassword, setShowRegConfirmPassword] = useState(false);

  // Username availability check state
  const [usernameCheckStatus, setUsernameCheckStatus] = useState<
    'idle' | 'checking' | 'available' | 'taken'
  >('idle');

  const [errorMessage, setErrorMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Debounced username availability check on register tab
  useEffect(() => {
    if (!isCustomerAuthModalOpen || customerAuthTab !== 'register') return;
    const trimmed = regUsername.trim();
    if (trimmed.length < 3 || /\s/.test(trimmed)) {
      setUsernameCheckStatus('idle');
      return;
    }

    let cancelled = false;
    setUsernameCheckStatus('checking');
    const timer = setTimeout(async () => {
      try {
        const available = await checkUsernameAvailableApi(trimmed);
        if (!cancelled) {
          setUsernameCheckStatus(available ? 'available' : 'taken');
        }
      } catch {
        if (!cancelled) {
          setUsernameCheckStatus('idle');
        }
      }
    }, 400);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [regUsername, customerAuthTab, isCustomerAuthModalOpen]);

  if (!isCustomerAuthModalOpen) return null;

  const handleClose = () => {
    if (isSubmitting) return;
    setIsCustomerAuthModalOpen(false);
    setErrorMessage('');
  };

  const handleSwitchTab = (tab: 'login' | 'register') => {
    setCustomerAuthTab(tab);
    setErrorMessage('');
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');

    if (!loginIdentifier.trim()) {
      setErrorMessage('Vui lòng nhập tên đăng nhập hoặc số điện thoại.');
      return;
    }
    if (!loginPassword) {
      setErrorMessage('Vui lòng nhập mật khẩu.');
      return;
    }

    setIsSubmitting(true);
    try {
      const user = await login(loginIdentifier.trim(), loginPassword);
      if (user) {
        setIsCustomerAuthModalOpen(false);
        setLoginPassword('');
        setErrorMessage('');
        if (user.role !== 'customer') {
          setAppMode('admin');
        } else {
          setAppMode('customer');
        }
      }
    } catch (err: any) {
      setErrorMessage(err?.message || 'Tên đăng nhập hoặc mật khẩu không chính xác.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');

    if (!regName.trim()) {
      setErrorMessage('Vui lòng nhập họ và tên.');
      return;
    }
    const cleanPhoneDigits = regPhone.replace(/\D/g, '');
    if (cleanPhoneDigits.length < 9) {
      setErrorMessage('Vui lòng nhập số điện thoại hợp lệ.');
      return;
    }
    const cleanUsername = regUsername.trim();
    if (cleanUsername.length < 3 || /\s/.test(cleanUsername)) {
      setErrorMessage('Tên đăng nhập phải có ít nhất 3 ký tự và không chứa dấu cách.');
      return;
    }
    if (usernameCheckStatus === 'taken') {
      setErrorMessage('Tên đăng nhập này đã được sử dụng, vui lòng chọn tên khác.');
      return;
    }
    if (regPassword.length < 6) {
      setErrorMessage('Mật khẩu phải có ít nhất 6 ký tự.');
      return;
    }
    if (regPassword !== regConfirmPassword) {
      setErrorMessage('Mật khẩu xác nhận không khớp.');
      return;
    }

    setIsSubmitting(true);
    try {
      await registerCustomer({
        name: regName.trim(),
        phone: regPhone.trim(),
        username: cleanUsername,
        password: regPassword,
        confirmPassword: regConfirmPassword,
        address: regAddress.trim() || undefined
      });
      setIsCustomerAuthModalOpen(false);
      setRegPassword('');
      setRegConfirmPassword('');
      setErrorMessage('');
    } catch (err: any) {
      setErrorMessage(err?.message || 'Đăng ký tài khoản thất bại, vui lòng thử lại.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleGoToStaffLogin = () => {
    setIsCustomerAuthModalOpen(false);
    setErrorMessage('');
    logout();
    setAppMode('admin');
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/70 backdrop-blur-md flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl max-w-md w-full border-2 border-sky-300 shadow-2xl p-6 sm:p-7 space-y-5 animate-in fade-in zoom-in-95 my-4">
        {/* Header */}
        <div className="flex items-center justify-between pb-3.5 border-b border-slate-200">
          <div className="flex items-center gap-3">
            <img
              src={logoIcon}
              alt="Nha Trang Car"
              className="w-10 h-10 object-contain drop-shadow-sm"
            />
            <div>
              <h3 className="font-extrabold text-base text-slate-900">
                {customerAuthTab === 'login' ? 'Đăng nhập Khách hàng' : 'Đăng ký tài khoản'}
              </h3>
              <p className="text-[11px] text-slate-500">
                Đặt giữ xe nhanh &amp; theo dõi lịch trình trực tuyến
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 2 Tabs */}
        <div className="grid grid-cols-2 gap-1.5 p-1 rounded-2xl bg-slate-100 border border-slate-200 text-xs font-bold">
          <button
            type="button"
            onClick={() => handleSwitchTab('login')}
            className={`py-2.5 px-3 rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
              customerAuthTab === 'login'
                ? 'bg-white text-sky-800 shadow-xs font-black border border-sky-200'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <LogIn className="w-3.5 h-3.5" />
            <span>Đăng nhập</span>
          </button>
          <button
            type="button"
            onClick={() => handleSwitchTab('register')}
            className={`py-2.5 px-3 rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
              customerAuthTab === 'register'
                ? 'bg-white text-sky-800 shadow-xs font-black border border-sky-200'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <UserPlus className="w-3.5 h-3.5" />
            <span>Đăng ký tài khoản</span>
          </button>
        </div>

        {/* Server offline note */}
        {!isBackendConnected && (
          <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl text-xs font-semibold text-center">
            Không thể kết nối với máy chủ, vui lòng thử lại sau
          </div>
        )}

        {/* Inline Error */}
        {errorMessage && (
          <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl text-xs flex items-center gap-2 font-medium">
            <ShieldAlert className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        {/* TAB 1: LOGIN */}
        {customerAuthTab === 'login' && (
          <form onSubmit={handleLoginSubmit} className="space-y-4 text-xs">
            <div>
              <label className="block font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Tên đăng nhập hoặc Số điện thoại
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={loginIdentifier}
                  onChange={(e) => setLoginIdentifier(e.target.value)}
                  placeholder="Nhập tên đăng nhập hoặc số điện thoại"
                  className="w-full pl-9 pr-3.5 py-2.5 border-2 border-slate-300 rounded-xl bg-white focus:border-sky-500 focus:outline-hidden text-xs font-medium"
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
                  type={showLoginPassword ? 'text' : 'password'}
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  placeholder="Nhập mật khẩu"
                  className="w-full pl-9 pr-9 py-2.5 border-2 border-slate-300 rounded-xl bg-white focus:border-sky-500 focus:outline-hidden text-xs font-medium"
                />
                <button
                  type="button"
                  onClick={() => setShowLoginPassword((prev) => !prev)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  {showLoginPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-3 bg-gradient-to-r from-sky-600 via-sky-700 to-cyan-600 hover:from-sky-700 hover:to-cyan-700 disabled:opacity-60 text-white font-extrabold rounded-xl text-xs shadow-md shadow-sky-600/25 transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
              <span>{isSubmitting ? 'Đang đăng nhập...' : 'Đăng nhập'}</span>
              {!isSubmitting && <ArrowRight className="w-4 h-4" />}
            </button>
          </form>
        )}

        {/* TAB 2: REGISTER */}
        {customerAuthTab === 'register' && (
          <form onSubmit={handleRegisterSubmit} className="space-y-3 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Họ và tên <span className="text-rose-600">*</span>
                </label>
                <div className="relative">
                  <User className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    value={regName}
                    onChange={(e) => setRegName(e.target.value)}
                    placeholder="Nguyễn Văn A"
                    className="w-full pl-8 pr-3 py-2 border-2 border-slate-300 rounded-xl bg-white focus:border-sky-500 focus:outline-hidden text-xs font-medium"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Số điện thoại <span className="text-rose-600">*</span>
                </label>
                <div className="relative">
                  <Phone className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="tel"
                    required
                    value={regPhone}
                    onChange={(e) => setRegPhone(e.target.value)}
                    placeholder="0905 123 456"
                    className="w-full pl-8 pr-3 py-2 border-2 border-slate-300 rounded-xl bg-white focus:border-sky-500 focus:outline-hidden text-xs font-medium"
                  />
                </div>
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="font-bold text-slate-700">
                  Tên đăng nhập <span className="text-rose-600">*</span>
                </label>
                {usernameCheckStatus === 'checking' && (
                  <span className="text-[11px] text-slate-500 flex items-center gap-1">
                    <Loader2 className="w-3 h-3 animate-spin" />
                    Đang kiểm tra...
                  </span>
                )}
                {usernameCheckStatus === 'available' && (
                  <span className="text-[11px] text-emerald-600 font-bold flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3" />
                    Có thể sử dụng
                  </span>
                )}
                {usernameCheckStatus === 'taken' && (
                  <span className="text-[11px] text-rose-600 font-bold">
                    Tên đăng nhập đã tồn tại
                  </span>
                )}
              </div>
              <div className="relative">
                <User className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  required
                  value={regUsername}
                  onChange={(e) => setRegUsername(e.target.value)}
                  placeholder="Viết liền không dấu (VD: nguyenvana)"
                  className={`w-full pl-8 pr-3 py-2 border-2 rounded-xl bg-white focus:outline-hidden text-xs font-medium ${
                    usernameCheckStatus === 'taken'
                      ? 'border-rose-400 focus:border-rose-500'
                      : usernameCheckStatus === 'available'
                      ? 'border-emerald-400 focus:border-emerald-500'
                      : 'border-slate-300 focus:border-sky-500'
                  }`}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Mật khẩu (&ge; 6 ký tự) <span className="text-rose-600">*</span>
                </label>
                <div className="relative">
                  <Lock className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type={showRegPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    value={regPassword}
                    onChange={(e) => setRegPassword(e.target.value)}
                    placeholder="Tối thiểu 6 ký tự"
                    className="w-full pl-8 pr-8 py-2 border-2 border-slate-300 rounded-xl bg-white focus:border-sky-500 focus:outline-hidden text-xs font-medium"
                  />
                  <button
                    type="button"
                    onClick={() => setShowRegPassword((prev) => !prev)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    {showRegPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Xác nhận mật khẩu <span className="text-rose-600">*</span>
                </label>
                <div className="relative">
                  <Lock className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type={showRegConfirmPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    value={regConfirmPassword}
                    onChange={(e) => setRegConfirmPassword(e.target.value)}
                    placeholder="Nhập lại mật khẩu"
                    className="w-full pl-8 pr-8 py-2 border-2 border-slate-300 rounded-xl bg-white focus:border-sky-500 focus:outline-hidden text-xs font-medium"
                  />
                  <button
                    type="button"
                    onClick={() => setShowRegConfirmPassword((prev) => !prev)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    {showRegConfirmPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">
                Địa chỉ <span className="text-slate-400 font-normal">(tùy chọn)</span>
              </label>
              <div className="relative">
                <MapPin className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={regAddress}
                  onChange={(e) => setRegAddress(e.target.value)}
                  placeholder="Số nhà, đường, phường / khách sạn đang lưu trú"
                  className="w-full pl-8 pr-3 py-2 border-2 border-slate-300 rounded-xl bg-white focus:border-sky-500 focus:outline-hidden text-xs font-medium"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isSubmitting || usernameCheckStatus === 'taken'}
              className="w-full py-3 mt-1 bg-gradient-to-r from-sky-600 via-sky-700 to-cyan-600 hover:from-sky-700 hover:to-cyan-700 disabled:opacity-60 text-white font-extrabold rounded-xl text-xs shadow-md shadow-sky-600/25 transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <UserPlus className="w-4 h-4" />}
              <span>{isSubmitting ? 'Đang tạo tài khoản...' : 'Hoàn tất đăng ký'}</span>
            </button>
          </form>
        )}

        {/* Footer subtle link for staff/admin */}
        <div className="pt-3 border-t border-slate-200 text-center">
          <button
            type="button"
            onClick={handleGoToStaffLogin}
            className="text-[11px] font-semibold text-slate-500 hover:text-sky-700 transition-colors cursor-pointer"
          >
            Bạn là nhân viên / quản trị viên?{' '}
            <span className="underline">Đăng nhập trang quản trị &rarr;</span>
          </button>
        </div>
      </div>
    </div>
  );
};
