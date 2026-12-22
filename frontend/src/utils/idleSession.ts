export const IDLE_TIMEOUT_MS = 30 * 60 * 1000; // 30 phút không thao tác
export const HEARTBEAT_THROTTLE_MS = 30 * 1000; // Throttle xác nhận hoạt động ~30 giây
export const ACTIVITY_STORAGE_THROTTLE_MS = 5 * 1000; // Giảm tần suất ghi localStorage khi di chuyển chuột/cuộn
export const IDLE_SAFETY_CHECK_INTERVAL_MS = 15 * 1000; // Kiểm tra định kỳ phòng sleep/throttle timer

export const SESSION_ACTIVITY_STORAGE_KEY = 'driverent_live_session_activity';
export const SESSION_LOGOUT_EVENT_KEY = 'driverent_live_session_logout_event';

export type SessionLogoutReason = 'manual' | 'idle' | 'expired' | 'unauthorized';

export interface StoredSessionActivity {
  sessionId: string;
  lastActivityAt: number;
  lastHeartbeatAt?: number;
}

export interface StoredLogoutEvent {
  reason: SessionLogoutReason;
  at: number;
  sessionId?: string;
}

export interface ParsedJwtTimestamps {
  iatMs: number | null;
  expMs: number | null;
}

export type SessionEvaluationResult =
  | {
      valid: false;
      reason: 'idle' | 'expired';
    }
  | {
      valid: true;
      sessionId: string;
      lastActivityAt: number;
      absoluteExpiryMs: number | null;
      deadlineMs: number;
      needsPersistActivity: boolean;
    };

