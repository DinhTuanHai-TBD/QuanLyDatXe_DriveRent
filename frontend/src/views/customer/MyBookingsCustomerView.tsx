import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  ClipboardList,
  Calendar,
  MapPin,
  Car,
  RefreshCw,
  Clock,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  RotateCcw,
  ShieldCheck,
  LogIn,
  UserPlus,
  Copy,
  Check,
  FileText,
  ArrowRight,
  TimerOff
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { BookingStatus, OnlineBooking } from '../../types';
import {
  fetchMyBookingsFromApi,
  UnauthorizedError,
  clearAuthToken
} from '../../services/api';
import { formatVND, formatDateTime, getPricingUnitLabel } from '../../utils/formatters';

interface StatusMeta {
  label: string;
  description: string;
  badgeClass: string;
  dotClass: string;
  icon: React.ComponentType<{ className?: string }>;
}

const BOOKING_STATUS_META: Record<BookingStatus, StatusMeta> = {
  pending_payment: {
    label: 'Chờ thanh toán cọc',
    description: 'Đơn đang chờ thanh toán tiền cọc giữ chỗ.',
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
    dotClass: 'bg-amber-500',
    icon: Clock
  },
  verifying_payment: {
    label: 'Đang xác minh thanh toán',
    description: 'Hệ thống đang kiểm tra giao dịch chuyển khoản cọc của bạn.',
    badgeClass: 'bg-sky-50 text-sky-800 border-sky-200',
    dotClass: 'bg-sky-500',
    icon: ShieldCheck
  },
  confirmed: {
    label: 'Đã xác nhận',
    description: 'Đã nhận cọc và khóa lịch xe thành công.',
    badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    dotClass: 'bg-emerald-500',
    icon: CheckCircle2
  },
  expired: {
    label: 'Hết hạn giữ chỗ',
    description: 'Quá thời gian giữ chỗ thanh toán cọc.',
    badgeClass: 'bg-slate-100 text-slate-700 border-slate-200',
    dotClass: 'bg-slate-400',
    icon: TimerOff
  },
  cancelled: {
    label: 'Đã hủy',
    description: 'Đơn đặt xe đã được hủy.',
    badgeClass: 'bg-rose-50 text-rose-700 border-rose-200',
    dotClass: 'bg-rose-500',
    icon: XCircle
  },
  refund_pending: {
    label: 'Chờ hoàn cọc',
    description: 'Đang xử lý hoàn trả tiền cọc về tài khoản của bạn.',
    badgeClass: 'bg-orange-50 text-orange-800 border-orange-200',
    dotClass: 'bg-orange-500',
    icon: RotateCcw
  },
  refunded: {
    label: 'Đã hoàn cọc',
    description: 'Tiền cọc giữ chỗ đã được hoàn trả hoàn tất.',
    badgeClass: 'bg-teal-50 text-teal-800 border-teal-200',
    dotClass: 'bg-teal-500',
    icon: CheckCircle2
  }
};

type LoadState = 'idle' | 'loading' | 'success' | 'unauthorized' | 'error';

