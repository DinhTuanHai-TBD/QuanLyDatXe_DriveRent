import React, { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  X,
  UserCircle2,
  User,
  Phone,
  MapPin,
  Building2,
  Lock,
  Loader2,
  AlertTriangle,
  RefreshCw,
  LogIn,
  Save
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import {
  fetchMyProfileFromApi,
  updateMyProfileApi,
  CustomerProfileData,
  UnauthorizedError,
  ForbiddenError,
  getAuthToken,
  clearAuthToken
} from '../../services/api';

interface CustomerProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
}

type ProfileLoadState = 'idle' | 'loading' | 'ready' | 'unauthorized' | 'error';

export const CustomerProfileModal: React.FC<CustomerProfileModalProps> = ({
  isOpen,
  onClose
}) => {
  const {
    isLoggedIn,
    currentUser,
    authSessionVersion,
    updateCurrentUserProfile,
    openCustomerAuthModal,
    showToast,
    t
  } = useApp();

  const [loadState, setLoadState] = useState<ProfileLoadState>('idle');
  const [loadError, setLoadError] = useState<string>('');
  const [profile, setProfile] = useState<CustomerProfileData | null>(null);

  const [name, setName] = useState<string>('');
  const [address, setAddress] = useState<string>('');
  const [city, setCity] = useState<string>('');

  const [formError, setFormError] = useState<string>('');
  const [isSaving, setIsSaving] = useState<boolean>(false);

  const requestSeqRef = useRef<number>(0);
  const saveInFlightRef = useRef<boolean>(false);
  const activeUserIdRef = useRef<string>(currentUser?.id || '');
  const loadedTokenRef = useRef<string | null>(null);
  const getAbortRef = useRef<AbortController | null>(null);
  const saveAbortRef = useRef<AbortController | null>(null);
  const tRef = useRef(t);
  const onCloseRef = useRef(onClose);

  tRef.current = t;
  onCloseRef.current = onClose;
  activeUserIdRef.current = currentUser?.id || '';

  const resetLocalState = useCallback(() => {
    requestSeqRef.current += 1;
    if (getAbortRef.current) {
      getAbortRef.current.abort();
      getAbortRef.current = null;
    }
    if (saveAbortRef.current) {
      saveAbortRef.current.abort();
      saveAbortRef.current = null;
    }
    loadedTokenRef.current = null;
    saveInFlightRef.current = false;
    setIsSaving(false);
    setLoadState('idle');
    setLoadError('');
    setFormError('');
    setProfile(null);
    setName('');
    setAddress('');
    setCity('');
  }, []);

  const loadProfile = useCallback(async () => {
    if (getAbortRef.current) {
      getAbortRef.current.abort();
      getAbortRef.current = null;
    }

    const controller = new AbortController();
    getAbortRef.current = controller;

    const seq = ++requestSeqRef.current;
    const expectedUserId = activeUserIdRef.current;
    const tokenAtRequest = getAuthToken();

    loadedTokenRef.current = null;
    setLoadState('loading');
    setLoadError('');
    setFormError('');

    try {
      const data = await fetchMyProfileFromApi(controller.signal);
      if (
        controller.signal.aborted ||
        seq !== requestSeqRef.current ||
        expectedUserId !== activeUserIdRef.current
      ) {
        return;
      }

      // Chặn hiển thị nếu id phản hồi khác user hiện tại hoặc token đã bị thay đổi bởi tab khác
      const currentToken = getAuthToken();
      if (!data.id || data.id !== expectedUserId || !tokenAtRequest || currentToken !== tokenAtRequest) {
        loadedTokenRef.current = null;
        setProfile(null);
        setLoadError(
          tRef.current(
            'profile.session_expired_title',
            'Phiên đăng nhập đã thay đổi hoặc hết hạn. Vui lòng đăng nhập lại.'
          )
        );
        setLoadState('unauthorized');
        return;
      }

      loadedTokenRef.current = tokenAtRequest;
      setProfile(data);
      setName(data.name || '');
      setAddress(data.address || '');
      setCity(data.city || '');
      setLoadState('ready');
    } catch (err: unknown) {
      if (controller.signal.aborted || seq !== requestSeqRef.current) return;
      if (err instanceof UnauthorizedError) {
        // Chỉ xóa token nếu vẫn đúng là token đã gửi (không xóa token mới do tab khác đăng nhập)
        if (tokenAtRequest && getAuthToken() === tokenAtRequest) {
          clearAuthToken();
        }
        loadedTokenRef.current = null;
        setProfile(null);
        setLoadError(err.message);
        setLoadState('unauthorized');
        return;
      }
      const message =
        err instanceof Error && err.message
          ? err.message
          : tRef.current('profile.load_error_title', 'Không thể tải thông tin cá nhân');
      loadedTokenRef.current = null;
      setProfile(null);
      setLoadError(message);
      setLoadState('error');
    } finally {
      if (getAbortRef.current === controller) {
        getAbortRef.current = null;
      }
    }
  }, []);

  // Chỉ tải hồ sơ khi mở modal hoặc khi đổi phiên / đổi user (phụ thuộc nguyên thủy ổn định, không reset khi toast tự đóng)
  const currentUserId = currentUser?.id || '';
  const currentUserRole = currentUser?.role || '';

  useEffect(() => {
    if (!isOpen) {
      resetLocalState();
      return;
    }

    if (!isLoggedIn || !currentUserId || currentUserRole !== 'customer') {
      resetLocalState();
      onCloseRef.current();
      return;
    }

    loadProfile();

    return () => {
      if (getAbortRef.current) {
        getAbortRef.current.abort();
        getAbortRef.current = null;
      }
      if (saveAbortRef.current) {
        saveAbortRef.current.abort();
        saveAbortRef.current = null;
      }
    };
  }, [isOpen, isLoggedIn, currentUserId, currentUserRole, authSessionVersion, loadProfile, resetLocalState]);

  // Ẩn thanh header & bottom nav khi modal đang mở + hỗ trợ phím ESC
  useEffect(() => {
    if (!isOpen) return;
    document.body.classList.add('popup-modal-open');

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !saveInFlightRef.current) {
        onCloseRef.current();
      }
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.classList.remove('popup-modal-open');
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  const handleClose = () => {
    if (saveInFlightRef.current) return;
    onClose();
  };

  const handleReLogin = () => {
    if (saveInFlightRef.current) return;
    onClose();
    openCustomerAuthModal('login');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saveInFlightRef.current || isSaving || loadState !== 'ready') return;

    const trimmedName = name.trim();
    const trimmedAddress = address.trim();
    const trimmedCity = city.trim();

    if (!trimmedName) {
      setFormError(t('profile.validation_name_required', 'Vui lòng nhập họ và tên.'));
      return;
    }
    if (trimmedName.length > 255) {
      setFormError(t('profile.validation_name_max', 'Họ và tên tối đa 255 ký tự.'));
      return;
    }
    if (trimmedAddress.length > 500) {
      setFormError(t('profile.validation_address_max', 'Địa chỉ tối đa 500 ký tự.'));
      return;
    }
    if (trimmedCity.length > 100) {
      setFormError(t('profile.validation_city_max', 'Tỉnh / Thành phố tối đa 100 ký tự.'));
      return;
    }

    const expectedUserId = activeUserIdRef.current;
    const tokenAtSave = getAuthToken();

    // Chặn lưu nếu token đã thay đổi so với lúc tải hồ sơ (ví dụ đổi tài khoản ở tab khác), không xóa token mới
    if (!tokenAtSave || !loadedTokenRef.current || tokenAtSave !== loadedTokenRef.current) {
      setLoadError(
        t('profile.session_expired_title', 'Phiên đăng nhập đã thay đổi hoặc hết hạn. Vui lòng đăng nhập lại.')
      );
      setLoadState('unauthorized');
      return;
    }

    const seq = requestSeqRef.current;
    const controller = new AbortController();
    saveAbortRef.current = controller;
    saveInFlightRef.current = true;
    setIsSaving(true);
    setFormError('');

    try {
      const updated = await updateMyProfileApi(
        {
          name: trimmedName,
          address: trimmedAddress,
          city: trimmedCity
        },
        controller.signal
      );

      if (
        controller.signal.aborted ||
        seq !== requestSeqRef.current ||
        expectedUserId !== activeUserIdRef.current ||
        getAuthToken() !== tokenAtSave ||
        (updated.id && updated.id !== expectedUserId)
      ) {
        return;
      }

      // Chỉ cập nhật thông tin User an toàn vào AppContext/localStorage, không lưu address/city vào localStorage
      updateCurrentUserProfile({
        id: updated.id,
        username: updated.username,
        name: updated.name,
        role: updated.role,
        roleTitle: updated.roleTitle,
        phone: updated.phone,
        customerId: updated.customerId
      });

      showToast(
        t('profile.save_success', 'Đã cập nhật thông tin cá nhân thành công!'),
        'success'
      );
      saveInFlightRef.current = false;
      setIsSaving(false);
      onCloseRef.current();
    } catch (err: unknown) {
      if (controller.signal.aborted || seq !== requestSeqRef.current) return;
      saveInFlightRef.current = false;
      setIsSaving(false);

      if (err instanceof UnauthorizedError) {
        if (getAuthToken() === tokenAtSave) {
          clearAuthToken();
        }
        loadedTokenRef.current = null;
        setLoadError(err.message);
        setLoadState('unauthorized');
        return;
      }
      if (err instanceof ForbiddenError) {
        setFormError(err.message);
        return;
      }
      const message =
        err instanceof Error && err.message
          ? err.message
          : 'Không thể cập nhật thông tin cá nhân. Vui lòng thử lại.';
      setFormError(message);
    } finally {
      if (saveAbortRef.current === controller) {
        saveAbortRef.current = null;
      }
      if (seq === requestSeqRef.current) {
        saveInFlightRef.current = false;
        setIsSaving(false);
      }
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="customer-profile-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onClick={handleClose}
          role="dialog"
          aria-modal="true"
          aria-labelledby="customer-profile-modal-title"
          className="fixed inset-0 z-[60] bg-slate-950/65 backdrop-blur-md flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 10 }}
            transition={{ type: 'spring', stiffness: 360, damping: 28 }}
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl max-w-lg w-full border border-slate-200/90 shadow-[0_24px_60px_rgba(15,23,42,0.22)] overflow-hidden flex flex-col max-h-[90vh]"
          >
            {/* Header */}
            <div className="px-5 sm:px-6 py-4 sm:py-5 border-b border-slate-200/80 flex items-center justify-between gap-3 bg-white shrink-0">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-2xl bg-sky-50 border border-sky-200/80 text-sky-700 flex items-center justify-center shrink-0">
                  <UserCircle2 className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <h3
                    id="customer-profile-modal-title"
                    className="font-black text-slate-900 text-base sm:text-lg leading-tight truncate"
                  >
                    {t('profile.modal_title', 'Thông tin cá nhân')}
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5 leading-snug">
                    {t('profile.modal_subtitle', 'Xem và cập nhật hồ sơ khách hàng của bạn')}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={handleClose}
                disabled={isSaving}
                aria-label="Đóng"
                className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Body */}
            <div className="p-5 sm:p-6 overflow-y-auto flex-1">
              {loadState === 'loading' && (
                <div className="space-y-4" aria-label="Đang tải thông tin cá nhân">
                  <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <div className="h-3 w-24 rounded skeleton-shimmer" />
                      <div className="h-5 w-32 rounded skeleton-shimmer" />
                    </div>
                    <div className="space-y-1.5">
                      <div className="h-3 w-24 rounded skeleton-shimmer" />
                      <div className="h-5 w-36 rounded skeleton-shimmer" />
                    </div>
                  </div>
                  <div className="space-y-3">
                    <div className="space-y-1.5">
                      <div className="h-3.5 w-24 rounded skeleton-shimmer" />
                      <div className="h-11 w-full rounded-xl skeleton-shimmer" />
                    </div>
                    <div className="space-y-1.5">
                      <div className="h-3.5 w-20 rounded skeleton-shimmer" />
                      <div className="h-11 w-full rounded-xl skeleton-shimmer" />
                    </div>
                    <div className="space-y-1.5">
                      <div className="h-3.5 w-28 rounded skeleton-shimmer" />
                      <div className="h-11 w-full rounded-xl skeleton-shimmer" />
                    </div>
                  </div>
                </div>
              )}

              {loadState === 'unauthorized' && (
                <div className="py-5 text-center space-y-4">
                  <div className="w-12 h-12 rounded-2xl bg-amber-50 border border-amber-200 text-amber-700 flex items-center justify-center mx-auto">
                    <AlertTriangle className="w-6 h-6" />
                  </div>
                  <div className="space-y-1.5 max-w-sm mx-auto">
                    <h4 className="text-base font-black text-slate-900">
                      {t('profile.session_expired_title', 'Phiên đăng nhập đã hết hạn')}
                    </h4>
                    <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                      {loadError}
                    </p>
                  </div>
                  <div className="flex items-center justify-center gap-2.5 pt-1">
                    <button
                      type="button"
                      onClick={handleClose}
                      className="min-h-[44px] px-4 py-2.5 rounded-xl bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-xs font-bold transition-colors cursor-pointer"
                    >
                      {t('profile.btn_cancel', 'Hủy')}
                    </button>
                    <button
                      type="button"
                      onClick={handleReLogin}
                      className="btn-sheen min-h-[44px] px-5 py-2.5 rounded-xl bg-sky-700 hover:bg-sky-800 text-white text-xs font-bold inline-flex items-center gap-2 shadow-sm transition-colors cursor-pointer"
                    >
                      <LogIn className="w-4 h-4" />
                      <span>{t('profile.btn_relogin', 'Đăng nhập lại')}</span>
                    </button>
                  </div>
                </div>
              )}

              {loadState === 'error' && (
                <div className="py-5 text-center space-y-4">
                  <div className="w-12 h-12 rounded-2xl bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center mx-auto">
                    <AlertTriangle className="w-6 h-6" />
                  </div>
                  <div className="space-y-1.5 max-w-sm mx-auto">
                    <h4 className="text-base font-black text-slate-900">
                      {t('profile.load_error_title', 'Không thể tải thông tin cá nhân')}
                    </h4>
                    <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                      {loadError}
                    </p>
                  </div>
                  <div className="flex items-center justify-center gap-2.5 pt-1">
                    <button
                      type="button"
                      onClick={handleClose}
                      className="min-h-[44px] px-4 py-2.5 rounded-xl bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-xs font-bold transition-colors cursor-pointer"
                    >
                      {t('profile.btn_cancel', 'Hủy')}
                    </button>
                    <button
                      type="button"
                      onClick={() => loadProfile()}
                      className="btn-sheen min-h-[44px] px-5 py-2.5 rounded-xl bg-sky-700 hover:bg-sky-800 text-white text-xs font-bold inline-flex items-center gap-2 shadow-sm transition-colors cursor-pointer"
                    >
                      <RefreshCw className="w-4 h-4" />
                      <span>{t('profile.btn_retry', 'Thử lại')}</span>
                    </button>
                  </div>
                </div>
              )}

              {loadState === 'ready' && profile && (
                <form onSubmit={handleSubmit} className="space-y-4" noValidate>
                  {/* Read-only account identifiers */}
                  <div className="p-3.5 sm:p-4 rounded-2xl bg-slate-50/90 border border-slate-200/80 space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="space-y-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] font-bold text-slate-500 flex items-center gap-1">
                            <User className="w-3.5 h-3.5 text-slate-400" />
                            <span>{t('profile.username_label', 'Tên đăng nhập')}</span>
                          </span>
                          <span className="text-[10px] font-semibold text-slate-500 bg-white px-1.5 py-0.5 rounded border border-slate-200 inline-flex items-center gap-1">
                            <Lock className="w-2.5 h-2.5" />
                            {t('profile.readonly_badge', 'Chỉ xem')}
                          </span>
                        </div>
                        <p className="text-xs sm:text-sm font-mono font-bold text-slate-800 truncate">
                          {profile.username || '—'}
                        </p>
                      </div>

                      <div className="space-y-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] font-bold text-slate-500 flex items-center gap-1">
                            <Phone className="w-3.5 h-3.5 text-slate-400" />
                            <span>{t('profile.phone_label', 'Số điện thoại')}</span>
                          </span>
                          <span className="text-[10px] font-semibold text-slate-500 bg-white px-1.5 py-0.5 rounded border border-slate-200 inline-flex items-center gap-1">
                            <Lock className="w-2.5 h-2.5" />
                            {t('profile.readonly_badge', 'Chỉ xem')}
                          </span>
                        </div>
                        <p className="text-xs sm:text-sm font-mono font-bold text-slate-800 truncate">
                          {profile.phone || '—'}
                        </p>
                      </div>
                    </div>
                    <p className="text-[11px] text-slate-500 leading-snug pt-2 border-t border-slate-200/70">
                      {t('profile.phone_hint', 'Liên kết trực tiếp với lịch sử đặt xe của bạn')}
                    </p>
                  </div>

                  {/* Inline form error */}
                  {formError && (
                    <div
                      role="alert"
                      className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-start gap-2"
                    >
                      <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                      <span>{formError}</span>
                    </div>
                  )}

                  {/* Editable fields */}
                  <div className="space-y-3.5">
                    {/* Họ và tên */}
                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <label
                          htmlFor="customer-profile-name"
                          className="text-xs font-bold text-slate-800 flex items-center gap-1"
                        >
                          <span>{t('profile.name_label', 'Họ và tên')}</span>
                          <span className="text-rose-500 font-black">*</span>
                        </label>
                        <span className="text-[10px] font-mono text-slate-400">
                          {name.length}/255
                        </span>
                      </div>
                      <input
                        id="customer-profile-name"
                        type="text"
                        required
                        maxLength={255}
                        disabled={isSaving}
                        value={name}
                        onChange={(e) => {
                          setName(e.target.value);
                          if (formError) setFormError('');
                        }}
                        placeholder={t('profile.name_placeholder', 'Nhập họ và tên của bạn')}
                        className="w-full px-3.5 py-2.5 bg-white border border-slate-200/90 rounded-xl text-xs sm:text-sm font-semibold text-slate-900 focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20 focus:outline-hidden transition-all placeholder:text-slate-400 placeholder:font-normal disabled:bg-slate-50 disabled:text-slate-500"
                      />
                    </div>

                    {/* Địa chỉ */}
                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <label
                          htmlFor="customer-profile-address"
                          className="text-xs font-bold text-slate-800 flex items-center gap-1.5"
                        >
                          <MapPin className="w-3.5 h-3.5 text-sky-600" />
                          <span>{t('profile.address_label', 'Địa chỉ')}</span>
                        </label>
                        <span className="text-[10px] font-mono text-slate-400">
                          {address.length}/500
                        </span>
                      </div>
                      <input
                        id="customer-profile-address"
                        type="text"
                        maxLength={500}
                        disabled={isSaving}
                        value={address}
                        onChange={(e) => {
                          setAddress(e.target.value);
                          if (formError) setFormError('');
                        }}
                        placeholder={t(
                          'profile.address_placeholder',
                          'Số nhà, tên đường, phường/xã (tùy chọn)'
                        )}
                        className="w-full px-3.5 py-2.5 bg-white border border-slate-200/90 rounded-xl text-xs sm:text-sm font-medium text-slate-900 focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20 focus:outline-hidden transition-all placeholder:text-slate-400 disabled:bg-slate-50 disabled:text-slate-500"
                      />
                    </div>

                    {/* Tỉnh / Thành phố */}
                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <label
                          htmlFor="customer-profile-city"
                          className="text-xs font-bold text-slate-800 flex items-center gap-1.5"
                        >
                          <Building2 className="w-3.5 h-3.5 text-sky-600" />
                          <span>{t('profile.city_label', 'Tỉnh / Thành phố')}</span>
                        </label>
                        <span className="text-[10px] font-mono text-slate-400">
                          {city.length}/100
                        </span>
                      </div>
                      <input
                        id="customer-profile-city"
                        type="text"
                        maxLength={100}
                        disabled={isSaving}
                        value={city}
                        onChange={(e) => {
                          setCity(e.target.value);
                          if (formError) setFormError('');
                        }}
                        placeholder={t(
                          'profile.city_placeholder',
                          'Ví dụ: Khánh Hòa, TP. Hồ Chí Minh...'
                        )}
                        className="w-full px-3.5 py-2.5 bg-white border border-slate-200/90 rounded-xl text-xs sm:text-sm font-medium text-slate-900 focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20 focus:outline-hidden transition-all placeholder:text-slate-400 disabled:bg-slate-50 disabled:text-slate-500"
                      />
                    </div>
                  </div>

                  {/* Footer Actions */}
                  <div className="pt-3 border-t border-slate-100 flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-2.5">
                    <button
                      type="button"
                      onClick={handleClose}
                      disabled={isSaving}
                      className="min-h-[44px] px-5 py-2.5 rounded-xl bg-white hover:bg-slate-50 text-slate-700 border border-slate-200/90 text-xs sm:text-sm font-bold transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {t('profile.btn_cancel', 'Hủy')}
                    </button>
                    <button
                      type="submit"
                      disabled={isSaving}
                      className="btn-sheen min-h-[44px] px-6 py-2.5 rounded-xl bg-sky-700 hover:bg-sky-800 active:scale-[0.98] text-white text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 shadow-sm transition-all cursor-pointer disabled:opacity-65 disabled:cursor-wait"
                    >
                      {isSaving ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          <span>{t('profile.btn_saving', 'Đang lưu...')}</span>
                        </>
                      ) : (
                        <>
                          <Save className="w-4 h-4" />
                          <span>{t('profile.btn_save', 'Lưu thay đổi')}</span>
                        </>
                      )}
                    </button>
                  </div>
                </form>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
