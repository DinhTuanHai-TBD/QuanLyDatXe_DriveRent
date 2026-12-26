import { RentalContract } from '../types';

export type ContractDisplayStatusKey =
  | 'draft'
  | 'confirmed'
  | 'awaiting_pickup'
  | 'late_pickup'
  | 'overdue_pickup'
  | 'rented'
  | 'due_soon_return'
  | 'overdue_return'
  | 'pending_settlement'
  | 'completed'
  | 'no_show'
  | 'cancelled';

export interface ContractDisplayStatusInfo {
  key: ContractDisplayStatusKey;
  text: string;
  bg: string;
  textCol: string;
  border: string;
  dot: string;
  rowClass: string;
  priority: number;
  isUrgent: boolean;
  timeNote?: string;
}

export const CONTRACT_DISPLAY_STATUS_OPTIONS: Array<{
  key: ContractDisplayStatusKey;
  label: string;
}> = [
  { key: 'overdue_pickup', label: 'Quá hạn nhận xe' },
  { key: 'late_pickup', label: 'Trễ nhận xe' },
  { key: 'awaiting_pickup', label: 'Chờ nhận xe' },
  { key: 'overdue_return', label: 'Quá hạn trả xe' },
  { key: 'due_soon_return', label: 'Sắp đến hạn trả' },
  { key: 'pending_settlement', label: 'Chờ quyết toán' },
  { key: 'confirmed', label: 'Đã xác nhận' },
  { key: 'rented', label: 'Đang thuê' },
  { key: 'draft', label: 'Nháp' },
  { key: 'completed', label: 'Hoàn thành' },
  { key: 'no_show', label: 'Không đến nhận xe' },
  { key: 'cancelled', label: 'Đã hủy' }
];

const THIRTY_MINUTES_MS = 30 * 60 * 1000;
const DEFAULT_WARNING_MINUTES = 60;
const DEFAULT_NOSHOW_MINUTES = 120;

export function formatDurationVi(ms: number): string {
  const totalMinutes = Math.max(1, Math.floor(Math.abs(ms) / 60000));
  if (totalMinutes < 60) {
    return `${totalMinutes} phút`;
  }
  const totalHours = Math.floor(totalMinutes / 60);
  const remMinutes = totalMinutes % 60;
  if (totalHours < 24) {
    return remMinutes > 0 ? `${totalHours} giờ ${remMinutes} phút` : `${totalHours} giờ`;
  }
  const days = Math.floor(totalHours / 24);
  const remHours = totalHours % 24;
  return remHours > 0 ? `${days} ngày ${remHours} giờ` : `${days} ngày`;
}

function parseIsoMs(value?: string): number | null {
  if (!value) return null;
  const ms = Date.parse(value);
  return Number.isNaN(ms) ? null : ms;
}

/**
 * Kiểm tra hợp đồng có được phép bàn giao xe hay không:
 * Chỉ cho phép khi ở trạng thái Confirmed, chưa quá hạn nhận xe (overdue_pickup) và chưa đến endDate.
 */
export function canHandoverContract(
  contract: Pick<
    RentalContract,
    'status' | 'startDate' | 'endDate' | 'warningAt' | 'noShowAt' | 'extensionMinutes' | 'noShow'
  >,
  nowMs: number = Date.now()
): boolean {
  if (contract.status !== 'confirmed') return false;
  const endMs = parseIsoMs(contract.endDate);
  if (endMs !== null && nowMs >= endMs) return false;
  const display = getContractDisplayStatus(contract, nowMs);
  return display.key !== 'overdue_pickup';
}

/**
 * Kiểm tra hợp đồng có được phép gia hạn chờ nhận xe hay không:
 * Chỉ cho phép khi đang trễ/quá hạn nhận và chưa hết thời gian thuê (endDate).
 */
export function canExtendPickupWait(
  contract: Pick<
    RentalContract,
    'status' | 'startDate' | 'endDate' | 'warningAt' | 'noShowAt' | 'extensionMinutes' | 'noShow'
  >,
  nowMs: number = Date.now()
): boolean {
  if (contract.status !== 'confirmed') return false;
  const endMs = parseIsoMs(contract.endDate);
  if (endMs !== null && nowMs >= endMs) return false;
  const display = getContractDisplayStatus(contract, nowMs);
  return display.key === 'late_pickup' || display.key === 'overdue_pickup';
}

/**
 * Kiểm tra hợp đồng có được phép in hay không:
 * Chặn in đối với hợp đồng ở trạng thái Không đến nhận xe (cancelled + noShow).
 */
export function canPrintContract(
  contract: Pick<RentalContract, 'status' | 'noShow'>
): boolean {
  return !(contract.status === 'cancelled' && Boolean(contract.noShow));
}

