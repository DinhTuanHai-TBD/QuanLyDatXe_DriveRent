import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useApp } from '../../context/AppContext';
import { PickupQueueItem } from '../../types';
import {
  fetchPickupQueueApi,
  extendPickupQueueItemApi,
  markPickupQueueNoShowApi
} from '../../services/api';
import {
  Car,
  CheckCircle,
  Clock,
  Wrench,
  AlertTriangle,
  ArrowUpRight,
  Plus,
  Calendar,
  DollarSign,
  ShieldCheck,
  ChevronRight,
  TrendingUp,
  FileText,
  User,
  Phone,
  RefreshCw,
  Loader2,
  XCircle
} from 'lucide-react';
import {
  formatVND,
  formatDate,
  formatDateTime,
  formatTimeOnly,
  getVehicleStatusBadge,
  getContractStatusBadge
} from '../../utils/formatters';

export const DashboardView: React.FC = () => {
  const {
    vehicles,
    contracts,
    onlineBookings,
    maintenanceTasks,
    setIsCreateContractOpen,
    setActiveTab,
    setSelectedContractId,
    setSelectedVehicleId,
    setIsHandoverModalOpen,
    setIsReturnModalOpen,
    setIsSettlementModalOpen,
    setActiveContractForAction,
    verifyOnlineBookingPayment,
    cancelOnlineBooking,
    refreshData,
    showToast
  } = useApp();

  // Danh sách chờ nhận xe & cảnh báo trễ (tự làm mới định kỳ 30 giây)
  const [pickupQueue, setPickupQueue] = useState<PickupQueueItem[]>([]);
  const [queueLoading, setQueueLoading] = useState(false);
  const [queueError, setQueueError] = useState('');
  const [queueActionId, setQueueActionId] = useState<string | null>(null);
  const [unreachableChecked, setUnreachableChecked] = useState<Record<string, boolean>>({});
  const [confirmingBookingId, setConfirmingBookingId] = useState<string | null>(null);
  const [highlightedQueueKey, setHighlightedQueueKey] = useState<string | null>(null);
  const pickupCardRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const highlightTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (highlightTimerRef.current !== null) {
        window.clearTimeout(highlightTimerRef.current);
      }
    };
  }, []);

  const loadPickupQueue = useCallback(async (silent = false) => {
    if (!silent) setQueueLoading(true);
    setQueueError('');
    try {
      const items = await fetchPickupQueueApi();
      setPickupQueue(items);
    } catch (err: unknown) {
      setQueueError(
        err instanceof Error && err.message ? err.message : 'Không thể tải danh sách chờ nhận xe.'
      );
    } finally {
      if (!silent) setQueueLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadPickupQueue(false);
    const intervalId = window.setInterval(() => {
      void loadPickupQueue(true);
      void refreshData();
    }, 30000);
    return () => window.clearInterval(intervalId);
  }, [loadPickupQueue]);

  const handleExtendPickup = async (item: PickupQueueItem, minutes = 30) => {
    const key = `${item.kind}:${item.id}`;
    setQueueActionId(key);
    try {
      await extendPickupQueueItemApi(item.kind, item.id, minutes);
      showToast(`Đã gia hạn chờ nhận xe +${minutes} phút cho ${item.id}.`, 'success');
      await Promise.all([loadPickupQueue(true), refreshData()]);
    } catch (err: unknown) {
      showToast(
        err instanceof Error && err.message ? err.message : 'Không thể gia hạn chờ nhận xe.',
        'error'
      );
    } finally {
      setQueueActionId(null);
    }
  };

  const handleMarkNoShow = async (item: PickupQueueItem) => {
    const key = `${item.kind}:${item.id}`;
    if (!item.canMarkNoShow) {
      showToast('Chưa quá hạn đánh dấu không đến nhận xe.', 'warning');
      return;
    }
    if (!unreachableChecked[key]) {
      showToast('Vui lòng xác nhận đã liên hệ khách nhưng không được trước khi đánh dấu không đến.', 'warning');
      return;
    }
    setQueueActionId(key);
    try {
      await markPickupQueueNoShowApi(item.kind, item.id);
      setUnreachableChecked((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
      showToast(`Đã đánh dấu không đến và giải phóng xe cho ${item.id}.`, 'info');
      await Promise.all([loadPickupQueue(true), refreshData()]);
    } catch (err: unknown) {
      showToast(
        err instanceof Error && err.message ? err.message : 'Không thể đánh dấu không đến.',
        'error'
      );
    } finally {
      setQueueActionId(null);
    }
  };

  const verifyingBookings = onlineBookings.filter((b) => b.status === 'verifying_payment');
  const nowMs = Date.now();
  const isLatePickupItem = (item: PickupQueueItem, currentMs: number) =>
    Boolean(item.canMarkNoShow || (item.warningAt && currentMs >= Date.parse(item.warningAt)));
  const firstLatePickupItem = pickupQueue.find((item) => isLatePickupItem(item, nowMs));
  const lateWarningCount = pickupQueue.filter((item) => isLatePickupItem(item, nowMs)).length;

  const handleJumpToFirstLatePickup = () => {
    const currentNow = Date.now();
    const targetItem =
      pickupQueue.find((item) => isLatePickupItem(item, currentNow)) ?? firstLatePickupItem;
    if (!targetItem) return;

    const targetKey = `${targetItem.kind}:${targetItem.id}`;
    const cardEl = pickupCardRefs.current[targetKey];
    if (!cardEl) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    cardEl.scrollIntoView({
      behavior: prefersReducedMotion ? 'auto' : 'smooth',
      block: 'start'
    });
    cardEl.focus({ preventScroll: true });

    setHighlightedQueueKey(targetKey);
    if (highlightTimerRef.current !== null) {
      window.clearTimeout(highlightTimerRef.current);
    }
    highlightTimerRef.current = window.setTimeout(() => {
      setHighlightedQueueKey((current) => (current === targetKey ? null : current));
      highlightTimerRef.current = null;
    }, 2500);
  };

  // Metrics
  const totalVehicles = vehicles.length;
  const availableVehicles = vehicles.filter((v) => v.status === 'available').length;
  const rentedVehicles = vehicles.filter((v) => v.status === 'rented').length;
  const maintenanceVehicles = vehicles.filter((v) => v.status === 'maintenance').length;

  // Financial Summary
  // 1. Tiền thuê dịch vụ (tổng tiền thuê của các hợp đồng không bị hủy)
  const nonCancelledContracts = contracts.filter((c) => c.status !== 'cancelled');
  const totalRentalRevenue = nonCancelledContracts.reduce((sum, c) => {
    return sum + (c.finalSettlement ? c.finalSettlement.totalServiceFee : c.totalServiceFee);
  }, 0);

  // 2. Khoản đã thu thực tế từ khách
  const totalCollected = nonCancelledContracts.reduce((sum, c) => {
    if (c.finalSettlement) {
      // Khi đã quyết toán: tiền dịch vụ thực tế đã được thanh toán
      return sum + c.finalSettlement.totalServiceFee;
    }
    return sum + c.amountPaid;
  }, 0);

  // 3. Tiền cọc đang giữ (chỉ của các hợp đồng đang thuê hoặc đã xác nhận hoặc chờ quyết toán)
  const heldDeposits = contracts
    .filter((c) => c.status === 'rented' || c.status === 'confirmed' || c.status === 'pending_settlement')
    .reduce((sum, c) => sum + (c.deposit || 0), 0);

  // 4. Công nợ (khoản chưa thanh toán của các hợp đồng đang hoạt động/chờ quyết toán)
  const totalReceivables = nonCancelledContracts
    .filter((c) => c.status !== 'completed')
    .reduce((sum, c) => {
      const remaining = c.totalServiceFee - c.amountPaid;
      return sum + Math.max(0, remaining);
    }, 0);

  // Today's schedule (pickups & returns scheduled for today)
  // Dynamic current local date
  const todayStr = new Date().toISOString().split('T')[0];
  const todayPickups = contracts.filter((c) => {
    const isToday = c.startDate.startsWith(todayStr);
    return isToday && (c.status === 'confirmed' || c.status === 'draft');
  });

  const todayReturns = contracts.filter((c) => {
    const isToday = c.endDate.startsWith(todayStr);
    return isToday && c.status === 'rented';
  });

  // Overdue contracts (rented contracts past endDate)
  const now = new Date();
  const overdueContracts = contracts.filter((c) => {
    if (c.status !== 'rented') return false;
    return new Date(c.endDate) < now;
  });

  // Upcoming / Overdue maintenance
  const urgentMaintenanceTasks = maintenanceTasks.filter(
    (m) => m.status === 'overdue' || m.status === 'in_progress'
  );

  return (
    <div className="space-y-6">
      {/* Top Banner: Title & Primary Action */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight">Tổng quan cửa hàng</h2>
          <p className="text-sm text-slate-500">
            Cập nhật tình hình xe, lịch giao nhận hôm nay và luồng tài chính
          </p>
        </div>

        <button
          onClick={() => setIsCreateContractOpen(true)}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-orange-500 hover:bg-orange-600 active:bg-orange-700 text-white font-bold rounded-xl shadow-sm shadow-orange-500/20 transition-all focus:outline-hidden focus:ring-2 focus:ring-orange-400/40 cursor-pointer"
        >
          <Plus className="w-5 h-5 stroke-[2.5]" />
          <span>Tạo hợp đồng</span>
        </button>
      </div>

      {/* Cảnh báo trễ nhận xe & Danh sách chờ nhận xe + Đơn chờ xác nhận cọc */}
      {(lateWarningCount > 0 || pickupQueue.length > 0 || verifyingBookings.length > 0 || queueError) && (
        <div className="space-y-4">
          {lateWarningCount > 0 && (
            <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-300 text-amber-900 text-xs flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 font-bold">
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                <span>
                  Có {lateWarningCount} lượt đặt/hợp đồng đang trễ giờ nhận xe cần liên hệ khách!
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleJumpToFirstLatePickup}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-600 text-white border border-amber-700 font-bold text-[11px] hover:bg-amber-700 focus:outline-hidden focus:ring-2 focus:ring-amber-500/50 cursor-pointer"
                >
                  <span>Xem ngay</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => void loadPickupQueue(false)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-amber-300 text-amber-900 font-bold text-[11px] hover:bg-amber-100 cursor-pointer"
                >
                  <RefreshCw className={`w-3 h-3 ${queueLoading ? 'animate-spin' : ''}`} />
                  <span>Làm mới</span>
                </button>
              </div>
            </div>
          )}

          {/* Đơn online khách đã báo chuyển khoản -> Chờ staff/admin xác nhận */}
          {verifyingBookings.length > 0 && (
            <div className="bg-white rounded-2xl border border-sky-200 shadow-2xs p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-sky-900 flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-sky-600" />
                  <span>Đơn online chờ xác nhận cọc ({verifyingBookings.length})</span>
                </h3>
              </div>
              <div className="space-y-2">
                {verifyingBookings.map((b) => {
                  const veh = vehicles.find((v) => v.id === b.vehicleId);
                  const isBusy = confirmingBookingId === b.id;
                  return (
                    <div
                      key={b.id}
                      className="p-3 rounded-xl bg-sky-50/50 border border-sky-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                    >
                      <div className="space-y-0.5 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono font-black text-sky-900">{b.id}</span>
                          <span className="font-bold text-slate-900">{b.customerName}</span>
                          <a
                            href={`tel:${b.customerPhone}`}
                            className="inline-flex items-center gap-1 text-sky-700 font-mono font-semibold hover:underline"
                          >
                            <Phone className="w-3 h-3" />
                            <span>{b.customerPhone}</span>
                          </a>
                        </div>
                        <p className="text-[11px] text-slate-600">
                          {veh?.name || b.vehicleId} · Nhận {formatDateTime(b.startDate)} · Cọc giữ chỗ:{' '}
                          <strong className="font-mono text-slate-900">
                            {formatVND(b.bookingDepositRequired)}
                          </strong>
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={async () => {
                            setConfirmingBookingId(b.id);
                            try {
                              await verifyOnlineBookingPayment(b.id, 'Chuyển khoản');
                              await loadPickupQueue(true);
                            } finally {
                              setConfirmingBookingId(null);
                            }
                          }}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold text-xs cursor-pointer"
                        >
                          {isBusy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle className="w-3.5 h-3.5" />}
                          <span>Xác nhận cọc</span>
                        </button>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={async () => {
                            setConfirmingBookingId(b.id);
                            try {
                              await cancelOnlineBooking(b.id, 'Nhân viên hủy đơn chưa nhận được cọc');
                              await loadPickupQueue(true);
                            } finally {
                              setConfirmingBookingId(null);
                            }
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white hover:bg-rose-50 text-rose-600 border border-rose-200 font-semibold text-xs cursor-pointer"
                        >
                          <XCircle className="w-3.5 h-3.5" />
                          <span>Hủy</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Danh sách chờ nhận xe từ GET /api/pickup-policy/queue */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-800 flex items-center gap-1.5">
                <Clock className="w-4 h-4 text-sky-600" />
                <span>Danh sách chờ nhận xe ({pickupQueue.length})</span>
              </h3>
              <button
                type="button"
                onClick={() => void loadPickupQueue(false)}
                disabled={queueLoading}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-50 hover:bg-slate-100 border border-slate-200 text-[11px] font-bold text-slate-700 cursor-pointer"
              >
                <RefreshCw className={`w-3 h-3 text-sky-600 ${queueLoading ? 'animate-spin' : ''}`} />
                <span>Làm mới</span>
              </button>
            </div>

            {queueError ? (
              <p className="text-xs text-rose-600 font-semibold">{queueError}</p>
            ) : pickupQueue.length === 0 ? (
              <p className="text-xs text-slate-500">Hiện không có đơn/hợp đồng nào đang chờ nhận xe.</p>
            ) : (
              <div className="space-y-2.5">
                {pickupQueue.map((item) => {
                  const key = `${item.kind}:${item.id}`;
                  const isBusy = queueActionId === key;
                  const isWarning = item.warningAt ? nowMs >= Date.parse(item.warningAt) : false;
                  const isHighlighted = highlightedQueueKey === key;

                  return (
                    <div
                      key={key}
                      ref={(el) => {
                        pickupCardRefs.current[key] = el;
                      }}
                      tabIndex={-1}
                      className={`p-3.5 rounded-xl border text-xs space-y-2.5 scroll-mt-24 outline-hidden focus-visible:ring-2 focus-visible:ring-amber-500 transition-shadow motion-reduce:transition-none ${
                        isHighlighted
                          ? 'ring-2 ring-amber-500 ring-offset-2 bg-amber-100/70 border-amber-400'
                          : item.canMarkNoShow
                          ? 'bg-rose-50/50 border-rose-200'
                          : isWarning
                          ? 'bg-amber-50/50 border-amber-200'
                          : 'bg-slate-50/70 border-slate-200'
                      }`}
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div className="space-y-0.5 min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono font-black text-slate-900">{item.id}</span>
                            <span
                              className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                                item.kind === 'contract'
                                  ? 'bg-indigo-50 text-indigo-700 border-indigo-200'
                                  : 'bg-sky-50 text-sky-700 border-sky-200'
                              }`}
                            >
                              {item.kind === 'contract' ? 'Hợp đồng' : 'Đơn online'}
                            </span>
                            {item.canMarkNoShow ? (
                              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-rose-100 text-rose-700">
                                Quá hạn nhận xe
                              </span>
                            ) : isWarning ? (
                              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800">
                                Trễ giờ nhận
                              </span>
                            ) : null}
                            {item.extensionMinutes > 0 && (
                              <span className="text-[10px] font-semibold text-sky-700">
                                Đã gia hạn +{item.extensionMinutes} phút
                              </span>
                            )}
                          </div>
                          <p className="text-slate-700">
                            <strong>{item.customerName}</strong> · {item.vehicleName} · Hẹn nhận:{' '}
                            <strong>{formatDateTime(item.startDate)}</strong>
                          </p>
                          <p className="text-[11px] text-slate-500">
                            Cảnh báo: {formatDateTime(item.warningAt)} · Hạn không đến:{' '}
                            {formatDateTime(item.noShowAt)}
                            {item.bookingDepositPaid > 0 && (
                              <>
                                {' '}· Cọc giữ chỗ: <strong className="font-mono">{formatVND(item.bookingDepositPaid)}</strong>
                                {' '}· Hoàn nếu không đến: <strong className="font-mono">{formatVND(item.refundIfNoShow)}</strong>
                              </>
                            )}
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          {item.customerPhone && (
                            <a
                              href={`tel:${item.customerPhone}`}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white hover:bg-sky-50 border border-slate-200 text-sky-700 font-bold text-[11px]"
                            >
                              <Phone className="w-3.5 h-3.5" />
                              <span>Gọi {item.customerPhone}</span>
                            </a>
                          )}
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void handleExtendPickup(item, 30)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white hover:bg-sky-50 border border-sky-200 text-sky-800 font-bold text-[11px] cursor-pointer disabled:opacity-50"
                          >
                            <Clock className="w-3.5 h-3.5" />
                            <span>Gia hạn +30p</span>
                          </button>
                        </div>
                      </div>

                      {item.canMarkNoShow && (
                        <div className="pt-2 border-t border-rose-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                          <label className="inline-flex items-center gap-2 text-[11px] font-semibold text-rose-900 cursor-pointer select-none">
                            <input
                              type="checkbox"
                              checked={Boolean(unreachableChecked[key])}
                              onChange={(e) =>
                                setUnreachableChecked((prev) => ({
                                  ...prev,
                                  [key]: e.target.checked
                                }))
                              }
                              className="w-3.5 h-3.5 rounded border-rose-300 text-rose-600 focus:ring-rose-500 cursor-pointer"
                            />
                            <span>Xác nhận đã liên hệ khách nhưng không liên lạc được</span>
                          </label>
                          <button
                            type="button"
                            disabled={isBusy || !unreachableChecked[key]}
                            onClick={() => void handleMarkNoShow(item)}
                            className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold text-[11px] cursor-pointer shrink-0"
                          >
                            {isBusy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <XCircle className="w-3.5 h-3.5" />}
                            <span>Đánh dấu không đến &amp; giải phóng xe</span>
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Fleet Stats Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total */}
        <div
          onClick={() => setActiveTab('fleet')}
          className="bg-white p-4 sm:p-5 rounded-2xl border-2 border-slate-300 shadow-xs hover:shadow-md transition-all cursor-pointer group"
        >
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-600">Tổng số xe</span>
            <div className="w-8 h-8 rounded-xl bg-slate-100 flex items-center justify-center text-slate-700 group-hover:bg-slate-200 transition-colors">
              <Car className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-slate-900 font-mono tabular-nums">
              {totalVehicles}
            </span>
            <span className="text-xs font-semibold text-slate-600">xe đang quản lý</span>
          </div>
          <div className="mt-2 text-[11px] text-slate-500 font-medium">
            Bao gồm {vehicles.filter((v) => v.type === 'car').length} ô tô & {vehicles.filter((v) => v.type === 'motorbike').length} xe máy
          </div>
        </div>

        {/* Available */}
        <div
          onClick={() => setActiveTab('fleet')}
          className="bg-white p-4 sm:p-5 rounded-2xl border-2 border-emerald-300 shadow-xs hover:shadow-md hover:border-emerald-400 transition-all cursor-pointer group"
        >
          <div className="flex items-center justify-between text-emerald-700 mb-2">
            <span className="text-xs font-bold uppercase tracking-wider text-emerald-800">Sẵn sàng</span>
            <div className="w-8 h-8 rounded-xl bg-emerald-50 flex items-center justify-center text-emerald-700 group-hover:bg-emerald-100 transition-colors">
              <CheckCircle className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-emerald-700 font-mono tabular-nums">
              {availableVehicles}
            </span>
            <span className="text-xs font-semibold text-emerald-800">
              ({totalVehicles > 0 ? Math.round((availableVehicles / totalVehicles) * 100) : 0}%)
            </span>
          </div>
          <div className="mt-2 text-[11px] text-emerald-700 font-medium">
            Có thể ký hợp đồng & giao khách ngay
          </div>
        </div>

        {/* Rented - Ocean Blue Theme */}
        <div
          onClick={() => setActiveTab('fleet')}
          className="bg-white p-4 sm:p-5 rounded-2xl border-2 border-sky-300 shadow-xs hover:shadow-md hover:border-sky-400 transition-all cursor-pointer group"
        >
          <div className="flex items-center justify-between text-sky-700 mb-2">
            <span className="text-xs font-bold uppercase tracking-wider text-sky-800">Đang cho thuê</span>
            <div className="w-8 h-8 rounded-xl bg-sky-50 flex items-center justify-center text-sky-700 group-hover:bg-sky-100 transition-colors">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-sky-700 font-mono tabular-nums">
              {rentedVehicles}
            </span>
            <span className="text-xs font-semibold text-sky-800">
              ({totalVehicles > 0 ? Math.round((rentedVehicles / totalVehicles) * 100) : 0}%)
            </span>
          </div>
          <div className="mt-2 text-[11px] text-sky-700 font-medium">
            Khách đang lưu hành trên đường
          </div>
        </div>

        {/* Maintenance */}
        <div
          onClick={() => setActiveTab('maintenance')}
          className="bg-white p-4 sm:p-5 rounded-2xl border-2 border-amber-300 shadow-xs hover:shadow-md hover:border-amber-400 transition-all cursor-pointer group"
        >
          <div className="flex items-center justify-between text-amber-700 mb-2">
            <span className="text-xs font-bold uppercase tracking-wider text-amber-800">Đang bảo dưỡng</span>
            <div className="w-8 h-8 rounded-lg bg-amber-100 flex items-center justify-center text-amber-800 group-hover:bg-amber-200 transition-colors">
              <Wrench className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-amber-700 font-mono tabular-nums">
              {maintenanceVehicles}
            </span>
            <span className="text-xs font-semibold text-amber-800">
              ({totalVehicles > 0 ? Math.round((maintenanceVehicles / totalVehicles) * 100) : 0}%)
            </span>
          </div>
          <div className="mt-2 text-[11px] text-amber-700 font-medium">
            Tại xưởng kiểm tra kỹ thuật
          </div>
        </div>
      </div>

      {/* Financial Summary Strip (Deposit Isolated!) */}
      <div className="bg-white p-5 rounded-xl border-2 border-slate-300 shadow-2xs">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
              Tóm tắt luồng tài chính
            </h3>
            <p className="text-xs text-slate-500">
              Tiền cọc giữ riêng, không tính lẫn vào doanh thu thuê
            </p>
          </div>
          <button
            onClick={() => setActiveTab('finance')}
            className="text-xs font-semibold text-sky-600 hover:text-sky-700 flex items-center gap-1 transition-colors"
          >
            <span>Chi tiết thu chi</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 pt-1">
          {/* Rental fee */}
          <div className="p-3.5 rounded-lg bg-slate-50 border-2 border-slate-300">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block mb-1">
              Tiền thuê dịch vụ
            </span>
            <p className="text-lg sm:text-xl font-extrabold text-slate-900 font-mono tabular-nums">
              {formatVND(totalRentalRevenue)}
            </p>
            <span className="text-[11px] text-slate-500">Tổng giá trị hợp đồng</span>
          </div>

          {/* Collected */}
          <div className="p-3.5 rounded-lg bg-emerald-50/60 border-2 border-emerald-300">
            <span className="text-[11px] font-bold text-emerald-800 uppercase tracking-wider block mb-1">
              Khoản đã thu
            </span>
            <p className="text-lg sm:text-xl font-extrabold text-emerald-700 font-mono tabular-nums">
              {formatVND(totalCollected)}
            </p>
            <span className="text-[11px] text-emerald-800">Tiền thuê đã nhận thực tế</span>
          </div>

          {/* Deposit Held (Isolated!) */}
          <div className="p-3.5 rounded-lg bg-indigo-50/70 border-2 border-indigo-300">
            <div className="flex items-center justify-between mb-1">
              <span className="text-[11px] font-bold text-indigo-900 uppercase tracking-wider">
                Tiền cọc đang giữ
              </span>
              <span className="text-[10px] bg-indigo-200 text-indigo-900 font-bold px-1.5 py-0.2 rounded">
                Tách riêng
              </span>
            </div>
            <p className="text-lg sm:text-xl font-extrabold text-indigo-700 font-mono tabular-nums">
              {formatVND(heldDeposits)}
            </p>
            <span className="text-[11px] text-indigo-700">Tài sản đảm bảo của khách</span>
          </div>

          {/* Receivables */}
          <div className="p-3.5 rounded-lg bg-amber-50/60 border-2 border-amber-300">
            <span className="text-[11px] font-bold text-amber-800 uppercase tracking-wider block mb-1">
              Công nợ cần thu
            </span>
            <p className="text-lg sm:text-xl font-extrabold text-amber-700 font-mono tabular-nums">
              {formatVND(totalReceivables)}
            </p>
            <span className="text-[11px] text-amber-800">Khoản thu khi trả xe</span>
          </div>
        </div>
      </div>

      {/* Operational Schedule & Critical Alerts Split */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Today's Pickups and Returns (2 Cols) */}
        <div className="lg:col-span-2 space-y-6">
          {/* Today Pickups */}
          <div className="bg-white p-5 rounded-xl border-2 border-slate-300 shadow-2xs">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <div className="w-2.5 h-2.5 rounded-full bg-sky-600" />
                <h3 className="font-bold text-sm text-slate-900">
                  Lịch giao xe hôm nay ({todayPickups.length})
                </h3>
              </div>
              <span className="text-xs text-slate-500 font-medium">Hôm nay: {formatDate(todayStr)}</span>
            </div>

            {todayPickups.length === 0 ? (
              <div className="py-6 text-center text-xs text-slate-500">
                Không có lịch giao xe mới trong hôm nay.
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {todayPickups.map((c) => {
                  const vehicle = vehicles.find((v) => v.id === c.vehicleId);
                  return (
                    <div key={c.id} className="py-3.5 flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-lg overflow-hidden bg-slate-100 shrink-0 border border-slate-200">
                          <img
                            src={vehicle?.image}
                            alt={vehicle?.name}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-sm text-slate-900">{vehicle?.name}</span>
                            <span className="text-xs font-mono font-bold px-1.5 py-0.5 rounded bg-slate-100 text-slate-700">
                              {vehicle?.plateNumber}
                            </span>
                          </div>
                          <p className="text-xs text-slate-500">
                            Giờ giao: <span className="font-bold text-slate-700">{formatTimeOnly(c.startDate)}</span> · HĐ: {c.id}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => {
                            setActiveContractForAction(c);
                            setIsHandoverModalOpen(true);
                          }}
                          className="px-3.5 py-1.5 text-xs font-bold rounded-xl bg-orange-500 hover:bg-orange-600 active:bg-orange-700 text-white shadow-sm shadow-orange-500/20 transition-all cursor-pointer"
                        >
                          Bàn giao xe
                        </button>
                        <button
                          onClick={() => {
                            setSelectedContractId(c.id);
                            setActiveTab('contracts');
                          }}
                          className="px-2.5 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50"
                        >
                          Chi tiết
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Today Returns */}
          <div className="bg-white p-5 rounded-xl border-2 border-slate-300 shadow-2xs">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <div className="w-2.5 h-2.5 rounded-full bg-emerald-600" />
                <h3 className="font-bold text-sm text-slate-900">
                  Lịch nhận trả xe hôm nay ({todayReturns.length})
                </h3>
              </div>
              <span className="text-xs text-slate-500 font-medium">Khách hoàn trả phương tiện</span>
            </div>

            {todayReturns.length === 0 ? (
              <div className="py-6 text-center text-xs text-slate-500">
                Không có lịch nhận xe đến hạn hôm nay.
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {todayReturns.map((c) => {
                  const vehicle = vehicles.find((v) => v.id === c.vehicleId);
                  return (
                    <div key={c.id} className="py-3.5 flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-lg overflow-hidden bg-slate-100 shrink-0 border border-slate-200">
                          <img
                            src={vehicle?.image}
                            alt={vehicle?.name}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-sm text-slate-900">{vehicle?.name}</span>
                            <span className="text-xs font-mono font-bold px-1.5 py-0.5 rounded bg-slate-100 text-slate-700">
                              {vehicle?.plateNumber}
                            </span>
                          </div>
                          <p className="text-xs text-slate-500">
                            Hẹn trả lúc: <span className="font-bold text-emerald-700">{formatTimeOnly(c.endDate)}</span> · HĐ: {c.id}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => {
                            setActiveContractForAction(c);
                            setIsReturnModalOpen(true);
                          }}
                          className="px-3 py-1.5 text-xs font-bold rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white shadow-2xs transition-colors"
                        >
                          Nhận xe
                        </button>
                        <button
                          onClick={() => {
                            setSelectedContractId(c.id);
                            setActiveTab('contracts');
                          }}
                          className="px-2.5 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50"
                        >
                          Chi tiết
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Operational Alerts & Warnings (1 Col) */}
        <div className="space-y-6">
          <div className="bg-white p-5 rounded-xl border-2 border-slate-300 shadow-2xs">
            <h3 className="font-bold text-sm text-slate-900 pb-3 border-b border-slate-100 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-rose-600" />
              Cảnh báo cần giải quyết
            </h3>

            <div className="space-y-3 mt-3">
              {/* Overdue alert */}
              {overdueContracts.length > 0 && (
                <div className="p-3 rounded-lg bg-rose-50 border border-rose-200">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-rose-700 flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-rose-600" />
                      Hợp đồng quá hạn ({overdueContracts.length})
                    </span>
                    <button
                      onClick={() => setActiveTab('contracts')}
                      className="text-[11px] font-bold text-rose-700 underline"
                    >
                      Xử lý
                    </button>
                  </div>
                  <p className="text-xs text-rose-900 mt-1">
                    Khách chưa hoàn trả xe đúng cam kết. Cần liên hệ nhắc nhở hoặc tính phí gia hạn.
                  </p>
                </div>
              )}

              {/* Maintenance alerts */}
              {urgentMaintenanceTasks.length > 0 && (
                <div className="p-3 rounded-lg bg-amber-50 border border-amber-200">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-amber-800 flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-amber-600" />
                      Bảo dưỡng & Sửa chữa ({urgentMaintenanceTasks.length})
                    </span>
                    <button
                      onClick={() => setActiveTab('maintenance')}
                      className="text-[11px] font-bold text-amber-800 underline"
                    >
                      Xem xưởng
                    </button>
                  </div>
                  <p className="text-xs text-amber-900 mt-1">
                    Xe đang ở xưởng sửa chữa hoặc đã đến số km cần thay dầu/lốp.
                  </p>
                </div>
              )}

              {/* Unsettled contracts */}
              {contracts.filter((c) => c.status === 'pending_settlement').length > 0 && (
                <div className="p-3 rounded-lg bg-sky-50 border border-sky-200">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-sky-800 flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-sky-600" />
                      Chờ quyết toán cọc ({contracts.filter((c) => c.status === 'pending_settlement').length})
                    </span>
                    <button
                      onClick={() => setActiveTab('contracts')}
                      className="text-[11px] font-bold text-sky-700 underline"
                    >
                      Quyết toán
                    </button>
                  </div>
                  <p className="text-xs text-sky-950 mt-1">
                    Xe đã nhận lại về bãi, cần đối chiếu hư hỏng và hoàn cọc cho khách.
                  </p>
                </div>
              )}

              {overdueContracts.length === 0 &&
                urgentMaintenanceTasks.length === 0 &&
                contracts.filter((c) => c.status === 'pending_settlement').length === 0 && (
                  <div className="text-center py-6 text-xs text-slate-500">
                    Không có cảnh báo phát sinh nào.
                  </div>
                )}
            </div>
          </div>

          {/* Quick Fleet Grid Card */}
          <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-2xs">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="font-bold text-sm text-slate-900">Sơ đồ nhanh xe</h3>
              <button
                onClick={() => setActiveTab('fleet')}
                className="text-xs font-semibold text-sky-600 hover:text-sky-700"
              >
                Tất cả
              </button>
            </div>
            <div className="grid grid-cols-3 gap-2 mt-3">
              {vehicles.slice(0, 9).map((v) => {
                const badge = getVehicleStatusBadge(v.status);
                return (
                  <div
                    key={v.id}
                    onClick={() => {
                      setSelectedVehicleId(v.id);
                      setActiveTab('fleet');
                    }}
                    className={`p-2 rounded-lg border text-center cursor-pointer transition-all hover:scale-102 ${badge.bg} ${badge.border}`}
                    title={`${v.name} (${v.plateNumber}) - ${badge.text}`}
                  >
                    <p className="text-[11px] font-bold text-slate-900 truncate">{v.name.split(' ')[0]} {v.name.split(' ')[1] || ''}</p>
                    <p className="text-[10px] font-mono text-slate-600 truncate">{v.plateNumber}</p>
                    <span className={`inline-block mt-1 text-[9px] font-bold px-1 rounded ${badge.textCol}`}>
                      {badge.text}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
