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
  TimerOff,
  KeyRound,
  Receipt
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { BookingStatus, ContractStatus, OnlineBooking, PricingType } from '../../types';
import {
  fetchMyBookingsFromApi,
  fetchMyContractHistoryFromApi,
  cancelBookingApi,
  CustomerContractHistoryItem,
  UnauthorizedError,
  clearAuthToken
} from '../../services/api';
import { formatVND, formatDateTime, getPricingUnitLabel } from '../../utils/formatters';

interface StatusMeta {
  label: string;
  description: string;
  badgeClass: string;
  icon: React.ComponentType<{ className?: string }>;
}

const BOOKING_STATUS_META: Record<BookingStatus, StatusMeta> = {
  pending_payment: {
    label: 'Chờ thanh toán cọc',
    description: 'Đơn đang chờ thanh toán tiền cọc giữ chỗ.',
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
    icon: Clock
  },
  verifying_payment: {
    label: 'Đang xác minh thanh toán',
    description: 'Hệ thống đang kiểm tra giao dịch chuyển khoản cọc của bạn.',
    badgeClass: 'bg-sky-50 text-sky-800 border-sky-200',
    icon: ShieldCheck
  },
  confirmed: {
    label: 'Đã xác nhận',
    description: 'Đã nhận cọc giữ chỗ và khóa lịch xe thành công.',
    badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    icon: CheckCircle2
  },
  expired: {
    label: 'Hết hạn giữ chỗ',
    description: 'Quá thời gian giữ chỗ thanh toán cọc.',
    badgeClass: 'bg-slate-100 text-slate-700 border-slate-200',
    icon: TimerOff
  },
  cancelled: {
    label: 'Đã hủy',
    description: 'Đơn đặt xe đã được hủy.',
    badgeClass: 'bg-rose-50 text-rose-700 border-rose-200',
    icon: XCircle
  },
  refund_pending: {
    label: 'Chờ hoàn cọc',
    description: 'Đang xử lý hoàn trả tiền cọc về tài khoản của bạn.',
    badgeClass: 'bg-orange-50 text-orange-800 border-orange-200',
    icon: RotateCcw
  },
  refunded: {
    label: 'Đã hoàn cọc',
    description: 'Tiền cọc giữ chỗ đã được hoàn trả hoàn tất.',
    badgeClass: 'bg-teal-50 text-teal-800 border-teal-200',
    icon: CheckCircle2
  }
};

const CONTRACT_STATUS_META: Record<ContractStatus, StatusMeta> = {
  draft: {
    label: 'Bản nháp',
    description: 'Hợp đồng đang được khởi tạo và chờ xác nhận.',
    badgeClass: 'bg-slate-100 text-slate-700 border-slate-200',
    icon: FileText
  },
  confirmed: {
    label: 'Đã xác nhận',
    description: 'Hợp đồng đã xác nhận, sẵn sàng bàn giao xe đúng lịch.',
    badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    icon: CheckCircle2
  },
  rented: {
    label: 'Đang thuê xe',
    description: 'Xe đã được bàn giao và đang trong thời gian thuê.',
    badgeClass: 'bg-sky-50 text-sky-800 border-sky-200',
    icon: KeyRound
  },
  pending_settlement: {
    label: 'Đã trả xe chờ quyết toán',
    description: 'Xe đã được hoàn trả, đang chờ quyết toán và hoàn cọc đảm bảo.',
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
    icon: Receipt
  },
  completed: {
    label: 'Hoàn tất',
    description: 'Hợp đồng đã hoàn tất quyết toán và đóng hồ sơ.',
    badgeClass: 'bg-teal-50 text-teal-800 border-teal-200',
    icon: CheckCircle2
  },
  cancelled: {
    label: 'Đã hủy',
    description: 'Hợp đồng thuê xe đã bị hủy.',
    badgeClass: 'bg-rose-50 text-rose-700 border-rose-200',
    icon: XCircle
  }
};

type UnifiedHistoryKind = 'merged' | 'contract' | 'booking';