export const MyBookingsCustomerView: React.FC = () => {
  const {
    isLoggedIn,
    currentUser,
    authSessionVersion,
    vehicles,
    setCustomerTab,
    openCustomerAuthModal,
    showToast,
    translateVehicle
  } = useApp();

  const [bookings, setBookings] = useState<OnlineBooking[]>([]);
  const [loadState, setLoadState] = useState<LoadState>('idle');
  const [errorMessage, setErrorMessage] = useState<string>('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const requestSeqRef = useRef<number>(0);

  const loadMyBookings = useCallback(
    async (signal?: AbortSignal) => {
      const seq = ++requestSeqRef.current;
      setLoadState('loading');
      setErrorMessage('');

      try {
        const list = await fetchMyBookingsFromApi(signal);
        if (signal?.aborted || seq !== requestSeqRef.current) return;
        setBookings(list);
        setLoadState('success');
      } catch (err: unknown) {
        if (signal?.aborted || seq !== requestSeqRef.current) return;
        if (err instanceof UnauthorizedError) {
          clearAuthToken();
          setBookings([]);
          setErrorMessage(err.message);
          setLoadState('unauthorized');
          return;
        }
        const message =
          err instanceof Error && err.message
            ? err.message
            : 'Không thể tải danh sách đơn đặt xe của bạn. Vui lòng thử lại.';
        setBookings([]);
        setErrorMessage(message);
        setLoadState('error');
      }
    },
    []
  );

  // Mỗi lần mở trang hoặc khi đổi tài khoản / đăng nhập lại / đăng xuất: xóa dữ liệu cũ và tải lại từ API riêng
  useEffect(() => {
    setBookings([]);
    setErrorMessage('');

    if (!isLoggedIn || !currentUser?.id) {
      requestSeqRef.current += 1;
      setLoadState('idle');
      return;
    }

    const controller = new AbortController();
    loadMyBookings(controller.signal);

    return () => {
      controller.abort();
    };
  }, [isLoggedIn, currentUser?.id, authSessionVersion, loadMyBookings]);

  const handleCopyBookingId = (id: string) => {
    if (!navigator.clipboard) return;
    navigator.clipboard.writeText(id).then(() => {
      setCopiedId(id);
      showToast(`Đã sao chép mã đơn ${id}`, 'success');
      setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 2000);
    }).catch(() => {});
  };

  const handleRetry = () => {
    loadMyBookings();
  };

  const handleReLogin = () => {
    openCustomerAuthModal('login');
  };

  return (
    <div className="min-h-[75vh] pb-16 sm:pb-24">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pt-4 sm:pt-8 space-y-6">
        {/* Header section */}
        <section className="rounded-3xl bg-white/95 border border-slate-200/85 shadow-xs p-5 sm:p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5 min-w-0">
            <div className="w-11 h-11 rounded-2xl bg-sky-50 border border-sky-200/80 text-sky-700 flex items-center justify-center shrink-0">
              <ClipboardList className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                Đơn đặt xe của tôi
              </h1>
              <p className="text-xs sm:text-sm text-slate-600 mt-0.5 leading-relaxed">
                Lịch sử đặt xe gắn với tài khoản của bạn, cập nhật trực tiếp trạng thái từng đơn.
              </p>
              {isLoggedIn && currentUser?.id && (
                <div className="flex flex-wrap items-center gap-2 mt-2.5 text-xs">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-sky-50 text-sky-900 font-bold border border-sky-200/80">
                    <span>{currentUser.name}</span>
                  </span>
                  {currentUser.phone && (
                    <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 font-mono font-semibold border border-slate-200/80">
                      {currentUser.phone}
                    </span>
                  )}
                  {loadState === 'success' && (
                    <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-slate-50 text-slate-600 font-semibold border border-slate-200/80">
                      {bookings.length} đơn
                    </span>
                  )}
                </div>
              )}
            </div>
          </div>

          {isLoggedIn && currentUser?.id && loadState !== 'unauthorized' && (
            <button
              type="button"
              onClick={handleRetry}
              disabled={loadState === 'loading'}
              className="self-start sm:self-center inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white hover:bg-sky-50 text-slate-700 hover:text-sky-800 border border-slate-200/90 hover:border-sky-300 text-xs font-bold transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed shrink-0"
            >
              <RefreshCw className={`w-3.5 h-3.5 text-sky-600 ${loadState === 'loading' ? 'animate-spin' : ''}`} />
              <span>Làm mới</span>
            </button>
          )}
        </section>

        {/* State 1: Chưa đăng nhập */}
        {!isLoggedIn || !currentUser?.id ? (
          <section className="rounded-3xl bg-white border border-slate-200/85 shadow-xs p-6 sm:p-10 text-center space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-sky-50 border border-sky-200 text-sky-700 flex items-center justify-center mx-auto">
              <LogIn className="w-6 h-6" />
            </div>
            <div className="space-y-1.5 max-w-md mx-auto">
              <h2 className="text-lg font-black text-slate-900">
                Đăng nhập để xem lịch sử đặt xe của bạn
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                Trang này chỉ hiển thị các đơn đặt xe thuộc tài khoản đã đăng nhập của bạn.
              </p>
            </div>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => openCustomerAuthModal('login')}
                className="btn-sheen w-full sm:w-auto min-h-[44px] px-6 py-2.5 rounded-xl bg-sky-700 hover:bg-sky-800 text-white text-xs sm:text-sm font-bold flex items-center justify-center gap-2 shadow-sm transition-colors cursor-pointer"
              >
                <LogIn className="w-4 h-4" />
                <span>Đăng nhập ngay</span>
              </button>
              <button
                type="button"
                onClick={() => openCustomerAuthModal('register')}
                className="w-full sm:w-auto min-h-[44px] px-5 py-2.5 rounded-xl bg-white hover:bg-slate-50 text-slate-700 border border-slate-200/90 text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <UserPlus className="w-4 h-4 text-sky-600" />
                <span>Tạo tài khoản</span>
              </button>
            </div>
          </section>
        ) : loadState === 'loading' ? (
          /* State 2: Đang tải */
          <section className="space-y-4" aria-label="Đang tải danh sách đơn đặt xe">
            {[0, 1, 2].map((idx) => (
              <div
                key={idx}
                className="rounded-3xl bg-white border border-slate-200/85 p-5 sm:p-6 space-y-4 shadow-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 pb-3.5 border-b border-slate-100">
                  <div className="flex items-center gap-2.5">
                    <div className="h-6 w-32 rounded-lg skeleton-shimmer" />
                    <div className="h-4 w-28 rounded-md skeleton-shimmer" />
                  </div>
                  <div className="h-7 w-36 rounded-full skeleton-shimmer" />
                </div>
                <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
                  <div className="md:col-span-4 flex items-center gap-3.5">
                    <div className="w-24 h-18 rounded-2xl skeleton-shimmer shrink-0" />
                    <div className="space-y-2 flex-1">
                      <div className="h-4 w-3/4 rounded skeleton-shimmer" />
                      <div className="h-3.5 w-1/2 rounded skeleton-shimmer" />
                    </div>
                  </div>
                  <div className="md:col-span-5 space-y-2">
                    <div className="h-4 w-4/5 rounded skeleton-shimmer" />
                    <div className="h-3.5 w-3/4 rounded skeleton-shimmer" />
                  </div>
                  <div className="md:col-span-3 space-y-2 md:text-right">
                    <div className="h-5 w-28 md:ml-auto rounded skeleton-shimmer" />
                    <div className="h-3.5 w-24 md:ml-auto rounded skeleton-shimmer" />
                  </div>
                </div>
              </div>
            ))}
          </section>
        ) : loadState === 'unauthorized' ? (
          /* State 3: Hết phiên / 401 -> mời đăng nhập lại */
          <section className="rounded-3xl bg-white border border-amber-200 shadow-xs p-6 sm:p-10 text-center space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-amber-50 border border-amber-200 text-amber-700 flex items-center justify-center mx-auto">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <div className="space-y-1.5 max-w-md mx-auto">
              <h2 className="text-lg font-black text-slate-900">
                Phiên đăng nhập đã hết hạn
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                {errorMessage || 'Vui lòng đăng nhập lại để tiếp tục xem lịch sử đơn đặt xe của tài khoản.'}
              </p>
            </div>
            <div className="pt-1 flex justify-center">
              <button
                type="button"
                onClick={handleReLogin}
                className="btn-sheen min-h-[44px] px-6 py-2.5 rounded-xl bg-sky-700 hover:bg-sky-800 text-white text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 shadow-sm transition-colors cursor-pointer"
              >
                <LogIn className="w-4 h-4" />
                <span>Đăng nhập lại</span>
              </button>
            </div>
          </section>
        ) : loadState === 'error' ? (
          /* State 4: Lỗi tải dữ liệu -> hiển thị lỗi & nút thử lại, không chuyển sang tra cứu công khai */
          <section className="rounded-3xl bg-white border border-rose-200 shadow-xs p-6 sm:p-10 text-center space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center mx-auto">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <div className="space-y-1.5 max-w-md mx-auto">
              <h2 className="text-lg font-black text-slate-900">
                Không thể tải danh sách đơn đặt xe
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                {errorMessage || 'Đã xảy ra lỗi khi kết nối máy chủ. Vui lòng thử tải lại.'}
              </p>
            </div>
            <div className="pt-1 flex justify-center">
              <button
                type="button"
                onClick={handleRetry}
                className="btn-sheen min-h-[44px] px-6 py-2.5 rounded-xl bg-sky-700 hover:bg-sky-800 text-white text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 shadow-sm transition-colors cursor-pointer"
              >
                <RefreshCw className="w-4 h-4" />
                <span>Thử lại</span>
              </button>
            </div>
          </section>
        ) : bookings.length === 0 ? (
          /* State 5: Chưa có đơn nào */
          <section className="rounded-3xl bg-white border border-slate-200/85 shadow-xs p-6 sm:p-10 text-center space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-slate-100 border border-slate-200 text-slate-500 flex items-center justify-center mx-auto">
              <ClipboardList className="w-6 h-6" />
            </div>
            <div className="space-y-1.5 max-w-md mx-auto">
              <h2 className="text-lg font-black text-slate-900">
                Bạn chưa có đơn đặt xe nào
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                Khi bạn đặt giữ chỗ ô tô hoặc xe máy bằng số điện thoại của tài khoản này, toàn bộ lịch sử đơn sẽ hiển thị tại đây.
              </p>
            </div>
            <div className="pt-1 flex justify-center">
              <button
                type="button"
                onClick={() => {
                  setCustomerTab('vehicles');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="btn-sheen group min-h-[44px] px-6 py-2.5 rounded-xl bg-sky-700 hover:bg-sky-800 text-white text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 shadow-sm transition-colors cursor-pointer"
              >
                <Car className="w-4 h-4" />
                <span>Xem xe và đặt ngay</span>
                <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5" />
              </button>
            </div>
          </section>
        ) : (
          /* State 6: Danh sách đơn đặt xe của tài khoản */
          <section className="space-y-4" aria-label="Danh sách đơn đặt xe của tôi">
            {bookings.map((booking) => {
              const statusMeta =
                BOOKING_STATUS_META[booking.status] || BOOKING_STATUS_META.pending_payment;
              const StatusIcon = statusMeta.icon;
              const vehicle = vehicles.find((v) => v.id === booking.vehicleId);
              const transV = vehicle ? translateVehicle(vehicle) : null;
              const unitLabel = getPricingUnitLabel(booking.pricingType);
              const depositDisplay =
                booking.bookingDepositPaid > 0
                  ? booking.bookingDepositPaid
                  : booking.bookingDepositRequired;

              return (
                <article
                  key={booking.id}
                  className="rounded-3xl bg-white border border-slate-200/85 hover:border-sky-300/80 shadow-xs hover:shadow-md transition-all p-5 sm:p-6 space-y-4"
                >
                  {/* Top row: Booking ID, createdAt, Status Badge */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3.5 border-b border-slate-100">
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleCopyBookingId(booking.id)}
                        title="Sao chép mã đơn"
                        className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-sky-50 hover:bg-sky-100 text-sky-900 font-mono text-xs sm:text-sm font-black border border-sky-200/80 transition-colors cursor-pointer"
                      >
                        <span>{booking.id}</span>
                        {copiedId === booking.id ? (
                          <Check className="w-3.5 h-3.5 text-emerald-600" />
                        ) : (
                          <Copy className="w-3.5 h-3.5 text-sky-600" />
                        )}
                      </button>

                      <span className="text-[11px] sm:text-xs text-slate-500 font-medium">
                        Đặt lúc {formatDateTime(booking.createdAt)}
                      </span>

                      {booking.contractId && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 font-mono text-[11px] font-bold border border-slate-200">
                          <FileText className="w-3 h-3 text-slate-500" />
                          <span>HĐ: {booking.contractId}</span>
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-2 self-start sm:self-center">
                      <span
                        className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-extrabold border ${statusMeta.badgeClass}`}
                      >
                        <StatusIcon className="w-3.5 h-3.5 shrink-0" />
                        <span>{statusMeta.label}</span>
                      </span>
                    </div>
                  </div>

                  {/* Main grid: Vehicle + Rental Schedule + Financial Summary */}
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
                    {/* Vehicle info */}
                    <div className="md:col-span-4 flex items-center gap-3.5">
                      <div className="w-24 h-18 rounded-2xl bg-slate-50 border border-slate-200/80 p-1.5 flex items-center justify-center shrink-0 overflow-hidden">
                        {vehicle?.image ? (
                          <img
                            src={vehicle.image}
                            alt={vehicle.name}
                            referrerPolicy="no-referrer"
                            className="max-w-full max-h-full w-auto h-auto object-contain"
                          />
                        ) : (
                          <Car className="w-7 h-7 text-slate-400" />
                        )}
                      </div>
                      <div className="min-w-0 space-y-0.5">
                        <h2 className="font-extrabold text-sm sm:text-base text-slate-900 truncate">
                          {vehicle ? vehicle.name : `Xe #${booking.vehicleId}`}
                        </h2>
                        {vehicle ? (
                          <p className="text-xs text-slate-500 truncate">
                            {vehicle.plateNumber}
                            {transV?.category ? ` · ${transV.category}` : ''}
                          </p>
                        ) : (
                          <p className="text-xs text-slate-500">Mã xe: {booking.vehicleId}</p>
                        )}
                        <p className="text-[11px] text-slate-500 leading-snug pt-0.5">
                          {statusMeta.description}
                        </p>
                      </div>
                    </div>

                    {/* Schedule & Pickup Location */}
                    <div className="md:col-span-5 rounded-2xl bg-slate-50/90 border border-slate-200/70 p-3.5 space-y-2 text-xs">
                      <div className="flex items-start gap-2 text-slate-700">
                        <Calendar className="w-4 h-4 text-sky-600 shrink-0 mt-0.5" />
                        <div className="min-w-0 space-y-0.5">
                          <div className="font-bold text-slate-900">
                            {formatDateTime(booking.startDate)} → {formatDateTime(booking.endDate)}
                          </div>
                          <div className="text-[11px] text-slate-500 font-medium">
                            Thời lượng: <strong className="text-slate-700">{booking.units} {unitLabel}</strong>
                            {booking.rate > 0 && ` · Đơn giá ${formatVND(booking.rate)}/${unitLabel}`}
                          </div>
                        </div>
                      </div>

                      {booking.pickupLocation && (
                        <div className="flex items-start gap-2 text-slate-600 pt-1.5 border-t border-slate-200/60">
                          <MapPin className="w-4 h-4 text-sky-600 shrink-0 mt-0.5" />
                          <span className="leading-snug">{booking.pickupLocation}</span>
                        </div>
                      )}

                      {booking.notes && (
                        <p className="text-[11px] text-slate-500 pt-1 border-t border-slate-200/60 leading-snug">
                          Ghi chú: {booking.notes}
                        </p>
                      )}
                    </div>

                    {/* Amounts */}
                    <div className="md:col-span-3 rounded-2xl bg-sky-50/50 border border-sky-100 p-3.5 space-y-1.5 text-xs">
                      <div className="flex items-center justify-between md:block md:text-right">
                        <span className="text-[11px] font-semibold text-slate-500 block">
                          Tổng tiền dự kiến
                        </span>
                        <span className="text-base sm:text-lg font-black font-mono text-slate-900">
                          {formatVND(booking.totalEstimatedAmount)}
                        </span>
                      </div>

                      <div className="pt-1.5 border-t border-sky-200/60 space-y-1 text-[11px]">
                        <div className="flex items-center justify-between gap-2 text-slate-600">
                          <span>{booking.bookingDepositPaid > 0 ? 'Đã đặt cọc:' : 'Cọc giữ chỗ:'}</span>
                          <span className="font-mono font-bold text-sky-800">
                            {formatVND(depositDisplay)}
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-2 text-slate-600">
                          <span>Còn lại khi nhận xe:</span>
                          <span className="font-mono font-bold text-slate-800">
                            {formatVND(booking.remainingAmountDue)}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </section>
        )}
      </div>
    </div>
  );
};
