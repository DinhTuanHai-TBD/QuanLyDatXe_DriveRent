import React, { useState, useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import { RentalContract } from '../../types';
import {
  extendPickupQueueItemApi,
  markPickupQueueNoShowApi,
  extendContractRentalApi
} from '../../services/api';
import {
  Search,
  Plus,
  Printer,
  Car,
  Clock,
  CheckCircle2,
  RotateCcw,
  Ban,
  Receipt,
  X,
  Phone,
  Loader2,
  XCircle,
  CalendarPlus
} from 'lucide-react';
import {
  formatVND,
  formatDate,
  formatDateTime,
  getPricingUnitLabel
} from '../../utils/formatters';
import {
  CONTRACT_DISPLAY_STATUS_OPTIONS,
  ContractDisplayStatusKey,
  getContractDisplayStatus,
  canHandoverContract,
  canExtendPickupWait,
  canPrintContract
} from '../../utils/contractDisplayStatus';

export const ContractsView: React.FC = () => {
  const {
    contracts,
    vehicles,
    customers,
    selectedContractId,
    setSelectedContractId,
    setIsCreateContractOpen,
    setIsHandoverModalOpen,
    setIsReturnModalOpen,
    setIsSettlementModalOpen,
    setIsPrintContractOpen,
    setActiveContractForAction,
    cancelContract,
    refreshData,
    showToast,
    liveNowMs
  } = useApp();

  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'urgent' | ContractDisplayStatusKey>('all');
  const [dateFilter, setDateFilter] = useState('');
  const [actionBusyId, setActionBusyId] = useState<string | null>(null);

  // Cancel reason state
  const [isCancelModalOpen, setIsCancelModalOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState('Khách đổi kế hoạch chuyến đi');
  const [vehicleImgFailed, setVehicleImgFailed] = useState(false);

  useEffect(() => {
    setVehicleImgFailed(false);
  }, [selectedContractId]);

  const fallbackText = (value?: string | number | null) => {
    if (value === null || value === undefined) return 'Chưa cập nhật';
    const str = String(value).trim();
    return str.length > 0 ? str : 'Chưa cập nhật';
  };

  // No-show confirmation modal state (phải tick không liên lạc được)
  const [noShowTarget, setNoShowTarget] = useState<RentalContract | null>(null);
  const [noShowUnreachableChecked, setNoShowUnreachableChecked] = useState(false);
  const [isNoShowSubmitting, setIsNoShowSubmitting] = useState(false);

  // Rental extend modal state (gọi API POST /api/contracts/{id}/extend)
  const [extendTarget, setExtendTarget] = useState<RentalContract | null>(null);
  const [extendNewEndDate, setExtendNewEndDate] = useState('');
  const [isExtendSubmitting, setIsExtendSubmitting] = useState(false);

  const toDateTimeLocalValue = (iso: string) => {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '';
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  };

  const openRentalExtendModal = (c: RentalContract) => {
    const base = new Date(c.endDate);
    if (!Number.isNaN(base.getTime())) {
      if (c.pricingType === 'monthly') base.setDate(base.getDate() + 30);
      else if (c.pricingType === 'hourly') base.setHours(base.getHours() + 1);
      else base.setDate(base.getDate() + 1);
    }
    setExtendTarget(c);
    setExtendNewEndDate(toDateTimeLocalValue(base.toISOString()));
  };

  const handleExtendPickupWait = async (c: RentalContract) => {
    setActionBusyId(c.id);
    try {
      await extendPickupQueueItemApi('contract', c.id, 30);
      showToast(`Đã gia hạn chờ nhận xe +30 phút cho ${c.id}.`, 'success');
      await refreshData();
    } catch (err: unknown) {
      showToast(
        err instanceof Error && err.message ? err.message : 'Không thể gia hạn chờ nhận xe.',
        'error'
      );
    } finally {
      setActionBusyId(null);
    }
  };

  const handleConfirmNoShow = async () => {
    if (!noShowTarget || !noShowUnreachableChecked) return;
    setIsNoShowSubmitting(true);
    try {
      await markPickupQueueNoShowApi('contract', noShowTarget.id);
      showToast(`Đã xác nhận không đến và giải phóng xe cho ${noShowTarget.id}.`, 'info');
      setNoShowTarget(null);
      setNoShowUnreachableChecked(false);
      await refreshData();
    } catch (err: unknown) {
      showToast(
        err instanceof Error && err.message ? err.message : 'Không thể xác nhận không đến nhận xe.',
        'error'
      );
    } finally {
      setIsNoShowSubmitting(false);
    }
  };

  const handleConfirmRentalExtend = async () => {
    if (!extendTarget || !extendNewEndDate) return;
    const parsedNewEnd = new Date(extendNewEndDate);
    const currentEnd = new Date(extendTarget.endDate);
    if (Number.isNaN(parsedNewEnd.getTime()) || parsedNewEnd.getTime() <= currentEnd.getTime()) {
      showToast('Thời gian kết thúc mới phải lớn hơn thời gian kết thúc hiện tại.', 'warning');
      return;
    }
    setIsExtendSubmitting(true);
    try {
      await extendContractRentalApi(extendTarget.id, parsedNewEnd.toISOString());
      showToast(`Đã gia hạn thuê cho hợp đồng ${extendTarget.id}.`, 'success');
      setExtendTarget(null);
      await refreshData();
    } catch (err: unknown) {
      showToast(
        err instanceof Error && err.message ? err.message : 'Không thể gia hạn hợp đồng thuê.',
        'error'
      );
    } finally {
      setIsExtendSubmitting(false);
    }
  };

  // Tính trạng thái hiển thị theo giờ cho từng hợp đồng
  const contractsWithDisplay = contracts.map((c) => ({
    contract: c,
    display: getContractDisplayStatus(c, liveNowMs)
  }));

  const statusCounts = contractsWithDisplay.reduce<Record<string, number>>((acc, item) => {
    acc[item.display.key] = (acc[item.display.key] || 0) + 1;
    if (item.display.isUrgent) {
      acc.urgent = (acc.urgent || 0) + 1;
    }
    return acc;
  }, {});

  // Filter & ưu tiên hợp đồng cần xử lý lên đầu
  const filteredContracts = contractsWithDisplay
    .filter(({ contract: c, display }) => {
      const term = searchTerm.toLowerCase().trim();
      const cust = customers.find((cu) => cu.id === c.customerId);
      const veh = vehicles.find((v) => v.id === c.vehicleId);

      if (term) {
        const matchId = c.id.toLowerCase().includes(term);
        const matchCust = cust?.fullName.toLowerCase().includes(term) || cust?.phone.includes(term);
        const matchVeh = veh?.name.toLowerCase().includes(term) || veh?.plateNumber.toLowerCase().includes(term);
        if (!matchId && !matchCust && !matchVeh) return false;
      }

      if (statusFilter === 'urgent' && !display.isUrgent) return false;
      if (statusFilter !== 'all' && statusFilter !== 'urgent' && display.key !== statusFilter) return false;

      if (dateFilter) {
        if (!c.startDate.startsWith(dateFilter) && !c.endDate.startsWith(dateFilter)) return false;
      }

      return true;
    })
    .sort((a, b) => {
      if (a.display.priority !== b.display.priority) {
        return a.display.priority - b.display.priority;
      }
      return Date.parse(b.contract.createdAt) - Date.parse(a.contract.createdAt);
    });

  const selectedContract = contracts.find((c) => c.id === selectedContractId);
  const selectedVehicle = selectedContract ? vehicles.find((v) => v.id === selectedContract.vehicleId) : null;
  const selectedCustomer = selectedContract ? customers.find((c) => c.id === selectedContract.customerId) : null;

  return (
    <div className="space-y-5">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight">Hợp đồng cho thuê</h2>
          <p className="text-sm text-slate-500">
            Quản lý quy trình thuê xe khép kín từ lập hợp đồng, giao nhận đến quyết toán
          </p>
        </div>

        <button
          onClick={() => setIsCreateContractOpen(true)}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-orange-500 hover:bg-orange-600 active:bg-orange-700 text-white font-bold rounded-xl shadow-sm shadow-orange-500/20 text-sm transition-all cursor-pointer"
        >
          <Plus className="w-4 h-4 stroke-[2.5]" />
          <span>Tạo hợp đồng</span>
        </button>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs space-y-3">
        <div className="flex flex-col md:flex-row items-stretch md:items-center gap-3">
          {/* Search */}
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Tìm theo mã HĐ, tên khách hàng, số điện thoại, biển số xe..."
              className="w-full pl-9 pr-4 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-sky-500 focus:bg-white transition-all"
            />
          </div>

          {/* Status filter */}
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'all' | 'urgent' | ContractDisplayStatusKey)}
            className="px-3 py-2 text-xs font-semibold bg-slate-50 border border-slate-200 rounded-lg text-slate-700 focus:outline-hidden focus:ring-2 focus:ring-sky-500 shrink-0 cursor-pointer"
          >
            <option value="all">Tất cả trạng thái ({contracts.length})</option>
            <option value="urgent">Cần xử lý ({statusCounts.urgent || 0})</option>
            {CONTRACT_DISPLAY_STATUS_OPTIONS.map((opt) => (
              <option key={opt.key} value={opt.key}>
                {opt.label} ({statusCounts[opt.key] || 0})
              </option>
            ))}
          </select>

          {/* Date filter */}
          <div className="flex items-center gap-2 text-xs">
            <input
              type="date"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-700"
            />
            {dateFilter && (
              <button
                onClick={() => setDateFilter('')}
                className="text-rose-600 font-semibold hover:underline"
              >
                Xóa ngày
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Contracts Table */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-2xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 font-bold text-slate-600 uppercase tracking-wider">
              <tr>
                <th className="py-3 px-4">Mã Hợp đồng</th>
                <th className="py-3 px-4">Khách hàng</th>
                <th className="py-3 px-4">Phương tiện</th>
                <th className="py-3 px-4">Thời gian thuê</th>
                <th className="py-3 px-4 text-right">Tổng tiền dịch vụ</th>
                <th className="py-3 px-4 text-right">Tiền cọc</th>
                <th className="py-3 px-4 text-center">Trạng thái</th>
                <th className="py-3 px-4 text-right">Hành động</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredContracts.map(({ contract: c, display }) => {
                const vehicle = vehicles.find((v) => v.id === c.vehicleId);
                const customer = customers.find((cu) => cu.id === c.customerId);
                const isBusy = actionBusyId === c.id;

                return (
                  <tr key={c.id} className={`hover:bg-slate-50/70 transition-colors ${display.rowClass}`}>
                    {/* Contract ID */}
                    <td className="py-3 px-4">
                      <span className="font-mono font-bold text-slate-900 block">{c.id}</span>
                      <span className="text-[10px] text-slate-400">{formatDate(c.createdAt)}</span>
                    </td>

                    {/* Customer */}
                    <td className="py-3 px-4">
                      <p className="font-bold text-slate-900">{customer?.fullName || 'Khách vãng lai'}</p>
                      <p className="text-[11px] text-slate-500 font-mono">{customer?.phone}</p>
                    </td>

                    {/* Vehicle */}
                    <td className="py-3 px-4">
                      <p className="font-semibold text-slate-800">{vehicle?.name}</p>
                      <span className="font-mono text-[10px] bg-slate-100 px-1.5 py-0.5 rounded text-slate-600">
                        {vehicle?.plateNumber}
                      </span>
                    </td>

                    {/* Period */}
                    <td className="py-3 px-4 text-slate-600">
                      <div>
                        {formatDateTime(c.startDate)} → {formatDateTime(c.endDate)}
                      </div>
                      <span className="text-[10px] text-sky-700 font-medium">
                        {c.units} {getPricingUnitLabel(c.pricingType)}
                      </span>
                    </td>

                    {/* Service Fee */}
                    <td className="py-3 px-4 text-right font-mono font-bold text-slate-900 text-sm">
                      {formatVND(c.finalSettlement ? c.finalSettlement.totalServiceFee : c.totalServiceFee)}
                    </td>

                    {/* Deposit */}
                    <td className="py-3 px-4 text-right font-mono font-semibold text-indigo-700 text-xs">
                      {formatVND(c.deposit)}
                    </td>

                    {/* Status Badge */}
                    <td className="py-3 px-4 text-center">
                      <span
                        className={`inline-block px-2.5 py-0.5 rounded-md font-bold text-[11px] border ${display.bg} ${display.textCol} ${display.border}`}
                      >
                        {display.text}
                      </span>
                      {display.timeNote && (
                        <div className="text-[10px] font-semibold text-slate-600 mt-1">
                          {display.timeNote}
                        </div>
                      )}
                    </td>

                    {/* Actions */}
                    <td className="py-3 px-4 text-right">
                      <div className="flex flex-wrap items-center justify-end gap-1.5">
                        {display.key === 'awaiting_pickup' && canHandoverContract(c, liveNowMs) && (
                          <button
                            type="button"
                            onClick={() => {
                              setActiveContractForAction(c);
                              setIsHandoverModalOpen(true);
                            }}
                            className="px-2.5 py-1 text-[11px] font-bold text-white bg-orange-500 hover:bg-orange-600 rounded-md cursor-pointer"
                          >
                            Bàn giao
                          </button>
                        )}

                        {display.key === 'late_pickup' && (
                          <>
                            {customer?.phone && (
                              <a
                                href={`tel:${customer.phone}`}
                                className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-bold text-sky-700 bg-white border border-sky-200 hover:bg-sky-50 rounded-md"
                              >
                                <Phone className="w-3 h-3" />
                                <span>Gọi</span>
                              </a>
                            )}
                            {canExtendPickupWait(c, liveNowMs) && (
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => void handleExtendPickupWait(c)}
                                className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-bold text-amber-900 bg-amber-100 hover:bg-amber-200 border border-amber-300 rounded-md cursor-pointer disabled:opacity-50"
                              >
                                {isBusy ? <Loader2 className="w-3 h-3 animate-spin" /> : <Clock className="w-3 h-3" />}
                                <span>Gia hạn chờ</span>
                              </button>
                            )}
                          </>
                        )}

                        {display.key === 'overdue_pickup' && (
                          <>
                            {customer?.phone && (
                              <a
                                href={`tel:${customer.phone}`}
                                className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-bold text-sky-700 bg-white border border-sky-200 hover:bg-sky-50 rounded-md"
                              >
                                <Phone className="w-3 h-3" />
                                <span>Gọi</span>
                              </a>
                            )}
                            <button
                              type="button"
                              onClick={() => {
                                setNoShowTarget(c);
                                setNoShowUnreachableChecked(false);
                              }}
                              className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-bold text-white bg-rose-600 hover:bg-rose-700 rounded-md cursor-pointer"
                            >
                              <XCircle className="w-3 h-3" />
                              <span>Không đến</span>
                            </button>
                          </>
                        )}

                        {(display.key === 'rented' || display.key === 'due_soon_return') && (
                          <>
                            <button
                              type="button"
                              onClick={() => openRentalExtendModal(c)}
                              className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-bold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 rounded-md cursor-pointer"
                            >
                              <CalendarPlus className="w-3 h-3" />
                              <span>Gia hạn thuê</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setActiveContractForAction(c);
                                setIsReturnModalOpen(true);
                              }}
                              className="px-2.5 py-1 text-[11px] font-bold text-white bg-sky-600 hover:bg-sky-700 rounded-md cursor-pointer"
                            >
                              Nhận trả
                            </button>
                          </>
                        )}

                        {display.key === 'overdue_return' && (
                          <>
                            {customer?.phone && (
                              <a
                                href={`tel:${customer.phone}`}
                                className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-bold text-sky-700 bg-white border border-sky-200 hover:bg-sky-50 rounded-md"
                              >
                                <Phone className="w-3 h-3" />
                                <span>Gọi</span>
                              </a>
                            )}
                            <button
                              type="button"
                              onClick={() => {
                                setActiveContractForAction(c);
                                setIsReturnModalOpen(true);
                              }}
                              className="px-2.5 py-1 text-[11px] font-bold text-white bg-rose-600 hover:bg-rose-700 rounded-md cursor-pointer"
                            >
                              Nhận trả
                            </button>
                          </>
                        )}

                        {display.key === 'pending_settlement' && (
                          <button
                            type="button"
                            onClick={() => {
                              setActiveContractForAction(c);
                              setIsSettlementModalOpen(true);
                            }}
                            className="px-2.5 py-1 text-[11px] font-bold text-white bg-orange-500 hover:bg-orange-600 rounded-md cursor-pointer"
                          >
                            Quyết toán
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => setSelectedContractId(c.id)}
                          className="px-2.5 py-1 text-xs font-bold text-sky-600 hover:text-sky-800 hover:bg-sky-50 rounded transition-colors cursor-pointer"
                        >
                          Chi tiết
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Contract Detail Modal with Actions */}
      {selectedContract && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4">
          <div className="bg-white rounded-2xl max-w-3xl w-full max-h-[92vh] overflow-hidden border border-slate-200 shadow-2xl animate-in fade-in zoom-in-95 flex flex-col">
            {/* Header */}
            <div className="shrink-0 p-4 sm:p-5 border-b border-slate-100 flex items-start sm:items-center justify-between gap-2 bg-white">
              <div className="flex flex-wrap items-center gap-2 min-w-0">
                <span className="font-mono font-bold text-xs bg-sky-50 text-sky-700 px-2.5 py-1 rounded-md border border-sky-200 shrink-0">
                  {selectedContract.id}
                </span>
                <h3 className="text-base sm:text-lg font-extrabold text-slate-900">Chi tiết hợp đồng cho thuê</h3>
                {(() => {
                  const b = getContractDisplayStatus(selectedContract, liveNowMs);
                  return (
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className={`px-2.5 py-0.5 rounded-md text-xs font-bold border ${b.bg} ${b.textCol} ${b.border}`}>
                        {b.text}
                      </span>
                      {b.timeNote && (
                        <span className="text-[11px] font-semibold text-slate-600">
                          ({b.timeNote})
                        </span>
                      )}
                    </div>
                  );
                })()}
              </div>
              <button
                onClick={() => setSelectedContractId(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 cursor-pointer shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Content */}
            <div className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-6 space-y-6 text-xs">
              {/* Vehicle & Customer Summary */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Vehicle */}
                <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-2.5">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                    Phương tiện thuê
                  </span>
                  <div className="flex items-start gap-3">
                    <div className="w-28 h-20 sm:w-32 sm:h-24 rounded-lg bg-white border border-slate-200 p-1 flex items-center justify-center shrink-0 overflow-hidden">
                      {selectedVehicle?.image && !vehicleImgFailed ? (
                        <img
                          src={selectedVehicle.image}
                          alt={selectedVehicle.name}
                          referrerPolicy="no-referrer"
                          onError={() => setVehicleImgFailed(true)}
                          className="w-full h-full object-contain"
                        />
                      ) : (
                        <div className="flex flex-col items-center justify-center text-slate-400 gap-1">
                          <Car className="w-6 h-6" />
                          <span className="text-[10px]">Không có ảnh</span>
                        </div>
                      )}
                    </div>
                    <div className="min-w-0 space-y-0.5">
                      <p className="font-extrabold text-slate-900 text-sm break-words">
                        {fallbackText(selectedVehicle?.name)}
                      </p>
                      <p className="font-mono font-bold text-xs text-sky-700">
                        {fallbackText(selectedVehicle?.plateNumber)}
                      </p>
                      <p className="text-[11px] text-slate-600">
                        Phân loại: <strong>{fallbackText(selectedVehicle?.category)}</strong> · Đời:{' '}
                        <strong>{selectedVehicle?.year ? selectedVehicle.year : 'Chưa cập nhật'}</strong>
                      </p>
                      <p className="text-[11px] text-slate-500">
                        Màu: {fallbackText(selectedVehicle?.color)} · Hộp số: {fallbackText(selectedVehicle?.transmission)}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        Odo hiện tại:{' '}
                        <strong className="font-mono text-slate-700">
                          {selectedVehicle?.currentOdometer !== undefined
                            ? `${selectedVehicle.currentOdometer.toLocaleString('vi-VN')} km`
                            : 'Chưa cập nhật'}
                        </strong>
                      </p>
                    </div>
                  </div>
                </div>

                {/* Customer */}
                <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-1.5">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                    Khách hàng
                  </span>
                  <div className="space-y-0.5">
                    <p className="font-extrabold text-slate-900 text-sm break-words">
                      {fallbackText(selectedCustomer?.fullName)}
                    </p>
                    <p className="text-slate-700 font-mono text-xs">
                      SĐT:{' '}
                      {selectedCustomer?.phone ? (
                        <a href={`tel:${selectedCustomer.phone}`} className="text-sky-700 font-bold hover:underline">
                          {selectedCustomer.phone}
                        </a>
                      ) : (
                        'Chưa cập nhật'
                      )}
                    </p>
                    <p className="text-slate-600 text-[11px]">
                      CCCD / Hộ chiếu: <strong className="font-mono">{fallbackText(selectedCustomer?.identityNumber)}</strong>
                    </p>
                    <p className="text-slate-600 text-[11px]">
                      GPLX: <strong className="font-mono">{fallbackText(selectedCustomer?.driverLicense)}</strong>
                    </p>
                    {selectedCustomer?.email && (
                      <p className="text-slate-600 text-[11px] break-all">
                        Email: <strong>{selectedCustomer.email}</strong>
                      </p>
                    )}
                    <p className="text-slate-500 text-[11px] break-words">
                      Địa chỉ: {fallbackText(selectedCustomer?.address)}
                      {selectedCustomer?.city ? `, ${selectedCustomer.city}` : ''}
                    </p>
                  </div>
                </div>
              </div>

              {/* Tình trạng Không đến nhận xe (nếu có) */}
              {selectedContract.status === 'cancelled' && selectedContract.noShow && (
                <div className="p-4 bg-rose-50/70 rounded-xl border border-rose-200 space-y-1.5">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-rose-700 block">
                    Tình trạng không đến nhận xe
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-rose-900">
                    <div>
                      <span className="text-rose-700/80 block">Mốc quá hạn nhận:</span>
                      <strong>{selectedContract.noShowAt ? formatDateTime(selectedContract.noShowAt) : 'Chưa cập nhật'}</strong>
                    </div>
                    <div>
                      <span className="text-rose-700/80 block">Tiền cọc hợp đồng:</span>
                      <strong className="font-mono">{formatVND(selectedContract.deposit)}</strong>
                    </div>
                    <div>
                      <span className="text-rose-700/80 block">Lý do / ghi chú:</span>
                      <strong className="break-words">{fallbackText(selectedContract.note)}</strong>
                    </div>
                  </div>
                </div>
              )}

              {/* Rental Timeline */}
              <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                  Thời hạn, Ngày lập & Hình thức tính cước
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div>
                    <span className="text-slate-500 block">Ngày lập HĐ:</span>
                    <strong className="text-slate-900">{formatDateTime(selectedContract.createdAt)}</strong>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Người lập:</span>
                    <strong className="text-slate-900">{fallbackText(selectedContract.createdBy)}</strong>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Bắt đầu:</span>
                    <strong className="text-slate-900">{formatDateTime(selectedContract.startDate)}</strong>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Kết thúc dự kiến:</span>
                    <strong className="text-slate-900">{formatDateTime(selectedContract.endDate)}</strong>
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-slate-200/80">
                  <div>
                    <span className="text-slate-500 block">Gói &amp; Số lượng:</span>
                    <strong className="text-blue-700">
                      {selectedContract.units} {getPricingUnitLabel(selectedContract.pricingType)}
                    </strong>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Nơi nhận xe:</span>
                    <strong className="text-slate-900 break-words">
                      {fallbackText(selectedContract.pickupLocation)}
                    </strong>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Nơi trả xe:</span>
                    <strong className="text-slate-900 break-words">
                      {fallbackText(selectedContract.returnLocation)}
                    </strong>
                  </div>
                </div>
                {selectedContract.note && !(selectedContract.status === 'cancelled' && selectedContract.noShow) && (
                  <div className="pt-2 border-t border-slate-200/80 text-slate-600">
                    <span className="text-slate-500">Ghi chú: </span>
                    <strong className="text-slate-800 break-words">{selectedContract.note}</strong>
                  </div>
                )}
              </div>

              {/* Handover inspection info if exists */}
              {selectedContract.handoverRecord && (
                <div className="p-4 bg-blue-50/50 rounded-xl border border-blue-200 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-blue-900 uppercase">
                      Biên bản bàn giao xe (Lúc giao)
                    </span>
                    <span className="text-[11px] text-blue-700">
                      Giao bởi: {selectedContract.handoverRecord.performedBy}
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-3 text-slate-700">
                    <div>
                      <span className="text-slate-400 block">Giờ giao thực tế:</span>
                      <strong>{formatDateTime(selectedContract.handoverRecord.actualTime)}</strong>
                    </div>
                    <div>
                      <span className="text-slate-400 block">Số km (Odo):</span>
                      <strong className="font-mono">{selectedContract.handoverRecord.odometer.toLocaleString('vi-VN')} km</strong>
                    </div>
                    <div>
                      <span className="text-slate-400 block">Nhiên liệu:</span>
                      <strong>{selectedContract.handoverRecord.fuelLevel}/8 vạch</strong>
                    </div>
                  </div>
                  <p className="text-slate-600 text-[11px]">
                    <strong>Ghi chú:</strong> {selectedContract.handoverRecord.notes || 'Bình thường'}
                  </p>
                </div>
              )}

              {/* Return inspection info if exists */}
              {selectedContract.returnRecord && (
                <div className="p-4 bg-emerald-50/50 rounded-xl border border-emerald-200 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-emerald-900 uppercase">
                      Biên bản nhận trả xe (Lúc nhận)
                    </span>
                    <span className="text-[11px] text-emerald-700">
                      Nhận bởi: {selectedContract.returnRecord.performedBy}
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-3 text-slate-700">
                    <div>
                      <span className="text-slate-400 block">Giờ nhận thực tế:</span>
                      <strong>{formatDateTime(selectedContract.returnRecord.actualTime)}</strong>
                    </div>
                    <div>
                      <span className="text-slate-400 block">Số km (Odo):</span>
                      <strong className="font-mono">{selectedContract.returnRecord.odometer.toLocaleString('vi-VN')} km</strong>
                    </div>
                    <div>
                      <span className="text-slate-400 block">Nhiên liệu hoàn trả:</span>
                      <strong>{selectedContract.returnRecord.fuelLevel}/8 vạch</strong>
                    </div>
                  </div>
                  {selectedContract.returnRecord.damageFee > 0 && (
                    <p className="text-rose-700 font-bold text-[11px]">
                      Phạt hư hại / hụt xăng: {formatVND(selectedContract.returnRecord.damageFee)} ({selectedContract.returnRecord.damageNotes})
                    </p>
                  )}
                </div>
              )}

              {/* Financial Box */}
              <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-3">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                  Bảng kê chi phí & Tiền cọc
                </span>
                <div className="space-y-1.5">
                  <div className="flex justify-between">
                    <span className="text-slate-600">Tiền thuê cơ bản:</span>
                    <span className="font-mono font-bold text-slate-900">{formatVND(selectedContract.baseRentalFee)}</span>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>Phí giao nhận xe:</span>
                    <span className="font-mono">
                      {(selectedContract.deliveryFee || 0) > 0
                        ? `+${formatVND(selectedContract.deliveryFee || 0)}`
                        : '0 đ'}
                    </span>
                  </div>
                  {selectedContract.surcharges.length > 0
                    ? selectedContract.surcharges.map((s) => (
                        <div key={s.id} className="flex justify-between text-slate-600">
                          <span>+ {s.reason}:</span>
                          <span className="font-mono">+{formatVND(s.amount)}</span>
                        </div>
                      ))
                    : (selectedContract.otherSurcharges || 0) > 0 && (
                        <div className="flex justify-between text-slate-600">
                          <span>+ Phụ phí khác:</span>
                          <span className="font-mono">
                            +{formatVND(selectedContract.otherSurcharges || 0)}
                          </span>
                        </div>
                      )}
                  {selectedContract.discount > 0 && (
                    <div className="flex justify-between text-emerald-700">
                      <span>- Chiết khấu:</span>
                      <span className="font-mono">-{formatVND(selectedContract.discount)}</span>
                    </div>
                  )}
                  <div className="flex justify-between pt-1 border-t border-slate-200 font-extrabold text-sm">
                    <span>Tổng tiền dịch vụ:</span>
                    <span className="font-mono text-blue-700 text-base">{formatVND(selectedContract.totalServiceFee)}</span>
                  </div>
                  <div className="flex justify-between text-emerald-700 font-semibold">
                    <span>Đã thanh toán:</span>
                    <span className="font-mono">{formatVND(selectedContract.amountPaid)}</span>
                  </div>
                  <div className="flex justify-between text-amber-800 font-semibold">
                    <span>Còn lại cần thu:</span>
                    <span className="font-mono">
                      {formatVND(Math.max(0, selectedContract.totalServiceFee - selectedContract.amountPaid))}
                    </span>
                  </div>
                  <div className="flex justify-between pt-1 border-t border-indigo-200 text-indigo-900 font-bold bg-indigo-50/70 p-2 rounded-lg">
                    <span>TIỀN CỌC ĐẢM BẢO (TÁCH RIÊNG):</span>
                    <span className="font-mono text-sm">{formatVND(selectedContract.deposit)}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Actions Bar Depending on Status (Requirement!) */}
            <div className="shrink-0 p-4 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 bg-slate-50">
              <div className="flex flex-wrap items-center gap-2">
                {/* Print button hidden when contract is No-Show */}
                {canPrintContract(selectedContract) && (
                  <button
                    type="button"
                    onClick={() => {
                      if (!canPrintContract(selectedContract)) return;
                      setIsPrintContractOpen(true);
                    }}
                    className="px-3 py-2 text-xs font-bold text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-100 flex items-center gap-1.5 shadow-2xs cursor-pointer"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>In hợp đồng</span>
                  </button>
                )}

                {/* Cancel action if not completed or cancelled */}
                {selectedContract.status !== 'completed' && selectedContract.status !== 'cancelled' && (
                  <button
                    onClick={() => setIsCancelModalOpen(true)}
                    className="px-3 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 rounded-lg"
                  >
                    Hủy hợp đồng
                  </button>
                )}
              </div>

              {/* Main Workflow Buttons */}
              <div className="flex flex-wrap items-center gap-2">
                {(() => {
                  const selectedDisplay = getContractDisplayStatus(selectedContract, liveNowMs);
                  return (
                    <>
                      {canExtendPickupWait(selectedContract, liveNowMs) && (
                        <button
                          type="button"
                          disabled={actionBusyId === selectedContract.id}
                          onClick={() => void handleExtendPickupWait(selectedContract)}
                          className="px-3.5 py-2 text-xs font-bold text-amber-900 bg-amber-100 hover:bg-amber-200 border border-amber-300 rounded-xl flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                        >
                          <Clock className="w-3.5 h-3.5" />
                          <span>Gia hạn chờ +30p</span>
                        </button>
                      )}
                      {selectedDisplay.key === 'overdue_pickup' && (
                        <button
                          type="button"
                          onClick={() => {
                            setNoShowTarget(selectedContract);
                            setNoShowUnreachableChecked(false);
                          }}
                          className="px-3.5 py-2 text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 rounded-xl flex items-center gap-1.5 cursor-pointer"
                        >
                          <XCircle className="w-3.5 h-3.5" />
                          <span>Xác nhận không đến</span>
                        </button>
                      )}
                    </>
                  );
                })()}

                {/* Status: Confirmed -> Giao xe (chặn khi quá hạn nhận hoặc đã đến endDate) */}
                {canHandoverContract(selectedContract, liveNowMs) && (
                  <button
                    onClick={() => {
                      setActiveContractForAction(selectedContract);
                      setIsHandoverModalOpen(true);
                    }}
                    className="px-5 py-2.5 text-xs font-bold text-white bg-orange-500 hover:bg-orange-600 active:bg-orange-700 rounded-xl shadow-sm shadow-orange-500/20 flex items-center gap-1.5 transition-all cursor-pointer"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Tiến hành giao xe</span>
                  </button>
                )}

                {/* Status: Rented -> Gia hạn thuê + Nhận xe */}
                {selectedContract.status === 'rented' && (
                  <>
                    <button
                      type="button"
                      onClick={() => openRentalExtendModal(selectedContract)}
                      className="px-3.5 py-2 text-xs font-bold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 rounded-xl flex items-center gap-1.5 cursor-pointer"
                    >
                      <CalendarPlus className="w-4 h-4" />
                      <span>Gia hạn thuê</span>
                    </button>
                    <button
                      onClick={() => {
                        setActiveContractForAction(selectedContract);
                        setIsReturnModalOpen(true);
                      }}
                      className="px-5 py-2.5 text-xs font-bold text-white bg-sky-600 hover:bg-sky-700 active:bg-sky-800 rounded-xl shadow-sm shadow-sky-500/20 flex items-center gap-1.5 transition-all cursor-pointer"
                    >
                      <RotateCcw className="w-4 h-4" />
                      <span>Nhận trả xe</span>
                    </button>
                  </>
                )}

                {/* Status: Pending Settlement -> Quyết toán */}
                {selectedContract.status === 'pending_settlement' && (
                  <button
                    onClick={() => {
                      setActiveContractForAction(selectedContract);
                      setIsSettlementModalOpen(true);
                    }}
                    className="px-5 py-2.5 text-xs font-bold text-white bg-orange-500 hover:bg-orange-600 active:bg-orange-700 rounded-xl shadow-sm shadow-orange-500/20 flex items-center gap-1.5 transition-all cursor-pointer"
                  >
                    <Receipt className="w-4 h-4" />
                    <span>Quyết toán & Hoàn cọc</span>
                  </button>
                )}

                <button
                  onClick={() => setSelectedContractId(null)}
                  className="px-4 py-2.5 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 transition-colors cursor-pointer"
                >
                  Đóng
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* No-Show Confirmation Modal */}
      {noShowTarget && (
        <div className="fixed inset-0 z-60 bg-slate-900/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 border border-slate-200 shadow-2xl">
            <h4 className="font-extrabold text-base text-rose-700 flex items-center gap-2">
              <XCircle className="w-5 h-5" />
              <span>Xác nhận khách không đến ({noShowTarget.id})</span>
            </h4>
            <p className="text-xs text-slate-600">
              Thao tác này sẽ đánh dấu hợp đồng <strong>Không đến nhận xe</strong> và giải phóng xe về trạng thái sẵn sàng.
            </p>
            <label className="flex items-start gap-2.5 p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-900 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={noShowUnreachableChecked}
                onChange={(e) => setNoShowUnreachableChecked(e.target.checked)}
                className="mt-0.5 w-4 h-4 rounded border-rose-300 text-rose-600 focus:ring-rose-500 cursor-pointer"
              />
              <span>Xác nhận đã liên hệ khách nhưng không liên lạc được</span>
            </label>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                disabled={isNoShowSubmitting}
                onClick={() => {
                  setNoShowTarget(null);
                  setNoShowUnreachableChecked(false);
                }}
                className="px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg cursor-pointer"
              >
                Đóng
              </button>
              <button
                type="button"
                disabled={isNoShowSubmitting || !noShowUnreachableChecked}
                onClick={() => void handleConfirmNoShow()}
                className="inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 disabled:opacity-50 disabled:cursor-not-allowed rounded-lg cursor-pointer"
              >
                {isNoShowSubmitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>Xác nhận không đến</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Rental Extend Modal (POST /api/contracts/{id}/extend) */}
      {extendTarget && (
        <div className="fixed inset-0 z-60 bg-slate-900/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 border border-slate-200 shadow-2xl">
            <h4 className="font-extrabold text-base text-indigo-800 flex items-center gap-2">
              <CalendarPlus className="w-5 h-5" />
              <span>Gia hạn thuê hợp đồng {extendTarget.id}</span>
            </h4>
            <p className="text-xs text-slate-600">
              Hạn trả hiện tại: <strong>{formatDateTime(extendTarget.endDate)}</strong>
            </p>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Thời gian trả xe mới *
              </label>
              <input
                type="datetime-local"
                value={extendNewEndDate}
                onChange={(e) => setExtendNewEndDate(e.target.value)}
                className="w-full text-xs px-3 py-2 border border-slate-200 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                disabled={isExtendSubmitting}
                onClick={() => setExtendTarget(null)}
                className="px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="button"
                disabled={isExtendSubmitting || !extendNewEndDate}
                onClick={() => void handleConfirmRentalExtend()}
                className="inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 rounded-lg cursor-pointer"
              >
                {isExtendSubmitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>Xác nhận gia hạn</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Cancel Confirmation Modal */}
      {isCancelModalOpen && selectedContract && (
        <div className="fixed inset-0 z-60 bg-slate-900/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 border border-slate-200 shadow-2xl">
            <h4 className="font-extrabold text-base text-rose-600 flex items-center gap-2">
              <Ban className="w-5 h-5" />
              Xác nhận hủy hợp đồng {selectedContract.id}?
            </h4>
            <p className="text-xs text-slate-600">
              Khi hủy hợp đồng, xe sẽ tự động được giải phóng về trạng thái <strong>Sẵn sàng</strong> nếu chưa bàn giao.
            </p>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Lý do hủy hợp đồng *</label>
              <input
                type="text"
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
                className="w-full text-xs px-3 py-2 border border-slate-200 rounded-lg"
              />
            </div>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                onClick={() => setIsCancelModalOpen(false)}
                className="px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg"
              >
                Không hủy
              </button>
              <button
                onClick={async () => {
                  const ok = await cancelContract(selectedContract.id, cancelReason);
                  if (ok) {
                    setIsCancelModalOpen(false);
                  }
                }}
                className="px-4 py-1.5 text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 rounded-lg"
              >
                Đồng ý hủy
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