interface UnifiedHistoryItem {
  key: string;
  kind: UnifiedHistoryKind;
  contract?: CustomerContractHistoryItem;
  booking?: OnlineBooking;
  vehicleId: string;
  vehicleName?: string;
  plateNumber?: string;
  vehicleImage?: string;
  pricingType: PricingType;
  startDate: string;
  endDate: string;
  rate: number;
  units: number;
  pickupLocation: string;
  returnLocation: string;
  createdAt: string;
  sortTimestamp: number;
  statusMeta: StatusMeta;
}

function mergeBookingsAndContracts(
  bookings: OnlineBooking[],
  contracts: CustomerContractHistoryItem[]
): UnifiedHistoryItem[] {
  const contractById = new Map<string, CustomerContractHistoryItem>();
  for (const c of contracts) {
    if (c.id) {
      contractById.set(c.id, c);
    }
  }

  const matchedContractIds = new Set<string>();
  const items: UnifiedHistoryItem[] = [];

  for (const booking of bookings) {
    const matchedContract =
      booking.contractId && contractById.has(booking.contractId)
        ? contractById.get(booking.contractId)
        : undefined;

    if (matchedContract) {
      matchedContractIds.add(matchedContract.id);
      const contractCreatedMs = Date.parse(matchedContract.createdAt) || 0;
      const bookingCreatedMs = Date.parse(booking.createdAt) || 0;
      const pickupLocation = matchedContract.pickupLocation || booking.pickupLocation || '';
      const returnLocation = matchedContract.returnLocation || '';

      items.push({
        key: `merged:${matchedContract.id}:${booking.id}`,
        kind: 'merged',
        contract: matchedContract,
        booking,
        vehicleId: matchedContract.vehicleId || booking.vehicleId,
        vehicleName: matchedContract.vehicleName || undefined,
        plateNumber: matchedContract.plateNumber || undefined,
        vehicleImage: matchedContract.image || undefined,
        pricingType: matchedContract.pricingType,
        startDate: matchedContract.startDate || booking.startDate,
        endDate: matchedContract.endDate || booking.endDate,
        rate: matchedContract.rate > 0 ? matchedContract.rate : booking.rate,
        units: matchedContract.units > 0 ? matchedContract.units : booking.units,
        pickupLocation,
        returnLocation,
        createdAt: matchedContract.createdAt || booking.createdAt,
        sortTimestamp: Math.max(contractCreatedMs, bookingCreatedMs),
        statusMeta: CONTRACT_STATUS_META[matchedContract.status] || CONTRACT_STATUS_META.confirmed
      });
    } else {
      items.push({
        key: `booking:${booking.id}`,
        kind: 'booking',
        booking,
        vehicleId: booking.vehicleId,
        pricingType: booking.pricingType,
        startDate: booking.startDate,
        endDate: booking.endDate,
        rate: booking.rate,
        units: booking.units,
        pickupLocation: booking.pickupLocation || '',
        returnLocation: '',
        createdAt: booking.createdAt,
        sortTimestamp: Date.parse(booking.createdAt) || 0,
        statusMeta: BOOKING_STATUS_META[booking.status] || BOOKING_STATUS_META.pending_payment
      });
    }
  }

  for (const contract of contracts) {
    if (matchedContractIds.has(contract.id)) continue;
    items.push({
      key: `contract:${contract.id}`,
      kind: 'contract',
      contract,
      vehicleId: contract.vehicleId,
      vehicleName: contract.vehicleName || undefined,
      plateNumber: contract.plateNumber || undefined,
      vehicleImage: contract.image || undefined,
      pricingType: contract.pricingType,
      startDate: contract.startDate,
      endDate: contract.endDate,
      rate: contract.rate,
      units: contract.units,
      pickupLocation: contract.pickupLocation || '',
      returnLocation: contract.returnLocation || '',
      createdAt: contract.createdAt,
      sortTimestamp: Date.parse(contract.createdAt) || 0,
      statusMeta: CONTRACT_STATUS_META[contract.status] || CONTRACT_STATUS_META.confirmed
    });
  }

  items.sort((a, b) => b.sortTimestamp - a.sortTimestamp);
  return items;
}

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

  const [historyItems, setHistoryItems] = useState<UnifiedHistoryItem[]>([]);
  const [loadState, setLoadState] = useState<LoadState>('idle');
  const [errorMessage, setErrorMessage] = useState<string>('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [cancellingBookingId, setCancellingBookingId] = useState<string | null>(null);
  const requestSeqRef = useRef<number>(0);

  const loadRentalHistory = useCallback(async (signal?: AbortSignal) => {
    const seq = ++requestSeqRef.current;
    setLoadState('loading');
    setErrorMessage('');

    try {
      const [bookingsList, contractsList] = await Promise.all([
        fetchMyBookingsFromApi(signal),
        fetchMyContractHistoryFromApi(signal)
      ]);
      if (signal?.aborted || seq !== requestSeqRef.current) return;
      const merged = mergeBookingsAndContracts(bookingsList, contractsList);
      setHistoryItems(merged);
      setLoadState('success');
    } catch (err: unknown) {
      if (signal?.aborted || seq !== requestSeqRef.current) return;
      if (err instanceof UnauthorizedError) {
        clearAuthToken();
        setHistoryItems([]);
        setErrorMessage(err.message);
        setLoadState('unauthorized');
        return;
      }
      const message =
        err instanceof Error && err.message
          ? err.message
          : 'Không thể tải lịch sử đặt xe và hợp đồng của bạn. Vui lòng thử lại.';
      setHistoryItems([]);
      setErrorMessage(message);
      setLoadState('error');
    }
  }, []);

  // Mỗi lần mở trang hoặc khi đổi tài khoản / đăng nhập lại / đăng xuất: xóa dữ liệu cũ và tải lại từ cả 2 API
  useEffect(() => {
    setHistoryItems([]);
    setErrorMessage('');

    if (!isLoggedIn || !currentUser?.id) {
      requestSeqRef.current += 1;
      setLoadState('idle');
      return;
    }

    const controller = new AbortController();
    loadRentalHistory(controller.signal);

    return () => {
      controller.abort();
    };
  }, [isLoggedIn, currentUser?.id, authSessionVersion, loadRentalHistory]);

  const handleCopyCode = (id: string, label = 'mã') => {
    if (!navigator.clipboard) return;
    navigator.clipboard
      .writeText(id)
      .then(() => {
        setCopiedId(id);
        showToast(`Đã sao chép ${label} ${id}`, 'success');
        setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 2000);
      })
      .catch(() => {});
  };

  const handleRetry = () => {
    loadRentalHistory();
  };

  const handleReLogin = () => {
    openCustomerAuthModal('login');
  };

  const handleCancelBooking = async (bookingId: string) => {
    if (cancellingBookingId) return;
    if (!window.confirm(`Bạn có chắc chắn muốn hủy đơn đặt xe ${bookingId}?`)) return;
    setCancellingBookingId(bookingId);
    try {
      const cancelled = await cancelBookingApi(bookingId, 'Khách hàng chủ động hủy đơn');
      const refundText =
        cancelled.refundAmount !== undefined && cancelled.refundAmount !== null
          ? ` Số tiền hoàn: ${formatVND(cancelled.refundAmount)}.`
          : '';
      showToast(`Đã hủy đơn ${cancelled.id}.${refundText}`, 'info');
      await loadRentalHistory();
    } catch (err: unknown) {
      if (err instanceof UnauthorizedError) {
        clearAuthToken();
        setLoadState('unauthorized');
        setErrorMessage(err.message);
        return;
      }
      showToast(
        err instanceof Error && err.message ? err.message : 'Không thể hủy đơn đặt xe. Vui lòng thử lại.',
        'error'
      );
    } finally {
      setCancellingBookingId(null);
    }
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
                Lịch sử đặt xe &amp; hợp đồng
              </h1>
              <p className="text-xs sm:text-sm text-slate-600 mt-0.5 leading-relaxed">
                Theo dõi đầy đủ đơn đặt giữ chỗ trực tuyến và hợp đồng thuê xe gắn với tài khoản của bạn.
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
                      {historyItems.length} lượt thuê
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
              <RefreshCw
                className={`w-3.5 h-3.5 text-sky-600 ${loadState === 'loading' ? 'animate-spin' : ''}`}
              />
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
                Trang này chỉ hiển thị các đơn đặt xe và hợp đồng thuộc tài khoản đã đăng nhập của bạn.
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
          <section className="space-y-4" aria-label="Đang tải lịch sử đặt xe và hợp đồng">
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
              <h2 className="text-lg font-black text-slate-900">Phiên đăng nhập đã hết hạn</h2>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                {errorMessage ||
                  'Vui lòng đăng nhập lại để tiếp tục xem lịch sử đặt xe và hợp đồng của tài khoản.'}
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
          /* State 4: Lỗi tải dữ liệu -> không hiển thị sai 0 lượt */
          <section className="rounded-3xl bg-white border border-rose-200 shadow-xs p-6 sm:p-10 text-center space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center mx-auto">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <div className="space-y-1.5 max-w-md mx-auto">
              <h2 className="text-lg font-black text-slate-900">
                Không thể tải lịch sử đặt xe &amp; hợp đồng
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
        ) : historyItems.length === 0 ? (
          /* State 5: Chưa có lượt thuê nào */
          <section className="rounded-3xl bg-white border border-slate-200/85 shadow-xs p-6 sm:p-10 text-center space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-slate-100 border border-slate-200 text-slate-500 flex items-center justify-center mx-auto">
              <ClipboardList className="w-6 h-6" />
            </div>
            <div className="space-y-1.5 max-w-md mx-auto">
              <h2 className="text-lg font-black text-slate-900">Bạn chưa có lượt thuê xe nào</h2>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                Khi bạn đặt giữ chỗ trực tuyến hoặc ký hợp đồng thuê xe bằng tài khoản này, toàn bộ lịch sử sẽ hiển thị tại đây.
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
          /* State 6: Danh sách lịch sử chung (đơn online + hợp đồng đã gộp theo contractId) */
          <section className="space-y-4" aria-label="Lịch sử đặt xe và hợp đồng của tôi">
            {historyItems.map((item) => {
              const { statusMeta, contract, booking } = item;
              const StatusIcon = statusMeta.icon;
              const fallbackVehicle = vehicles.find((v) => v.id === item.vehicleId);
              const transV = fallbackVehicle ? translateVehicle(fallbackVehicle) : null;
              const displayVehicleName =
                item.vehicleName || fallbackVehicle?.name || `Xe #${item.vehicleId}`;
              const displayPlate = item.plateNumber || fallbackVehicle?.plateNumber || '';
              const displayImage = item.vehicleImage || fallbackVehicle?.image || '';
              const unitLabel = getPricingUnitLabel(item.pricingType);

              const primaryCode = contract ? contract.id : booking?.id || '';
              const primaryCodeLabel = contract ? 'mã hợp đồng' : 'mã đơn';

              const bookingHoldDeposit = booking
                ? booking.bookingDepositPaid > 0
                  ? booking.bookingDepositPaid
                  : booking.bookingDepositRequired
                : 0;

              return (
                <article
                  key={item.key}
                  className="rounded-3xl bg-white border border-slate-200/85 hover:border-sky-300/80 shadow-xs hover:shadow-md transition-all p-5 sm:p-6 space-y-4"
                >
                  {/* Top row: Codes, createdAt, Source badge, Status Badge */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3.5 border-b border-slate-100">
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleCopyCode(primaryCode, primaryCodeLabel)}
                        title={`Sao chép ${primaryCodeLabel}`}
                        className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-sky-50 hover:bg-sky-100 text-sky-900 font-mono text-xs sm:text-sm font-black border border-sky-200/80 transition-colors cursor-pointer"
                      >
                        {contract && <FileText className="w-3.5 h-3.5 text-sky-600 shrink-0" />}
                        <span>{primaryCode}</span>
                        {copiedId === primaryCode ? (
                          <Check className="w-3.5 h-3.5 text-emerald-600" />
                        ) : (
                          <Copy className="w-3.5 h-3.5 text-sky-600" />
                        )}
                      </button>

                      {/* Khi đã gộp đơn online + hợp đồng: hiển thị rõ cả mã đơn online */}
                      {item.kind === 'merged' && booking && (
                        <button
                          type="button"
                          onClick={() => handleCopyCode(booking.id, 'mã đơn online')}
                          title="Sao chép mã đơn đặt online"
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-slate-100 hover:bg-slate-200/70 text-slate-700 font-mono text-[11px] font-bold border border-slate-200 transition-colors cursor-pointer"
                        >
                          <span>Đơn: {booking.id}</span>
                          {copiedId === booking.id ? (
                            <Check className="w-3 h-3 text-emerald-600" />
                          ) : (
                            <Copy className="w-3 h-3 text-slate-500" />
                          )}
                        </button>
                      )}

                      {item.kind === 'contract' && (
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 text-[11px] font-bold border border-indigo-200/80">
                          Hợp đồng trực tiếp
                        </span>
                      )}

                      {item.kind === 'booking' && (
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 text-[11px] font-bold border border-slate-200">
                          Đơn đặt online
                        </span>
                      )}

                      {item.kind === 'booking' && booking?.contractId && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 font-mono text-[11px] font-bold border border-slate-200">
                          <FileText className="w-3 h-3 text-slate-500" />
                          <span>HĐ: {booking.contractId}</span>
                        </span>
                      )}

                      <span className="text-[11px] sm:text-xs text-slate-500 font-medium">
                        {contract ? 'Lập lúc' : 'Đặt lúc'} {formatDateTime(item.createdAt)}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 self-start sm:self-center">
                      {(booking?.noShow || contract?.noShow) && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-extrabold bg-rose-100 text-rose-800 border border-rose-200">
                          <XCircle className="w-3 h-3 shrink-0" />
                          <span>Không đến nhận xe</span>
                        </span>
                      )}
                      <span
                        className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-extrabold border ${statusMeta.badgeClass}`}
                      >
                        <StatusIcon className="w-3.5 h-3.5 shrink-0" />
                        <span>{statusMeta.label}</span>
                      </span>
                    </div>
                  </div>

                  {/* Main grid: Vehicle + Schedule & Locations + Financial Summary */}
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
                    {/* Vehicle info */}
                    <div className="md:col-span-4 flex items-center gap-3.5">
                      <div className="w-24 h-18 rounded-2xl bg-slate-50 border border-slate-200/80 p-1.5 flex items-center justify-center shrink-0 overflow-hidden">
                        {displayImage ? (
                          <img
                            src={displayImage}
                            alt={displayVehicleName}
                            referrerPolicy="no-referrer"
                            className="max-w-full max-h-full w-auto h-auto object-contain"
                          />
                        ) : (
                          <Car className="w-7 h-7 text-slate-400" />
                        )}
                      </div>
                      <div className="min-w-0 space-y-0.5">
                        <h2 className="font-extrabold text-sm sm:text-base text-slate-900 truncate">
                          {displayVehicleName}
                        </h2>
                        {displayPlate ? (
                          <p className="text-xs text-slate-500 truncate">
                            {displayPlate}
                            {transV?.category ? ` · ${transV.category}` : ''}
                          </p>
                        ) : (
                          <p className="text-xs text-slate-500">Mã xe: {item.vehicleId}</p>
                        )}
                        <p className="text-[11px] text-slate-500 leading-snug pt-0.5">
                          {statusMeta.description}
                        </p>
                      </div>
                    </div>

                    {/* Schedule & Pickup / Return Locations */}
                    <div className="md:col-span-5 rounded-2xl bg-slate-50/90 border border-slate-200/70 p-3.5 space-y-2 text-xs">
                      <div className="flex items-start gap-2 text-slate-700">
                        <Calendar className="w-4 h-4 text-sky-600 shrink-0 mt-0.5" />
                        <div className="min-w-0 space-y-0.5">
                          <div className="font-bold text-slate-900">
                            {formatDateTime(item.startDate)} → {formatDateTime(item.endDate)}
                          </div>
                          <div className="text-[11px] text-slate-500 font-medium">
                            Thời lượng:{' '}
                            <strong className="text-slate-700">
                              {item.units} {unitLabel}
                            </strong>
                            {item.rate > 0 && ` · Đơn giá ${formatVND(item.rate)}/${unitLabel}`}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-start gap-2 text-slate-600 pt-1.5 border-t border-slate-200/60">
                        <MapPin className="w-4 h-4 text-sky-600 shrink-0 mt-0.5" />
                        <div className="min-w-0 space-y-0.5 text-[11px] sm:text-xs leading-snug">
                          <p className="break-words">
                            <span className="text-slate-500">Nơi nhận: </span>
                            <span className="font-semibold text-slate-800">
                              {item.pickupLocation || 'Chưa cập nhật'}
                            </span>
                          </p>
                          {(contract || item.returnLocation) && (
                            <p className="break-words">
                              <span className="text-slate-500">Nơi trả: </span>
                              <span className="font-semibold text-slate-800">
                                {item.returnLocation || 'Chưa cập nhật'}
                              </span>
                            </p>
                          )}
                        </div>
                      </div>

                      {booking?.notes && (
                        <p className="text-[11px] text-slate-500 pt-1 border-t border-slate-200/60 leading-snug">
                          Ghi chú: {booking.notes}
                        </p>
                      )}
                    </div>

                    {/* Amounts: clearly distinguish contract security deposit vs online booking hold deposit */}
                    <div className="md:col-span-3 rounded-2xl bg-sky-50/50 border border-sky-100 p-3.5 space-y-1.5 text-xs">
                      {contract ? (
                        <>
                          <div className="flex items-center justify-between md:block md:text-right">
                            <span className="text-[11px] font-semibold text-slate-500 block">
                              Tiền thuê dịch vụ
                            </span>
                            <span className="text-base sm:text-lg font-black font-mono text-slate-900">
                              {formatVND(contract.totalServiceFee)}
                            </span>
                          </div>

                          <div className="pt-1.5 border-t border-sky-200/60 space-y-1 text-[11px]">
                            <div className="flex items-center justify-between gap-2 text-slate-700">
                              <span>Cọc đảm bảo:</span>
                              <span className="font-mono font-bold text-indigo-800">
                                {formatVND(contract.deposit)}
                              </span>
                            </div>
                            {item.kind === 'merged' && bookingHoldDeposit > 0 && (
                              <div className="flex items-center justify-between gap-2 text-slate-600">
                                <span>Cọc giữ chỗ:</span>
                                <span className="font-mono font-bold text-sky-800">
                                  {formatVND(bookingHoldDeposit)}
                                </span>
                              </div>
                            )}
                            {booking && booking.refundAmount !== undefined && booking.refundAmount !== null && (
                              <div className="flex items-center justify-between gap-2 text-emerald-700">
                                <span>Số tiền hoàn cọc:</span>
                                <span className="font-mono font-bold">
                                  {formatVND(booking.refundAmount)}
                                </span>
                              </div>
                            )}
                          </div>
                        </>
                      ) : booking ? (
                        <>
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
                              <span>
                                {booking.bookingDepositPaid > 0 ? 'Cọc giữ chỗ (đã trả):' : 'Cọc giữ chỗ:'}
                              </span>
                              <span className="font-mono font-bold text-sky-800">
                                {formatVND(bookingHoldDeposit)}
                              </span>
                            </div>
                            {booking.refundAmount !== undefined && booking.refundAmount !== null ? (
                              <div className="flex items-center justify-between gap-2 text-emerald-700">
                                <span>Số tiền hoàn cọc:</span>
                                <span className="font-mono font-bold">
                                  {formatVND(booking.refundAmount)}
                                </span>
                              </div>
                            ) : (
                              <div className="flex items-center justify-between gap-2 text-slate-600">
                                <span>Còn lại khi nhận xe:</span>
                                <span className="font-mono font-bold text-slate-800">
                                  {formatVND(booking.remainingAmountDue)}
                                </span>
                              </div>
                            )}
                          </div>

                          {(booking.status === 'pending_payment' ||
                            booking.status === 'verifying_payment' ||
                            booking.status === 'confirmed') && (
                            <div className="pt-2 border-t border-sky-200/60">
                              <button
                                type="button"
                                disabled={cancellingBookingId === booking.id}
                                onClick={() => void handleCancelBooking(booking.id)}
                                className="w-full py-1.5 px-2.5 rounded-lg bg-white hover:bg-rose-50 text-rose-600 border border-rose-200 text-[11px] font-bold transition-colors cursor-pointer disabled:opacity-50"
                              >
                                {cancellingBookingId === booking.id ? 'Đang hủy đơn...' : 'Hủy đơn đặt xe'}
                              </button>
                            </div>
                          )}
                        </>
                      ) : null}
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