export function getContractDisplayStatus(
  contract: Pick<
    RentalContract,
    'status' | 'startDate' | 'endDate' | 'warningAt' | 'noShowAt' | 'extensionMinutes' | 'noShow'
  >,
  nowMs: number = Date.now()
): ContractDisplayStatusInfo {
  const startMs = parseIsoMs(contract.startDate);
  const endMs = parseIsoMs(contract.endDate);
  const extMs = Math.max(0, Number(contract.extensionMinutes || 0)) * 60 * 1000;

  if (contract.status === 'draft') {
    return {
      key: 'draft',
      text: 'Nháp',
      bg: 'bg-slate-100',
      textCol: 'text-slate-600',
      border: 'border-slate-200',
      dot: 'bg-slate-400',
      rowClass: '',
      priority: 9,
      isUrgent: false
    };
  }

  if (contract.status === 'pending_settlement') {
    return {
      key: 'pending_settlement',
      text: 'Chờ quyết toán',
      bg: 'bg-purple-50',
      textCol: 'text-purple-700',
      border: 'border-purple-200',
      dot: 'bg-purple-500',
      rowClass: 'bg-purple-50/35',
      priority: 6,
      isUrgent: true
    };
  }

  if (contract.status === 'completed') {
    return {
      key: 'completed',
      text: 'Hoàn thành',
      bg: 'bg-emerald-50',
      textCol: 'text-emerald-700',
      border: 'border-emerald-200',
      dot: 'bg-emerald-500',
      rowClass: '',
      priority: 10,
      isUrgent: false
    };
  }

  if (contract.status === 'cancelled') {
    if (contract.noShow) {
      return {
        key: 'no_show',
        text: 'Không đến nhận xe',
        bg: 'bg-rose-50',
        textCol: 'text-rose-700',
        border: 'border-rose-200',
        dot: 'bg-rose-500',
        rowClass: '',
        priority: 11,
        isUrgent: false
      };
    }
    return {
      key: 'cancelled',
      text: 'Đã hủy',
      bg: 'bg-slate-100',
      textCol: 'text-slate-600',
      border: 'border-slate-200',
      dot: 'bg-slate-400',
      rowClass: '',
      priority: 12,
      isUrgent: false
    };
  }

  if (contract.status === 'confirmed') {
    const warningMs =
      parseIsoMs(contract.warningAt) ??
      (startMs !== null ? startMs + DEFAULT_WARNING_MINUTES * 60 * 1000 + extMs : null);
    const noShowMs =
      parseIsoMs(contract.noShowAt) ??
      (startMs !== null ? startMs + DEFAULT_NOSHOW_MINUTES * 60 * 1000 + extMs : null);

    // Từ noShowAt trở đi: Quá hạn nhận xe (kể cả đã quá endDate)
    if (noShowMs !== null && nowMs >= noShowMs) {
      const lateSince = startMs !== null ? Math.max(0, nowMs - startMs) : nowMs - noShowMs;
      return {
        key: 'overdue_pickup',
        text: 'Quá hạn nhận xe',
        bg: 'bg-rose-100',
        textCol: 'text-rose-800',
        border: 'border-rose-300',
        dot: 'bg-rose-600',
        rowClass: 'bg-rose-50/70',
        priority: 1,
        isUrgent: true,
        timeNote: `Trễ nhận ${formatDurationVi(lateSince)}`
      };
    }

    // Từ warningAt trở đi: Trễ nhận xe
    if (warningMs !== null && nowMs >= warningMs) {
      const lateSince = startMs !== null ? Math.max(0, nowMs - startMs) : nowMs - warningMs;
      return {
        key: 'late_pickup',
        text: 'Trễ nhận xe',
        bg: 'bg-amber-100',
        textCol: 'text-amber-900',
        border: 'border-amber-300',
        dot: 'bg-amber-500',
        rowClass: 'bg-amber-50/65',
        priority: 3,
        isUrgent: true,
        timeNote: `Trễ nhận ${formatDurationVi(lateSince)}`
      };
    }

    // Từ startDate trở đi: Chờ nhận xe
    if (startMs !== null && nowMs >= startMs) {
      const waitingDuration = nowMs - startMs;
      return {
        key: 'awaiting_pickup',
        text: 'Chờ nhận xe',
        bg: 'bg-sky-50',
        textCol: 'text-sky-800',
        border: 'border-sky-300',
        dot: 'bg-sky-500',
        rowClass: 'bg-sky-50/40',
        priority: 5,
        isUrgent: true,
        timeNote: waitingDuration >= 60000 ? `Đã quá giờ hẹn ${formatDurationVi(waitingDuration)}` : 'Đến giờ nhận xe'
      };
    }

    // Trước startDate: Đã xác nhận
    return {
      key: 'confirmed',
      text: 'Đã xác nhận',
      bg: 'bg-sky-50',
      textCol: 'text-sky-700',
      border: 'border-sky-200',
      dot: 'bg-sky-500',
      rowClass: '',
      priority: 8,
      isUrgent: false
    };
  }

  if (contract.status === 'rented') {
    if (endMs !== null && nowMs >= endMs) {
      return {
        key: 'overdue_return',
        text: 'Quá hạn trả xe',
        bg: 'bg-rose-100',
        textCol: 'text-rose-800',
        border: 'border-rose-300',
        dot: 'bg-rose-600',
        rowClass: 'bg-rose-50/70',
        priority: 2,
        isUrgent: true,
        timeNote: `Trễ trả ${formatDurationVi(nowMs - endMs)}`
      };
    }

    if (endMs !== null && nowMs >= endMs - THIRTY_MINUTES_MS) {
      return {
        key: 'due_soon_return',
        text: 'Sắp đến hạn trả',
        bg: 'bg-amber-100',
        textCol: 'text-amber-900',
        border: 'border-amber-300',
        dot: 'bg-amber-500',
        rowClass: 'bg-amber-50/55',
        priority: 4,
        isUrgent: true,
        timeNote: `Còn ${formatDurationVi(endMs - nowMs)} đến hạn trả`
      };
    }

    return {
      key: 'rented',
      text: 'Đang thuê',
      bg: 'bg-indigo-50',
      textCol: 'text-indigo-700',
      border: 'border-indigo-200',
      dot: 'bg-indigo-500',
      rowClass: '',
      priority: 7,
      isUrgent: false
    };
  }

  return {
    key: 'confirmed',
    text: 'Đã xác nhận',
    bg: 'bg-slate-50',
    textCol: 'text-slate-600',
    border: 'border-slate-200',
    dot: 'bg-slate-400',
    rowClass: '',
    priority: 8,
    isUrgent: false
  };
}
