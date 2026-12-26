import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useApp } from '../../context/AppContext';
import { PickupQueueItem, RentalContract, Vehicle } from '../../types';
import {
  fetchPickupQueueApi,
  extendPickupQueueItemApi,
  markPickupQueueNoShowApi
} from '../../services/api';
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Clock,
  Plus,
  Wrench,
  AlertTriangle,
  Info,
  Car,
  Phone,
  RefreshCw,
  Loader2,
  XCircle,
  X
} from 'lucide-react';
import {
  formatVND,
  formatDate,
  formatDateTime,
  formatTimeOnly,
  getVehicleStatusBadge,
  getPricingUnitLabel,
  getPricingTypeLabel
} from '../../utils/formatters';
import { getContractDisplayStatus } from '../../utils/contractDisplayStatus';

export const ScheduleView: React.FC = () => {
  const {
    vehicles,
    contracts,
    maintenanceTasks,
    setSelectedContractId,
    setIsCreateContractOpen,
    setActiveTab,
    extendContract,
    refreshData,
    schedulePickupQueueRequestId,
    consumeSchedulePickupQueueRequest,
    showToast,
    liveNowMs
  } = useApp();

  // Danh sách chờ nhận xe (mặc định ẩn, chỉ mở khi bấm cảnh báo trễ từ Tổng quan)
  const [isPickupQueueOpen, setIsPickupQueueOpen] = useState(false);
  const [pickupQueue, setPickupQueue] = useState<PickupQueueItem[]>([]);
  const [queueLoading, setQueueLoading] = useState(false);
  const [queueError, setQueueError] = useState('');
  const [queueActionId, setQueueActionId] = useState<string | null>(null);
  const [unreachableChecked, setUnreachableChecked] = useState<Record<string, boolean>>({});
  const [highlightedQueueKey, setHighlightedQueueKey] = useState<string | null>(null);
  const queuePanelRef = useRef<HTMLDivElement | null>(null);
  const pickupCardRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const highlightTimerRef = useRef<number | null>(null);
  const pendingFocusFirstLateRef = useRef(false);

  const isLatePickupItem = (item: PickupQueueItem, currentMs: number) =>
    Boolean(item.canMarkNoShow || (item.warningAt && currentMs >= Date.parse(item.warningAt)));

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
    return () => {
      if (highlightTimerRef.current !== null) {
        window.clearTimeout(highlightTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (schedulePickupQueueRequestId > 0) {
      consumeSchedulePickupQueueRequest();
      setIsPickupQueueOpen(true);
      pendingFocusFirstLateRef.current = true;
      void loadPickupQueue(false);
    }
  }, [schedulePickupQueueRequestId, consumeSchedulePickupQueueRequest, loadPickupQueue]);

  useEffect(() => {
    if (!isPickupQueueOpen || queueLoading || !pendingFocusFirstLateRef.current) return;
    pendingFocusFirstLateRef.current = false;

    const currentNow = Date.now();
    const firstLateItem = pickupQueue.find((item) => isLatePickupItem(item, currentNow));
    const targetKey = firstLateItem ? `${firstLateItem.kind}:${firstLateItem.id}` : null;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const rafId = window.requestAnimationFrame(() => {
      const targetEl = targetKey ? pickupCardRefs.current[targetKey] : queuePanelRef.current;
      if (targetEl) {
        targetEl.scrollIntoView({
          behavior: prefersReducedMotion ? 'auto' : 'smooth',
          block: 'start'
        });
        targetEl.focus({ preventScroll: true });
      }
      if (targetKey) {
        setHighlightedQueueKey(targetKey);
        if (highlightTimerRef.current !== null) {
          window.clearTimeout(highlightTimerRef.current);
        }
        highlightTimerRef.current = window.setTimeout(() => {
          setHighlightedQueueKey((current) => (current === targetKey ? null : current));
          highlightTimerRef.current = null;
        }, 2500);
      }
    });

    return () => window.cancelAnimationFrame(rafId);
  }, [isPickupQueueOpen, queueLoading, pickupQueue]);

  const handleClosePickupQueue = () => {
    pendingFocusFirstLateRef.current = false;
    setIsPickupQueueOpen(false);
    setHighlightedQueueKey(null);
    if (highlightTimerRef.current !== null) {
      window.clearTimeout(highlightTimerRef.current);
      highlightTimerRef.current = null;
    }
  };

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

  const nowMs = Date.now();

  const [viewScope, setViewScope] = useState<'day' | 'week' | 'month'>('week');
  // Current anchor date (default today)
  const [currentDate, setCurrentDate] = useState<Date>(new Date());

  // Quick extension modal state
  const [isExtendModalOpen, setIsExtendModalOpen] = useState(false);
  const [extendingContract, setExtendingContract] = useState<RentalContract | null>(null);
  const [extensionUnits, setExtensionUnits] = useState<number>(1);
  const [isExtendingContract, setIsExtendingContract] = useState(false);

  // Navigate dates
  const handlePrev = () => {
    const d = new Date(currentDate);
    if (viewScope === 'day') d.setDate(d.getDate() - 1);
    else if (viewScope === 'week') d.setDate(d.getDate() - 7);
    else d.setMonth(d.getMonth() - 1);
    setCurrentDate(d);
  };

  const handleNext = () => {
    const d = new Date(currentDate);
    if (viewScope === 'day') d.setDate(d.getDate() + 1);
    else if (viewScope === 'week') d.setDate(d.getDate() + 7);
    else d.setMonth(d.getMonth() + 1);
    setCurrentDate(d);
  };

  // Generate date columns for grid
  const getTimelineDays = (): Date[] => {
    const days: Date[] = [];
    if (viewScope === 'day') {
      days.push(new Date(currentDate));
    } else if (viewScope === 'week') {
      // 7 days starting from Monday of that week
      const start = new Date(currentDate);
      const day = start.getDay();
      const diff = start.getDate() - day + (day === 0 ? -6 : 1); // adjust when day is sunday
      start.setDate(diff);
      for (let i = 0; i < 7; i++) {
        const next = new Date(start);
        next.setDate(start.getDate() + i);
        days.push(next);
      }
    } else {
      // 14 days preview for month
      const start = new Date(currentDate);
      start.setDate(1);
      for (let i = 0; i < 15; i++) {
        const next = new Date(start);
        next.setDate(start.getDate() + i);
        days.push(next);
      }
    }
    return days;
  };

  const timelineDays = getTimelineDays();

  // Helper to check if a contract covers a given day
  const getEventsForVehicleOnDay = (vehicleId: string, day: Date) => {
    const dayStart = new Date(day.getFullYear(), day.getMonth(), day.getDate(), 0, 0, 0).getTime();
    const dayEnd = new Date(day.getFullYear(), day.getMonth(), day.getDate(), 23, 59, 59).getTime();

    // 1. Rental contracts
    const matchedContracts = contracts.filter((c) => {
      if (c.vehicleId !== vehicleId) return false;
      if (c.status === 'cancelled') return false;
      const cStart = new Date(c.startDate).getTime();
      const cEnd = new Date(c.endDate).getTime();
      return (cStart <= dayEnd && cEnd >= dayStart);
    });

    // 2. Maintenance blackout
    const matchedMaintenance = maintenanceTasks.filter((m) => {
      if (m.vehicleId !== vehicleId) return false;
      if (m.status === 'completed') return false;
      const mDate = new Date(m.dueDate).getTime();
      // +/- 1 day buffer for maintenance
      return (mDate >= dayStart - 86400000 && mDate <= dayEnd + 86400000);
    });

    return { contracts: matchedContracts, maintenance: matchedMaintenance };
  };

  const handleOpenExtend = (contract: RentalContract) => {
    setExtendingContract(contract);
    setExtensionUnits(1);
    setIsExtendModalOpen(true);
  };

  const handleConfirmExtend = async () => {
    if (!extendingContract || isExtendingContract) return;

    const oldEnd = new Date(extendingContract.endDate);
    const newEnd = new Date(oldEnd);
    if (extendingContract.pricingType === 'hourly') {
      newEnd.setHours(newEnd.getHours() + extensionUnits);
    } else if (extendingContract.pricingType === 'monthly') {
      newEnd.setDate(newEnd.getDate() + extensionUnits * 30);
    } else {
      newEnd.setDate(newEnd.getDate() + extensionUnits);
    }

    const extraFee = extensionUnits * extendingContract.rate;
    setIsExtendingContract(true);
    try {
      const ok = await extendContract(
        extendingContract.id,
        newEnd.toISOString(),
        extensionUnits,
        extraFee
      );

      if (ok) {
        setIsExtendModalOpen(false);
        setExtendingContract(null);
      }
    } finally {
      setIsExtendingContract(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight">
            Lịch trình & Đặt xe
          </h2>
          <p className="text-sm text-slate-500">
            Sơ đồ trực quan theo từng xe, chống trùng lịch và hiển thị mốc bảo dưỡng định kỳ
          </p>
        </div>

        <button
          onClick={() => setIsCreateContractOpen(true)}
          className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl shadow-sm text-sm"
        >
          <Plus className="w-4 h-4 stroke-[2.5]" />
          <span>Đặt lịch / Tạo hợp đồng</span>
        </button>
      </div>

      {/* Danh sách chờ nhận xe từ GET /api/pickup-policy/queue (chỉ mở từ cảnh báo trễ) */}
      {isPickupQueueOpen && (
        <div
          ref={queuePanelRef}
          tabIndex={-1}
          className="bg-white rounded-2xl border border-slate-200 shadow-2xs p-4 space-y-3 scroll-mt-24 outline-hidden focus-visible:ring-2 focus-visible:ring-amber-500"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-800 flex items-center gap-1.5">
              <Clock className="w-4 h-4 text-sky-600" />
              <span>Danh sách chờ nhận xe ({pickupQueue.length})</span>
            </h3>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => void loadPickupQueue(false)}
                disabled={queueLoading}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-50 hover:bg-slate-100 border border-slate-200 text-[11px] font-bold text-slate-700 cursor-pointer disabled:opacity-50"
              >
                <RefreshCw className={`w-3 h-3 text-sky-600 ${queueLoading ? 'animate-spin' : ''}`} />
                <span>Làm mới</span>
              </button>
              <button
                type="button"
                onClick={handleClosePickupQueue}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white hover:bg-slate-100 border border-slate-200 text-[11px] font-bold text-slate-700 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                <span>Đóng</span>
              </button>
            </div>
          </div>

          {queueLoading && pickupQueue.length === 0 ? (
            <div className="flex items-center gap-2 text-xs text-slate-500 py-2">
              <Loader2 className="w-4 h-4 animate-spin text-sky-600" />
              <span>Đang tải danh sách chờ nhận xe...</span>
            </div>
          ) : queueError ? (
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
      )}

      {/* Timeline Controls */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs flex flex-wrap items-center justify-between gap-3">
        {/* Navigation */}
        <div className="flex items-center gap-2">
          <button
            onClick={handlePrev}
            className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50"
            title="Thời gian trước"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <div className="px-3 py-1 font-bold text-sm text-slate-800 bg-slate-50 rounded-lg border border-slate-200 min-w-44 text-center">
            {viewScope === 'day' && formatDate(currentDate.toISOString())}
            {viewScope === 'week' && `Tuần: ${formatDate(timelineDays[0]?.toISOString())} - ${formatDate(timelineDays[timelineDays.length - 1]?.toISOString())}`}
            {viewScope === 'month' && `Tháng ${currentDate.getMonth() + 1}/${currentDate.getFullYear()}`}
          </div>
          <button
            onClick={handleNext}
            className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50"
            title="Thời gian tới"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
          <button
            onClick={() => setCurrentDate(new Date())}
            className="text-xs font-bold text-blue-600 hover:bg-blue-50 px-2 py-1.5 rounded-md cursor-pointer"
          >
            Hôm nay
          </button>
        </div>

        {/* View Mode Selector */}
        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
          <button
            onClick={() => setViewScope('day')}
            className={`px-3 py-1 text-xs font-bold rounded-md transition-all ${
              viewScope === 'day' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Theo ngày
          </button>
          <button
            onClick={() => setViewScope('week')}
            className={`px-3 py-1 text-xs font-bold rounded-md transition-all ${
              viewScope === 'week' ? 'bg-white text-blue-700 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Theo tuần
          </button>
          <button
            onClick={() => setViewScope('month')}
            className={`px-3 py-1 text-xs font-bold rounded-md transition-all ${
              viewScope === 'month' ? 'bg-white text-blue-700 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Nửa tháng
          </button>
        </div>

        {/* Legend */}
        <div className="flex items-center gap-4 text-xs font-medium text-slate-500">
          <div className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded bg-blue-600" />
            <span>Đang thuê</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded bg-indigo-500" />
            <span>Đã xác nhận</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded bg-amber-500" />
            <span>Lịch bảo trì</span>
          </div>
        </div>
      </div>

      {/* Timeline Grid Table */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-2xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
              <tr>
                <th className="py-3 px-3 w-56 font-bold uppercase tracking-wider border-r border-slate-200 sticky left-0 bg-slate-50 z-10">
                  Phương tiện ({vehicles.length})
                </th>
                {timelineDays.map((d, idx) => {
                  const todayStr = new Date().toISOString().split('T')[0];
                  const isToday = d.toISOString().split('T')[0] === todayStr;
                  return (
                    <th
                      key={idx}
                      className={`py-2 px-2 text-center min-w-28 font-bold border-r border-slate-100 ${
                        isToday ? 'bg-blue-50/70 text-blue-900 font-extrabold' : ''
                      }`}
                    >
                      <div>
                        {['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'][d.getDay()]}
                      </div>
                      <div className="text-[11px] font-mono text-slate-500">
                        {String(d.getDate()).padStart(2, '0')}/{String(d.getMonth() + 1).padStart(2, '0')}
                      </div>
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {vehicles.map((v) => {
                return (
                  <tr key={v.id} className="hover:bg-slate-50/50 transition-colors">
                    {/* Vehicle column */}
                    <td className="p-3 border-r border-slate-200 sticky left-0 bg-white z-10">
                      <div className="flex items-center gap-2">
                        <img
                          src={v.image}
                          alt={v.name}
                          referrerPolicy="no-referrer"
                          className="w-8 h-8 rounded object-cover border border-slate-200 bg-slate-100 shrink-0"
                        />
                        <div className="overflow-hidden">
                          <p className="font-bold text-slate-900 truncate text-xs">{v.name}</p>
                          <p className="text-[10px] font-mono font-semibold text-slate-500">{v.plateNumber}</p>
                        </div>
                      </div>
                    </td>

                    {/* Timeline Day Cells */}
                    {timelineDays.map((day, dIdx) => {
                      const { contracts: dayContracts, maintenance: dayMaintenance } = getEventsForVehicleOnDay(
                        v.id,
                        day
                      );
                      const todayStr = new Date().toISOString().split('T')[0];
                      const isToday = day.toISOString().split('T')[0] === todayStr;

                      return (
                        <td
                          key={dIdx}
                          className={`p-1.5 align-top border-r border-slate-100 min-h-16 ${
                            isToday ? 'bg-blue-50/20' : ''
                          }`}
                        >
                          <div className="space-y-1">
                            {/* Maintenance block */}
                            {dayMaintenance.map((m) => (
                              <div
                                key={m.id}
                                onClick={() => setActiveTab('maintenance')}
                                className="p-1 rounded bg-amber-100 border border-amber-300 text-amber-900 text-[10px] font-bold cursor-pointer hover:bg-amber-200 transition-colors flex items-center gap-1"
                                title={`Bảo dưỡng: ${m.title}`}
                              >
                                <Wrench className="w-2.5 h-2.5 shrink-0" />
                                <span className="truncate">Bảo trì: {m.title.substring(0, 15)}...</span>
                              </div>
                            ))}

                            {/* Rental blocks */}
                            {dayContracts.map((c) => {
                              const display = getContractDisplayStatus(c, liveNowMs);
                              let bg = 'bg-slate-100 text-slate-800 border-slate-200';
                              if (display.key === 'overdue_pickup' || display.key === 'overdue_return') {
                                bg = 'bg-rose-600 text-white border-rose-700 shadow-2xs';
                              } else if (display.key === 'late_pickup' || display.key === 'due_soon_return') {
                                bg = 'bg-amber-500 text-white border-amber-600 shadow-2xs';
                              } else if (display.key === 'rented') {
                                bg = 'bg-blue-600 text-white border-blue-700 shadow-2xs';
                              } else if (display.key === 'confirmed' || display.key === 'awaiting_pickup') {
                                bg = 'bg-indigo-600 text-white border-indigo-700 shadow-2xs';
                              } else if (display.key === 'pending_settlement') {
                                bg = 'bg-purple-600 text-white border-purple-700 shadow-2xs';
                              }

                              return (
                                <div
                                  key={c.id}
                                  className={`p-1.5 rounded border text-[10px] cursor-pointer hover:opacity-90 transition-all ${bg}`}
                                  title={`${c.id} · ${display.text}${display.timeNote ? ` (${display.timeNote})` : ''}`}
                                >
                                  <div
                                    onClick={() => {
                                      setSelectedContractId(c.id);
                                      setActiveTab('contracts');
                                    }}
                                    className="font-bold truncate"
                                  >
                                    {c.id} · {display.text}
                                  </div>
                                  <div className="text-[9px] opacity-90 truncate">
                                    {formatTimeOnly(c.startDate)} - {formatTimeOnly(c.endDate)}
                                  </div>

                                  {/* Quick extend button if rented */}
                                  {c.status === 'rented' && (
                                    <button
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        handleOpenExtend(c);
                                      }}
                                      className="mt-1 w-full text-center py-0.5 bg-white/20 hover:bg-white/30 rounded text-[9px] font-bold block"
                                    >
                                      + Gia hạn
                                    </button>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Extend Contract Modal */}
      {isExtendModalOpen && extendingContract && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full border border-slate-200 shadow-2xl p-6 space-y-4 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="font-extrabold text-base text-slate-900">
                Gia hạn hợp đồng {extendingContract.id}
              </h3>
              <button
                onClick={() => setIsExtendModalOpen(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                ✕
              </button>
            </div>

            <div className="text-xs space-y-2 bg-slate-50 p-3 rounded-xl border border-slate-200">
              <p>
                <span className="text-slate-500">Xe thuê:</span>{' '}
                <strong className="text-slate-900">
                  {vehicles.find((v) => v.id === extendingContract.vehicleId)?.name}
                </strong>
              </p>
              <p>
                <span className="text-slate-500">Hạn trả hiện tại:</span>{' '}
                <strong className="text-slate-900">{formatDateTime(extendingContract.endDate)}</strong>
              </p>
              <p>
                <span className="text-slate-500">Hình thức tính:</span>{' '}
                <strong className="text-blue-700">
                  Thuê {getPricingTypeLabel(extendingContract.pricingType).toLowerCase()}
                </strong>
              </p>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Số {getPricingUnitLabel(extendingContract.pricingType)} muốn gia hạn thêm:
              </label>
              <div className="flex items-center gap-3">
                <input
                  type="number"
                  min="1"
                  max="30"
                  value={extensionUnits}
                  onChange={(e) => setExtensionUnits(Math.max(1, Number(e.target.value)))}
                  className="w-24 text-base font-bold font-mono px-3 py-1.5 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 text-center"
                />
                <span className="text-xs text-slate-600 font-medium">
                  {getPricingUnitLabel(extendingContract.pricingType)} (Đơn giá: {extendingContract.rate.toLocaleString('vi-VN')} đ)
                </span>
              </div>
            </div>

            <div className="p-3 bg-blue-50 rounded-xl border border-blue-100 text-xs flex justify-between items-center">
              <span className="text-blue-900 font-medium">Phí gia hạn dự kiến:</span>
              <span className="font-mono font-extrabold text-blue-700 text-sm">
                {(extensionUnits * extendingContract.rate).toLocaleString('vi-VN')} đ
              </span>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                onClick={() => setIsExtendModalOpen(false)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg"
              >
                Hủy
              </button>
              <button
                onClick={handleConfirmExtend}
                className="px-4 py-2 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-sm"
              >
                Xác nhận gia hạn
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