export function generateSessionId(): string {
  return `sess_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

export function parseJwtTimestamps(token: string | null): ParsedJwtTimestamps {
  if (!token || typeof token !== 'string') {
    return { iatMs: null, expMs: null };
  }

  try {
    const parts = token.split('.');
    if (parts.length < 2 || !parts[1]) {
      return { iatMs: null, expMs: null };
    }

    const base64Url = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const padLength = (4 - (base64Url.length % 4)) % 4;
    const base64 = base64Url + '='.repeat(padLength);
    const jsonStr = atob(base64);
    const payload = JSON.parse(jsonStr) as Record<string, unknown>;

    const expSec = typeof payload.exp === 'number' && Number.isFinite(payload.exp) ? payload.exp : null;
    const iatSec =
      typeof payload.iat === 'number' && Number.isFinite(payload.iat)
        ? payload.iat
        : typeof payload.nbf === 'number' && Number.isFinite(payload.nbf)
          ? payload.nbf
          : null;

    return {
      iatMs: iatSec !== null && iatSec > 0 ? iatSec * 1000 : null,
      expMs: expSec !== null && expSec > 0 ? expSec * 1000 : null
    };
  } catch {
    return { iatMs: null, expMs: null };
  }
}

export function getAbsoluteTokenExpiryMs(
  token: string | null,
  storedExpiresAt: string | null
): number | null {
  const candidates: number[] = [];

  if (storedExpiresAt) {
    const parsed = Date.parse(storedExpiresAt);
    if (Number.isFinite(parsed) && parsed > 0) {
      candidates.push(parsed);
    }
  }

  const { expMs } = parseJwtTimestamps(token);
  if (expMs !== null && Number.isFinite(expMs) && expMs > 0) {
    candidates.push(expMs);
  }

  if (candidates.length === 0) return null;
  return Math.min(...candidates);
}

export function readStoredSessionActivity(): StoredSessionActivity | null {
  try {
    const raw = localStorage.getItem(SESSION_ACTIVITY_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredSessionActivity>;
    if (
      !parsed ||
      typeof parsed.lastActivityAt !== 'number' ||
      !Number.isFinite(parsed.lastActivityAt) ||
      parsed.lastActivityAt <= 0
    ) {
      return null;
    }
    return {
      sessionId: typeof parsed.sessionId === 'string' && parsed.sessionId ? parsed.sessionId : generateSessionId(),
      lastActivityAt: parsed.lastActivityAt,
      lastHeartbeatAt:
        typeof parsed.lastHeartbeatAt === 'number' && Number.isFinite(parsed.lastHeartbeatAt)
          ? parsed.lastHeartbeatAt
          : undefined
    };
  } catch {
    return null;
  }
}

export function writeStoredSessionActivity(activity: StoredSessionActivity): void {
  try {
    localStorage.setItem(SESSION_ACTIVITY_STORAGE_KEY, JSON.stringify(activity));
  } catch {
    // ignore storage errors
  }
}

export function clearStoredSessionActivity(): void {
  try {
    localStorage.removeItem(SESSION_ACTIVITY_STORAGE_KEY);
  } catch {
    // ignore storage errors
  }
}

export function writeLogoutBroadcastEvent(reason: SessionLogoutReason, sessionId?: string): void {
  try {
    const payload: StoredLogoutEvent = {
      reason,
      at: Date.now(),
      sessionId
    };
    localStorage.setItem(SESSION_LOGOUT_EVENT_KEY, JSON.stringify(payload));
  } catch {
    // ignore storage errors
  }
}

export function readLogoutBroadcastEvent(rawValue: string | null): StoredLogoutEvent | null {
  if (!rawValue) return null;
  try {
    const parsed = JSON.parse(rawValue) as Partial<StoredLogoutEvent>;
    if (!parsed || typeof parsed.at !== 'number' || !parsed.reason) return null;
    if (
      parsed.reason !== 'manual' &&
      parsed.reason !== 'idle' &&
      parsed.reason !== 'expired' &&
      parsed.reason !== 'unauthorized'
    ) {
      return null;
    }
    return {
      reason: parsed.reason,
      at: parsed.at,
      sessionId: typeof parsed.sessionId === 'string' ? parsed.sessionId : undefined
    };
  } catch {
    return null;
  }
}

export function evaluateSessionStatus(params: {
  token: string | null;
  storedExpiresAt: string | null;
  storedActivity: StoredSessionActivity | null;
  now?: number;
}): SessionEvaluationResult {
  const now = params.now ?? Date.now();
  const { token, storedExpiresAt, storedActivity } = params;

  if (!token) {
    return { valid: false, reason: 'expired' };
  }

  const absoluteExpiryMs = getAbsoluteTokenExpiryMs(token, storedExpiresAt);
  if (absoluteExpiryMs !== null && now >= absoluteExpiryMs) {
    return { valid: false, reason: 'expired' };
  }

  let lastActivityAt: number;
  let sessionId: string;
  let needsPersistActivity = false;

  if (storedActivity && Number.isFinite(storedActivity.lastActivityAt) && storedActivity.lastActivityAt > 0) {
    lastActivityAt = storedActivity.lastActivityAt;
    sessionId = storedActivity.sessionId || generateSessionId();
  } else {
    // Phiên cũ chưa có timestamp: dùng thời gian phát hành token (iat) nếu có, không thì yêu cầu đăng nhập lại
    const { iatMs } = parseJwtTimestamps(token);
    if (iatMs === null || !Number.isFinite(iatMs) || iatMs <= 0) {
      return { valid: false, reason: 'expired' };
    }
    lastActivityAt = iatMs;
    sessionId = generateSessionId();
    needsPersistActivity = true;
  }

  if (now - lastActivityAt >= IDLE_TIMEOUT_MS) {
    return { valid: false, reason: 'idle' };
  }

  const idleDeadlineMs = lastActivityAt + IDLE_TIMEOUT_MS;
  const deadlineMs =
    absoluteExpiryMs !== null ? Math.min(idleDeadlineMs, absoluteExpiryMs) : idleDeadlineMs;

  return {
    valid: true,
    sessionId,
    lastActivityAt,
    absoluteExpiryMs,
    deadlineMs,
    needsPersistActivity
  };
}

export function getLogoutToastMessage(reason: SessionLogoutReason): {
  message: string;
  type: 'info' | 'warning';
} {
  switch (reason) {
    case 'idle':
      return {
        message: 'Phiên đăng nhập đã hết hạn sau 30 phút không thao tác. Vui lòng đăng nhập lại.',
        type: 'warning'
      };
    case 'expired':
    case 'unauthorized':
      return {
        message: 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.',
        type: 'warning'
      };
    case 'manual':
    default:
      return {
        message: 'Đã đăng xuất khỏi phiên làm việc',
        type: 'info'
      };
  }
}
