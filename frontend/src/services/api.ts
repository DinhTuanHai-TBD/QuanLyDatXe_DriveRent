import {
  Vehicle,
  Customer,
  RentalContract,
  MaintenanceTask,
  OnlineBooking,
  User,
  UserRole,
  VehicleStatus,
  VehicleType,
  ContractStatus,
  BookingStatus,
  MaintenanceStatus,
  PricingType,
  PickupPolicy,
  PickupQueueItem
} from '../types';

const API_BASE_URL =
  import.meta.env.VITE_API_URL ||
  (import.meta.env.PROD
    ? 'https://quanlydatxe-driverent.onrender.com/api'
    : 'http://localhost:5075/api');

export const AUTH_TOKEN_STORAGE_KEY = 'driverent_live_access_token';
export const AUTH_TOKEN_EXPIRES_KEY = 'driverent_live_token_expires_at';

export class UnauthorizedError extends Error {
  status: number;
  constructor(message = 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.') {
    super(message);
    this.name = 'UnauthorizedError';
    this.status = 401;
  }
}

export class ForbiddenError extends Error {
  status: number;
  constructor(message = 'Bạn không có quyền truy cập chức năng này.') {
    super(message);
    this.name = 'ForbiddenError';
    this.status = 403;
  }
}

export function getAuthToken(): string | null {
  try {
    const token = localStorage.getItem(AUTH_TOKEN_STORAGE_KEY);
    return token && token.trim() ? token : null;
  } catch {
    return null;
  }
}

export function getAuthTokenExpiresAt(): string | null {
  try {
    const expiresAt = localStorage.getItem(AUTH_TOKEN_EXPIRES_KEY);
    return expiresAt && expiresAt.trim() ? expiresAt.trim() : null;
  } catch {
    return null;
  }
}

export function setAuthToken(token: string | null, expiresAt?: string): void {
  try {
    if (token && token.trim()) {
      localStorage.setItem(AUTH_TOKEN_STORAGE_KEY, token.trim());
      if (expiresAt) {
        localStorage.setItem(AUTH_TOKEN_EXPIRES_KEY, expiresAt);
      } else {
        localStorage.removeItem(AUTH_TOKEN_EXPIRES_KEY);
      }
    } else {
      localStorage.removeItem(AUTH_TOKEN_STORAGE_KEY);
      localStorage.removeItem(AUTH_TOKEN_EXPIRES_KEY);
    }
  } catch {
    // ignore storage errors
  }
}

export function clearAuthToken(): void {
  setAuthToken(null);
}

// Bảng ánh xạ asset cục bộ sau khi Vite đóng gói để giải quyết các đường dẫn ảnh từ Backend
const bundledImages: Record<string, string> = import.meta.glob(
  '../assets/images/*.{png,jpg,jpeg,webp,svg}',
  { eager: true, import: 'default' }
);

export function resolveVehicleImage(rawPath?: string): string {
  if (!rawPath) return '';
  if (rawPath.startsWith('http://') || rawPath.startsWith('https://') || rawPath.startsWith('data:')) {
    return rawPath;
  }
  // Nếu là đường dẫn từ kho lưu trữ ảnh riêng (/storage/...) của Backend thì ghép với domain Backend
  if (rawPath.startsWith('/storage/')) {
    const backendOrigin = API_BASE_URL.replace(/\/api\/?$/, '');
    return `${backendOrigin}${rawPath}`;
  }
  const clean = rawPath.replace(/\\/g, '/');
  const fileName = clean.split('/').pop() || '';
  if (!fileName) return rawPath;

  for (const [path, url] of Object.entries(bundledImages)) {
    if (path.endsWith('/' + fileName)) {
      return url as string;
    }
  }
  return rawPath;
}

// Check if backend is alive
export async function checkBackendHealth(): Promise<boolean> {
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 5000);
    const res = await fetch(`${API_BASE_URL}/vehicles`, {
      signal: controller.signal
    });
    clearTimeout(timeoutId);
    return res.ok;
  } catch {
    return false;
  }
}

// ---------------- VEHICLES ----------------
export function mapBackendVehicle(bv: any): Vehicle {
  const isElectric =
    bv.name?.toLowerCase().includes('vf') ||
    bv.name?.toLowerCase().includes('vinfast') ||
    bv.category?.toLowerCase().includes('điện');

  const type: VehicleType =
    bv.type?.toLowerCase() === 'motorbike' || bv.type === 1 ? 'motorbike' : 'car';

  let status: VehicleStatus = 'available';
  const stLower = (bv.status || '').toString().toLowerCase();
  if (stLower === 'rented' || stLower === '2') status = 'rented';
  else if (stLower === 'maintenance' || stLower === '3') status = 'maintenance';

  let features: string[] = [];
  if (Array.isArray(bv.features)) {
    features = bv.features;
  } else if (typeof bv.features === 'string') {
    features = bv.features.split(',').map((f: string) => f.trim()).filter(Boolean);
  }

  return {
    id: bv.id,
    name: bv.name,
    plateNumber: bv.plateNumber,
    type,
    category: bv.category || (type === 'motorbike' ? 'Xe máy' : 'Sedan'),
    status,
    hourlyPrice: Number(bv.hourlyPrice || 0),
    dailyPrice: Number(bv.dailyPrice || 0),
    currentOdometer: Number(bv.currentOdometer || 0),
    fuelLevel: Number(bv.fuelLevel || 8),
    image: resolveVehicleImage(bv.image),
    interiorImage: resolveVehicleImage(bv.interiorImage),
    trunkImage: resolveVehicleImage(bv.trunkImage),
    year: Number(bv.year || 2023),
    color: bv.color || '',
    transmission: bv.transmission || (type === 'motorbike' ? 'Tay ga' : 'Tự động'),
    features,
    insuranceExpiry: bv.insuranceExpiry ? new Date(bv.insuranceExpiry).toISOString() : '',
    registrationExpiry: bv.registrationExpiry ? new Date(bv.registrationExpiry).toISOString() : '',
    lastMaintenanceDate: bv.lastMaintenanceDate ? new Date(bv.lastMaintenanceDate).toISOString() : '',
    lastMaintenanceKm: Number(bv.lastMaintenanceKm || 0),
    nextMaintenanceDate: bv.nextMaintenanceDate ? new Date(bv.nextMaintenanceDate).toISOString() : '',
    nextMaintenanceKm: bv.nextMaintenanceKm ? Number(bv.nextMaintenanceKm) : undefined,
    bodyType: type === 'motorbike' ? 'Xe máy' : 'Sedan',
    seats: type === 'motorbike' ? 2 : 5,
    range: isElectric ? '300km (NEDC)' : '5.8L/100km',
    luggage: type === 'motorbike' ? 'Cốp 1 nón bảo hiểm' : 'Dung tích cốp rộng',
    fuelType: isElectric ? 'electric' : type === 'car' ? 'gasoline' : undefined,
    notes: bv.notes || ''
  };
}

export async function fetchVehiclesFromApi(): Promise<Vehicle[]> {
  const res = await fetch(`${API_BASE_URL}/vehicles`);
  if (!res.ok) throw new Error('Failed to fetch vehicles');
  const data = await res.json();
  return data.map(mapBackendVehicle);
}

export async function createVehicleApi(v: Partial<Vehicle>): Promise<Vehicle> {
  const body = {
    name: v.name,
    plateNumber: v.plateNumber,
    type: v.type === 'motorbike' ? 'Motorbike' : 'Car',
    category: v.category,
    hourlyPrice: v.hourlyPrice,
    dailyPrice: v.dailyPrice,
    currentOdometer: v.currentOdometer,
    fuelLevel: v.fuelLevel,
    image: v.image,
    interiorImage: v.interiorImage || '',
    trunkImage: v.trunkImage || '',
    year: v.year,
    color: v.color,
    transmission: v.transmission,
    features: Array.isArray(v.features) ? v.features.join(', ') : v.features,
    insuranceExpiry: v.insuranceExpiry ? new Date(v.insuranceExpiry).toISOString() : null,
    registrationExpiry: v.registrationExpiry ? new Date(v.registrationExpiry).toISOString() : null,
    notes: v.notes
  };

  const res = await fetch(`${API_BASE_URL}/vehicles`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });
  if (!res.ok) throw new Error('Failed to create vehicle');
  const created = await res.json();
  return mapBackendVehicle(created);
}

export async function updateVehicleStatusApi(id: string, status: VehicleStatus): Promise<boolean> {
  const backendStatus =
    status === 'available' ? 'Available' : status === 'rented' ? 'Rented' : 'Maintenance';
  const res = await fetch(`${API_BASE_URL}/vehicles/${id}/status`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(backendStatus)
  });
  return res.ok;
}

export async function uploadImageToStorageApi(
  file: File,
  folder: 'vehicles' | 'handover' | 'general' = 'vehicles'
): Promise<{ fileName: string; relativePath: string; url: string; size: number }> {
  const formData = new FormData();
  formData.append('file', file);
  const res = await fetch(`${API_BASE_URL}/storage/upload?folder=${encodeURIComponent(folder)}`, {
    method: 'POST',
    body: formData
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || 'Không thể tải ảnh lên Storage');
  }
  return res.json();
}

export async function updateVehicleImagesApi(
  id: string,
  images: { image?: string; interiorImage?: string; trunkImage?: string }
): Promise<Vehicle> {
  const res = await fetch(`${API_BASE_URL}/vehicles/${id}/images`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(images)
  });
  if (!res.ok) throw new Error('Không thể cập nhật ảnh xe');
  const updated = await res.json();
  return mapBackendVehicle(updated);
}

// ---------------- CONTRACTS ----------------
function mapBackendPricingType(raw: any): PricingType {
  const val = (raw || '').toString().toLowerCase();
  if (val === 'hourly') return 'hourly';
  if (val === 'monthly') return 'monthly';
  return 'daily';
}

function toBackendPricingType(pricingType: PricingType): 'Daily' | 'Monthly' {
  return pricingType === 'monthly' ? 'Monthly' : 'Daily';
}

export function mapBackendContract(bc: any): RentalContract {
  const statusMap: Record<string, ContractStatus> = {
    Draft: 'draft',
    Confirmed: 'confirmed',
    Rented: 'rented',
    PendingSettlement: 'pending_settlement',
    Completed: 'completed',
    Cancelled: 'cancelled'
  };

  const deliveryFee = Math.max(0, Number(bc.deliveryFee || 0));
  const rawSurchargesTotal =
    bc.surchargesTotal !== undefined && bc.surchargesTotal !== null
      ? Math.max(0, Number(bc.surchargesTotal || 0))
      : undefined;
  const otherSurcharges =
    bc.otherSurcharges !== undefined && bc.otherSurcharges !== null
      ? Math.max(0, Number(bc.otherSurcharges || 0))
      : rawSurchargesTotal !== undefined
        ? Math.max(0, rawSurchargesTotal - deliveryFee)
        : 0;
  const surchargesTotal =
    rawSurchargesTotal !== undefined ? rawSurchargesTotal : deliveryFee + otherSurcharges;

  return {
    id: bc.id,
    vehicleId: bc.vehicleId,
    customerId: bc.customerId,
    pricingType: mapBackendPricingType(bc.pricingType),
    status: statusMap[bc.status] || 'confirmed',
    startDate: bc.startDate ? new Date(bc.startDate).toISOString() : '',
    endDate: bc.endDate ? new Date(bc.endDate).toISOString() : '',
    pickupLocation: typeof bc.pickupLocation === 'string' ? bc.pickupLocation : '',
    returnLocation: typeof bc.returnLocation === 'string' ? bc.returnLocation : '',
    rate: Number(bc.rate || 0),
    units: Number(bc.units || 1),
    baseRentalFee: Number(bc.baseRentalFee || 0),
    deliveryFee,
    otherSurcharges,
    surchargesTotal,
    deposit: Number(bc.deposit || 0),
    discount: Number(bc.discount || 0),
    surcharges: [],
    totalServiceFee: Number(bc.totalServiceFee || 0),
    amountPaid: Number(bc.amountPaid || 0),
    note: bc.note || '',
    handoverRecord: bc.handoverRecord || undefined,
    returnRecord: bc.returnRecord || undefined,
    finalSettlement: bc.finalSettlement || undefined,
    createdAt: bc.createdAt ? new Date(bc.createdAt).toISOString() : new Date().toISOString(),
    createdBy: bc.createdBy || 'Hệ thống',
    warningAt: bc.warningAt ? new Date(bc.warningAt).toISOString() : undefined,
    noShowAt: bc.noShowAt ? new Date(bc.noShowAt).toISOString() : undefined,
    extensionMinutes:
      bc.extensionMinutes !== undefined && bc.extensionMinutes !== null
        ? Math.max(0, Number(bc.extensionMinutes || 0))
        : 0,
    noShow: Boolean(bc.noShow)
  };
}

export async function fetchContractsFromApi(): Promise<RentalContract[]> {
  const token = getAuthToken();
  const headers: Record<string, string> = { Accept: 'application/json' };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  const res = await fetch(`${API_BASE_URL}/contracts`, { headers });
  if (!res.ok) throw new Error('Failed to fetch contracts');
  const data = await res.json();
  return data.map(mapBackendContract);
}

export async function createContractApi(contract: any): Promise<RentalContract> {
  const deliveryFee = Math.max(0, Math.round(Number(contract.deliveryFee || 0)));
  const otherFromItems = Array.isArray(contract.surcharges)
    ? contract.surcharges.reduce((sum: number, s: { amount?: number }) => sum + Number(s?.amount || 0), 0)
    : 0;
  const otherSurcharges = Math.max(
    0,
    Math.round(
      contract.otherSurcharges !== undefined ? Number(contract.otherSurcharges) : otherFromItems
    )
  );

  const body = {
    vehicleId: contract.vehicleId,
    customerId: contract.customerId,
    pricingType: toBackendPricingType(contract.pricingType),
    startDate: new Date(contract.startDate).toISOString(),
    endDate: new Date(contract.endDate).toISOString(),
    pickupLocation: typeof contract.pickupLocation === 'string' ? contract.pickupLocation.trim() : '',
    returnLocation: typeof contract.returnLocation === 'string' ? contract.returnLocation.trim() : '',
    deliveryFee,
    otherSurcharges,
    deposit: contract.deposit,
    discount: contract.discount || 0,
    initialAmountPaid: contract.amountPaid || 0,
    note: contract.note || ''
  };

  const token = getAuthToken();
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE_URL}/contracts`, {
    method: 'POST',
    headers,
    body: JSON.stringify(body)
  });
  if (res.status === 401) {
    const errorData = await res.json().catch(() => ({}));
    throw new UnauthorizedError(
      errorData.message || 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.'
    );
  }
  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.message || 'Không thể tạo hợp đồng trên máy chủ. Vui lòng thử lại.');
  }
  const data = await res.json();
  return mapBackendContract(data);
}

export async function extendContractRentalApi(
  id: string,
  newEndDate: string
): Promise<RentalContract> {
  const token = getAuthToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    Accept: 'application/json'
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE_URL}/contracts/${encodeURIComponent(id)}/extend`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ newEndDate: new Date(newEndDate).toISOString() })
  });
  if (res.status === 401) {
    const errorData = await res.json().catch(() => ({}));
    throw new UnauthorizedError(
      errorData.message || 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.'
    );
  }
  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.message || 'Không thể gia hạn thời gian thuê. Vui lòng thử lại.');
  }
  const data = await res.json();
  return mapBackendContract(data);
}

export async function handoverContractApi(id: string, record: any): Promise<RentalContract> {
  const token = getAuthToken();
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const body = {
    actualTime: record.actualTime ? new Date(record.actualTime).toISOString() : new Date().toISOString(),
    odometer: Math.round(Number(record.odometer || 0)),
    fuelLevel: Math.round(Number(record.fuelLevel ?? 8)),
    accessories: Array.isArray(record.accessories)
      ? record.accessories.join(', ')
      : String(record.accessories || ''),
    notes: String(record.notes || ''),
    photos: Array.isArray(record.photos)
      ? record.photos.filter(Boolean).join(',')
      : String(record.photos || ''),
    performedBy: String(record.performedBy || 'Nhân viên')
  };

  const res = await fetch(`${API_BASE_URL}/contracts/${encodeURIComponent(id)}/handover`, {
    method: 'POST',
    headers,
    body: JSON.stringify(body)
  });
  if (res.status === 401) {
    const errorData = await res.json().catch(() => ({}));
    throw new UnauthorizedError(
      errorData.message || 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.'
    );
  }
  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.message || 'Không thể bàn giao xe trên máy chủ. Vui lòng thử lại.');
  }
  const data = await res.json();
  return mapBackendContract(data);
}

export async function returnContractApi(id: string, record: any): Promise<RentalContract> {
  const token = getAuthToken();
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const postStatusRaw = String(record.postStatus || 'available').toLowerCase();
  const body = {
    actualTime: record.actualTime ? new Date(record.actualTime).toISOString() : new Date().toISOString(),
    odometer: Math.round(Number(record.odometer || 0)),
    fuelLevel: Math.round(Number(record.fuelLevel ?? 8)),
    checklist: record.checklist || {
      body: true,
      tires: true,
      lights: true,
      mirrors: true,
      fuel: true,
      accessories: true
    },
    damageNotes: String(record.damageNotes || ''),
    damageFee: Math.max(0, Number(record.damageFee || 0)),
    photos: Array.isArray(record.photos)
      ? record.photos.filter(Boolean).join(',')
      : String(record.photos || ''),
    postStatus: postStatusRaw === 'maintenance' ? 'Maintenance' : 'Available',
    performedBy: String(record.performedBy || 'Nhân viên')
  };

  const res = await fetch(`${API_BASE_URL}/contracts/${encodeURIComponent(id)}/return`, {
    method: 'POST',
    headers,
    body: JSON.stringify(body)
  });
  if (res.status === 401) {
    const errorData = await res.json().catch(() => ({}));
    throw new UnauthorizedError(
      errorData.message || 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.'
    );
  }
  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.message || 'Không thể nhận trả xe trên máy chủ. Vui lòng thử lại.');
  }
  const data = await res.json();
  return mapBackendContract(data);
}

export async function settleContractApi(id: string, settlement: any): Promise<RentalContract> {
  const token = getAuthToken();
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const body = {
    deductFromDeposit:
      settlement.deductFromDeposit !== undefined
        ? Boolean(settlement.deductFromDeposit)
        : Number(settlement.depositDeducted || 0) > 0,
    paymentMethod: String(settlement.paymentMethod || 'Tiền mặt'),
    settledBy: String(settlement.settledBy || 'Nhân viên')
  };

  const res = await fetch(`${API_BASE_URL}/contracts/${encodeURIComponent(id)}/settle`, {
    method: 'POST',
    headers,
    body: JSON.stringify(body)
  });
  if (res.status === 401) {
    const errorData = await res.json().catch(() => ({}));
    throw new UnauthorizedError(
      errorData.message || 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.'
    );
  }
  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.message || 'Không thể quyết toán hợp đồng trên máy chủ. Vui lòng thử lại.');
  }
  const data = await res.json();
  return mapBackendContract(data);
}

export async function cancelContractApi(id: string, reason: string): Promise<RentalContract> {
  const token = getAuthToken();
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE_URL}/contracts/${encodeURIComponent(id)}/cancel`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ reason: reason || '' })
  });
  if (res.status === 401) {
    const errorData = await res.json().catch(() => ({}));
    throw new UnauthorizedError(
      errorData.message || 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.'
    );
  }
  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.message || 'Không thể hủy hợp đồng trên máy chủ. Vui lòng thử lại.');
  }
  const data = await res.json();
  return mapBackendContract(data);
}

// ---------------- ONLINE BOOKINGS ----------------
export function mapBackendBooking(bb: any): OnlineBooking {
  const statusMap: Record<string, BookingStatus> = {
    PendingPayment: 'pending_payment',
    VerifyingPayment: 'verifying_payment',
    Confirmed: 'confirmed',
    Expired: 'expired',
    Cancelled: 'cancelled',
    RefundPending: 'refund_pending',
    Refunded: 'refunded'
  };

  return {
    id: bb.id,
    vehicleId: bb.vehicleId,
    customerName: bb.customerName,
    customerPhone: bb.customerPhone,
    customerEmail: bb.customerEmail || undefined,
    pickupLocation: bb.pickupLocation,
    startDate: bb.startDate ? new Date(bb.startDate).toISOString() : '',
    endDate: bb.endDate ? new Date(bb.endDate).toISOString() : '',
    pricingType: mapBackendPricingType(bb.pricingType),
    units: Number(bb.units || 1),
    rate: Number(bb.rate || 0),
    rentalFee: Number(bb.rentalFee || 0),
    deliveryFee: Number(bb.deliveryFee || 0),
    totalEstimatedAmount: Number(bb.totalEstimatedAmount || 0),
    bookingDepositRequired: Number(bb.bookingDepositRequired || 0),
    bookingDepositPaid: Number(bb.bookingDepositPaid || 0),
    remainingAmountDue: Number(bb.remainingAmountDue || 0),
    securityDepositOnPickup: Number(bb.securityDepositOnPickup || 0),
    status: statusMap[bb.status] || 'pending_payment',
    paymentMethod: bb.paymentMethod || undefined,
    notes: bb.notes || undefined,
    createdAt: bb.createdAt ? new Date(bb.createdAt).toISOString() : new Date().toISOString(),
    expiresAt: bb.expiresAt ? new Date(bb.expiresAt).toISOString() : new Date().toISOString(),
    verifiedAt: bb.verifiedAt ? new Date(bb.verifiedAt).toISOString() : undefined,
    paymentNotifiedAt: bb.paymentNotifiedAt ? new Date(bb.paymentNotifiedAt).toISOString() : undefined,
    cancelledAt: bb.cancelledAt ? new Date(bb.cancelledAt).toISOString() : undefined,
    warningAt: bb.warningAt ? new Date(bb.warningAt).toISOString() : undefined,
    noShowAt: bb.noShowAt ? new Date(bb.noShowAt).toISOString() : undefined,
    contractId: bb.contractId || undefined,
    refundAmount:
      bb.refundAmount !== undefined && bb.refundAmount !== null
        ? Number(bb.refundAmount)
        : null,
    noShow: Boolean(bb.noShow),
    pickupPolicy: bb.pickupPolicy || null,
    extensionMinutes: Number(bb.extensionMinutes || 0)
  };
}

export async function fetchBookingsFromApi(): Promise<OnlineBooking[]> {
  const token = getAuthToken();
  const headers: Record<string, string> = { Accept: 'application/json' };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  const res = await fetch(`${API_BASE_URL}/bookings`, { headers });
  if (!res.ok) throw new Error('Failed to fetch bookings');
  const data = await res.json();
  return data.map(mapBackendBooking);
}

export async function fetchMyBookingsFromApi(signal?: AbortSignal): Promise<OnlineBooking[]> {
  const token = getAuthToken();
  if (!token) {
    throw new UnauthorizedError('Phiên đăng nhập đã hết hạn hoặc thiếu mã xác thực. Vui lòng đăng nhập lại.');
  }

  const res = await fetch(`${API_BASE_URL}/bookings/my`, {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'application/json'
    },
    signal
  });

  if (res.status === 401) {
    const errorData = await res.json().catch(() => ({}));
    throw new UnauthorizedError(
      errorData.message || 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại để xem đơn đặt xe.'
    );
  }

  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.message || 'Không thể tải danh sách đơn đặt xe của bạn. Vui lòng thử lại.');
  }

  const data = await res.json();
  if (!Array.isArray(data)) return [];
  return data.map(mapBackendBooking);
}

export interface CustomerContractHistoryItem {
  id: string;
  vehicleId: string;
  vehicleName: string;
  plateNumber: string;
  image: string;
  pricingType: PricingType;
  status: ContractStatus;
  startDate: string;
  endDate: string;
  rate: number;
  units: number;
  totalServiceFee: number;
  deposit: number;
  pickupLocation: string;
  returnLocation: string;
  createdAt: string;
  warningAt?: string;
  noShowAt?: string;
  extensionMinutes?: number;
  handedOverAt?: string;
  returnedAt?: string;
  settledAt?: string;
  cancelledAt?: string;
  noShow?: boolean;
}

function mapBackendContractHistoryItem(item: any): CustomerContractHistoryItem {
  const statusMap: Record<string, ContractStatus> = {
    Draft: 'draft',
    Confirmed: 'confirmed',
    Rented: 'rented',
    PendingSettlement: 'pending_settlement',
    Completed: 'completed',
    Cancelled: 'cancelled'
  };

  return {
    id: item.id || '',
    vehicleId: item.vehicleId || '',
    vehicleName: item.vehicleName || '',
    plateNumber: item.plateNumber || '',
    image: resolveVehicleImage(item.image),
    pricingType: mapBackendPricingType(item.pricingType),
    status: statusMap[item.status] || 'confirmed',
    startDate: item.startDate ? new Date(item.startDate).toISOString() : '',
    endDate: item.endDate ? new Date(item.endDate).toISOString() : '',
    rate: Number(item.rate || 0),
    units: Number(item.units || 1),
    totalServiceFee: Number(item.totalServiceFee || 0),
    deposit: Number(item.deposit || 0),
    pickupLocation: typeof item.pickupLocation === 'string' ? item.pickupLocation.trim() : '',
    returnLocation: typeof item.returnLocation === 'string' ? item.returnLocation.trim() : '',
    createdAt: item.createdAt ? new Date(item.createdAt).toISOString() : new Date().toISOString(),
    warningAt: item.warningAt ? new Date(item.warningAt).toISOString() : undefined,
    noShowAt: item.noShowAt ? new Date(item.noShowAt).toISOString() : undefined,
    extensionMinutes: Number(item.extensionMinutes || 0),
    handedOverAt: item.handedOverAt ? new Date(item.handedOverAt).toISOString() : undefined,
    returnedAt: item.returnedAt ? new Date(item.returnedAt).toISOString() : undefined,
    settledAt: item.settledAt ? new Date(item.settledAt).toISOString() : undefined,
    cancelledAt: item.cancelledAt ? new Date(item.cancelledAt).toISOString() : undefined,
    noShow: Boolean(item.noShow)
  };
}

export async function fetchMyContractHistoryFromApi(
  signal?: AbortSignal
): Promise<CustomerContractHistoryItem[]> {
  const token = getAuthToken();
  if (!token) {
    throw new UnauthorizedError(
      'Phiên đăng nhập đã hết hạn hoặc thiếu mã xác thực. Vui lòng đăng nhập lại.'
    );
  }

  const res = await fetch(`${API_BASE_URL}/contracts/my/history`, {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'application/json'
    },
    signal
  });

  if (res.status === 401) {
    const errorData = await res.json().catch(() => ({}));
    throw new UnauthorizedError(
      errorData.message || 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại để xem lịch sử thuê xe.'
    );
  }

  if (res.status === 403) {
    const errorData = await res.json().catch(() => ({}));
    throw new ForbiddenError(
      errorData.message || 'Tài khoản hiện tại không có quyền xem lịch sử hợp đồng khách hàng.'
    );
  }

  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(
      errorData.message || 'Không thể tải lịch sử hợp đồng của bạn. Vui lòng thử lại.'
    );
  }

  const data = await res.json();
  if (!Array.isArray(data)) return [];
  return data.map(mapBackendContractHistoryItem);
}

export class ApiHttpError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiHttpError';
    this.status = status;
  }
}

export async function createBookingApi(booking: any): Promise<OnlineBooking> {
  const body = {
    vehicleId: booking.vehicleId,
    customerName: booking.customerName,
    customerPhone: booking.customerPhone,
    customerEmail: booking.customerEmail,
    pickupLocation: booking.pickupLocation,
    startDate: new Date(booking.startDate).toISOString(),
    endDate: new Date(booking.endDate).toISOString(),
    pricingType: toBackendPricingType(booking.pricingType),
    deliveryFee: Math.max(0, Math.round(Number(booking.deliveryFee || 0))),
    notes: booking.notes,
    policyVersion: booking.policyVersion,
    policyAccepted: Boolean(booking.policyAccepted)
  };

  const token = getAuthToken();
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE_URL}/bookings`, {
    method: 'POST',
    headers,
    body: JSON.stringify(body)
  });
  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new ApiHttpError(
      errorData.message || 'Không thể tạo đơn đặt xe. Vui lòng thử lại.',
      res.status
    );
  }
  const data = await res.json();
  return mapBackendBooking(data);
}

export async function notifyBookingPaymentApi(
  id: string,
  customerPhone: string
): Promise<OnlineBooking> {
  const res = await fetch(`${API_BASE_URL}/bookings/${encodeURIComponent(id)}/notify-payment`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ customerPhone })
  });
  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new ApiHttpError(
      errorData.message || 'Không thể báo đã chuyển khoản. Vui lòng thử lại.',
      res.status
    );
  }
  const data = await res.json();
  return mapBackendBooking(data);
}

export async function confirmBookingPaymentApi(id: string): Promise<OnlineBooking> {
  const token = getAuthToken();
  if (!token) {
    throw new UnauthorizedError('Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.');
  }
  const res = await fetch(`${API_BASE_URL}/bookings/${encodeURIComponent(id)}/confirm-payment`, {
    method: 'PUT',
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'application/json'
    }
  });
  if (res.status === 401) {
    const errorData = await res.json().catch(() => ({}));
    throw new UnauthorizedError(
      errorData.message || 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.'
    );
  }
  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.message || 'Không thể xác nhận thanh toán cọc.');
  }
  const data = await res.json();
  return mapBackendBooking(data);
}

export async function cancelBookingApi(id: string, reason: string): Promise<OnlineBooking> {
  const token = getAuthToken();
  if (!token) {
    throw new UnauthorizedError('Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.');
  }
  const res = await fetch(`${API_BASE_URL}/bookings/${encodeURIComponent(id)}/cancel`, {
    method: 'PUT',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ reason: reason || '' })
  });
  if (res.status === 401) {
    const errorData = await res.json().catch(() => ({}));
    throw new UnauthorizedError(
      errorData.message || 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.'
    );
  }
  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.message || 'Không thể hủy đơn đặt xe. Vui lòng thử lại.');
  }
  const data = await res.json();
  return mapBackendBooking(data);
}

// ---------------- PICKUP POLICY & QUEUE ----------------
export async function fetchPickupPolicyApi(signal?: AbortSignal): Promise<PickupPolicy> {
  const res = await fetch(`${API_BASE_URL}/pickup-policy`, {
    method: 'GET',
    headers: { Accept: 'application/json' },
    signal
  });
  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.message || 'Không thể tải chính sách đặt và nhận xe.');
  }
  const d = await res.json();
  return {
    version: Number(d.version || 1),
    warningMinutes: Number(d.warningMinutes ?? 60),
    noShowMinutes: Number(d.noShowMinutes ?? 120),
    fullHours: Number(d.fullHours ?? 24),
    partialHours: Number(d.partialHours ?? 12),
    fullPercent: Number(d.fullPercent ?? 100),
    partialPercent: Number(d.partialPercent ?? 50),
    latePercent: Number(d.latePercent ?? 0)
  };
}

export async function updatePickupPolicyApi(policy: PickupPolicy): Promise<PickupPolicy> {
  const token = getAuthToken();
  if (!token) {
    throw new UnauthorizedError('Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.');
  }
  const res = await fetch(`${API_BASE_URL}/pickup-policy`, {
    method: 'PUT',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(policy)
  });
  if (res.status === 401) {
    const errorData = await res.json().catch(() => ({}));
    throw new UnauthorizedError(
      errorData.message || 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.'
    );
  }
  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new ApiHttpError(
      errorData.message || 'Không thể lưu chính sách đặt và nhận xe.',
      res.status
    );
  }
  return res.json();
}

export async function fetchPickupQueueApi(signal?: AbortSignal): Promise<PickupQueueItem[]> {
  const token = getAuthToken();
  if (!token) {
    throw new UnauthorizedError('Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.');
  }
  const res = await fetch(`${API_BASE_URL}/pickup-policy/queue`, {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'application/json'
    },
    signal
  });
  if (res.status === 401) {
    const errorData = await res.json().catch(() => ({}));
    throw new UnauthorizedError(
      errorData.message || 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.'
    );
  }
  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.message || 'Không thể tải danh sách chờ nhận xe.');
  }
  const data = await res.json();
  if (!Array.isArray(data)) return [];
  return data.map((item: any) => ({
    id: item.id || '',
    kind: item.kind === 'contract' ? 'contract' : 'booking',
    customerName: item.customerName || '',
    customerPhone: item.customerPhone || '',
    vehicleName: item.vehicleName || '',
    startDate: item.startDate ? new Date(item.startDate).toISOString() : '',
    warningAt: item.warningAt ? new Date(item.warningAt).toISOString() : '',
    noShowAt: item.noShowAt ? new Date(item.noShowAt).toISOString() : '',
    extensionMinutes: Number(item.extensionMinutes || 0),
    canMarkNoShow: Boolean(item.canMarkNoShow),
    bookingDepositPaid: Number(item.bookingDepositPaid || 0),
    refundIfNoShow: Number(item.refundIfNoShow || 0)
  }));
}

export async function extendPickupQueueItemApi(
  kind: 'booking' | 'contract',
  id: string,
  minutes: number
): Promise<void> {
  const token = getAuthToken();
  if (!token) {
    throw new UnauthorizedError('Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.');
  }
  const res = await fetch(
    `${API_BASE_URL}/pickup-policy/${encodeURIComponent(kind)}/${encodeURIComponent(id)}/extend`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ minutes })
    }
  );
  if (res.status === 401) {
    const errorData = await res.json().catch(() => ({}));
    throw new UnauthorizedError(
      errorData.message || 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.'
    );
  }
  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.message || 'Không thể gia hạn thời gian chờ nhận xe.');
  }
}

export async function markPickupQueueNoShowApi(
  kind: 'booking' | 'contract',
  id: string
): Promise<void> {
  const token = getAuthToken();
  if (!token) {
    throw new UnauthorizedError('Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.');
  }
  const res = await fetch(
    `${API_BASE_URL}/pickup-policy/${encodeURIComponent(kind)}/${encodeURIComponent(id)}/no-show`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ unreachable: true })
    }
  );
  if (res.status === 401) {
    const errorData = await res.json().catch(() => ({}));
    throw new UnauthorizedError(
      errorData.message || 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.'
    );
  }
  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.message || 'Không thể đánh dấu khách không đến nhận xe.');
  }
}

// ---------------- MAINTENANCE ----------------
export function mapBackendMaintenance(bm: any): MaintenanceTask {
  const statusMap: Record<string, MaintenanceStatus> = {
    Upcoming: 'upcoming',
    Overdue: 'overdue',
    InProgress: 'in_progress',
    Completed: 'completed'
  };

  return {
    id: bm.id,
    vehicleId: bm.vehicleId,
    title: bm.title,
    type: bm.type || 'Bảo dưỡng định kỳ',
    status: statusMap[bm.status] || 'upcoming',
    dueDate: bm.dueDate ? new Date(bm.dueDate).toISOString() : '',
    dueKm: Number(bm.dueKm || 0),
    cost: Number(bm.cost || 0),
    assignedTo: bm.assignedTo || '',
    notes: bm.notes || '',
    result: bm.result || undefined,
    completedAt: bm.completedAt ? new Date(bm.completedAt).toISOString() : undefined,
    nextTargetKm: bm.nextTargetKm ? Number(bm.nextTargetKm) : undefined,
    nextTargetDate: bm.nextTargetDate ? new Date(bm.nextTargetDate).toISOString() : undefined
  };
}

export async function fetchMaintenanceFromApi(): Promise<MaintenanceTask[]> {
  const res = await fetch(`${API_BASE_URL}/maintenance`);
  if (!res.ok) throw new Error('Failed to fetch maintenance tasks');
  const data = await res.json();
  return data.map(mapBackendMaintenance);
}

export async function startMaintenanceApi(id: string): Promise<MaintenanceTask> {
  const res = await fetch(`${API_BASE_URL}/maintenance/${id}/start`, {
    method: 'PUT'
  });
  if (!res.ok) throw new Error('Failed to start maintenance');
  const data = await res.json();
  return mapBackendMaintenance(data);
}

export async function completeMaintenanceApi(
  id: string,
  result: string,
  cost: number,
  nextKm: number,
  nextDate: string
): Promise<MaintenanceTask> {
  const res = await fetch(`${API_BASE_URL}/maintenance/${id}/complete`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ result, cost, nextTargetKm: nextKm, nextTargetDate: nextDate })
  });
  if (!res.ok) throw new Error('Failed to complete maintenance');
  const data = await res.json();
  return mapBackendMaintenance(data);
}


// ---------------- CUSTOMERS ----------------
export interface CustomerOption {
  id: string;
  fullName: string;
  phone: string;
}

function mapBackendCustomer(c: any): Customer {
  return {
    id: c.id,
    fullName: c.fullName || '',
    phone: c.phone || '',
    email: typeof c.email === 'string' && c.email.trim() ? c.email.trim() : undefined,
    identityNumber: c.identityNumber || '',
    driverLicense: c.driverLicense || '',
    address: c.address || '',
    city: c.city || 'Nha Trang',
    rentalCount: Number(c.rentalCount || 0),
    rating: Number(c.rating || 5),
    notes: c.notes || undefined,
    idCardFrontImage: c.idCardFrontImage || undefined,
    driverLicenseImage: c.driverLicenseImage || undefined
  };
}

export async function fetchCustomersFromApi(): Promise<Customer[]> {
  const token = getAuthToken();
  const headers: Record<string, string> = { Accept: 'application/json' };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  const res = await fetch(`${API_BASE_URL}/customers`, { headers });
  if (!res.ok) throw new Error('Failed to fetch customers');
  const data = await res.json();
  return data.map(mapBackendCustomer);
}

export async function fetchCustomerOptionsApi(signal?: AbortSignal): Promise<CustomerOption[]> {
  const token = getAuthToken();
  if (!token) {
    throw new UnauthorizedError('Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.');
  }

  const res = await fetch(`${API_BASE_URL}/customers/options`, {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'application/json'
    },
    signal
  });

  if (res.status === 401) {
    const errorData = await res.json().catch(() => ({}));
    throw new UnauthorizedError(
      errorData.message || 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.'
    );
  }

  if (res.status === 403) {
    const errorData = await res.json().catch(() => ({}));
    throw new ForbiddenError(
      errorData.message || 'Bạn không có quyền xem danh sách khách hàng.'
    );
  }

  if (res.status === 404) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.message || 'Không tìm thấy nguồn dữ liệu khách hàng.');
  }

  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.message || 'Không thể tải danh sách khách hàng. Vui lòng thử lại.');
  }

  const data = await res.json();
  if (!Array.isArray(data)) return [];
  return data.map((item: any) => ({
    id: String(item?.id || ''),
    fullName: String(item?.fullName || ''),
    phone: String(item?.phone || '')
  }));
}

export async function fetchCustomerByIdApi(id: string, signal?: AbortSignal): Promise<Customer> {
  const token = getAuthToken();
  if (!token) {
    throw new UnauthorizedError('Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.');
  }

  const res = await fetch(`${API_BASE_URL}/customers/${encodeURIComponent(id)}`, {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'application/json'
    },
    signal
  });

  if (res.status === 401) {
    const errorData = await res.json().catch(() => ({}));
    throw new UnauthorizedError(
      errorData.message || 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.'
    );
  }

  if (res.status === 403) {
    const errorData = await res.json().catch(() => ({}));
    throw new ForbiddenError(
      errorData.message || 'Bạn không có quyền xem chi tiết khách hàng này.'
    );
  }

  if (res.status === 404) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.message || 'Không tìm thấy hồ sơ khách hàng trong hệ thống.');
  }

  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.message || 'Không thể tải chi tiết khách hàng. Vui lòng thử lại.');
  }

  return mapBackendCustomer(await res.json());
}

export async function createCustomerApi(customer: Partial<Customer>): Promise<Customer> {
  const token = getAuthToken();
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  const res = await fetch(`${API_BASE_URL}/customers`, {
    method: 'POST',
    headers,
    body: JSON.stringify(customer)
  });
  if (res.status === 401) {
    const errorData = await res.json().catch(() => ({}));
    throw new UnauthorizedError(
      errorData.message || 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.'
    );
  }
  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.message || 'Không thể tạo hồ sơ khách hàng mới. Vui lòng thử lại.');
  }
  return mapBackendCustomer(await res.json());
}

// ---------------- USERS & AUTH ----------------
function mapUserRole(rawRole: any): UserRole {
  const r = (rawRole || '').toString().toLowerCase();
  if (r === 'admin') return 'admin';
  if (r === 'technician') return 'technician';
  if (r === 'customer') return 'customer';
  return 'staff';
}

function mapBackendUser(u: any): User {
  return {
    id: u.id,
    username: u.username || '',
    name: u.name || '',
    role: mapUserRole(u.role),
    roleTitle: u.roleTitle || 'Nhân viên',
    phone: u.phone || '',
    customerId: u.customerId || undefined
  };
}

export async function fetchUsersFromApi(): Promise<User[]> {
  const res = await fetch(`${API_BASE_URL}/users`);
  if (!res.ok) throw new Error('Failed to fetch users');
  const data = await res.json();
  return data.map(mapBackendUser);
}

export async function loginUserApi(username: string, pass: string): Promise<User> {
  const res = await fetch(`${API_BASE_URL}/users/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password: pass })
  });
  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.message || 'Tài khoản hoặc mật khẩu không chính xác');
  }
  const data = await res.json();
  setAuthToken(typeof data?.accessToken === 'string' ? data.accessToken : null, data?.expiresAt);
  return mapBackendUser(data);
}

export interface RegisterUserPayload {
  username: string;
  password: string;
  confirmPassword?: string;
  name: string;
  phone: string;
  address?: string;
  city?: string;
}

export async function registerUserApi(payload: RegisterUserPayload): Promise<User> {
  const res = await fetch(`${API_BASE_URL}/users/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.message || 'Đăng ký tài khoản thất bại, vui lòng thử lại');
  }
  const data = await res.json();
  setAuthToken(typeof data?.accessToken === 'string' ? data.accessToken : null, data?.expiresAt);
  return mapBackendUser(data);
}

export async function checkUsernameAvailableApi(username: string): Promise<boolean> {
  const res = await fetch(`${API_BASE_URL}/users/check-username?username=${encodeURIComponent(username)}`);
  if (!res.ok) return false;
  const data = await res.json();
  return Boolean(data.available);
}

export interface CustomerProfileData {
  id: string;
  username: string;
  name: string;
  phone: string;
  role: UserRole;
  roleTitle: string;
  customerId?: string;
  address: string;
  city: string;
}

export interface UpdateCustomerProfilePayload {
  name: string;
  address: string;
  city: string;
}

function mapBackendCustomerProfile(data: any): CustomerProfileData {
  return {
    id: data?.id || '',
    username: data?.username || '',
    name: data?.name || '',
    phone: data?.phone || '',
    role: mapUserRole(data?.role),
    roleTitle: data?.roleTitle || 'Khách hàng',
    customerId: data?.customerId || undefined,
    address: typeof data?.address === 'string' ? data.address : '',
    city: typeof data?.city === 'string' ? data.city : ''
  };
}

export async function fetchMyProfileFromApi(signal?: AbortSignal): Promise<CustomerProfileData> {
  const token = getAuthToken();
  if (!token) {
    throw new UnauthorizedError('Phiên đăng nhập đã hết hạn hoặc thiếu mã xác thực. Vui lòng đăng nhập lại.');
  }

  const res = await fetch(`${API_BASE_URL}/users/me`, {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'application/json'
    },
    signal
  });

  if (res.status === 401) {
    const errorData = await res.json().catch(() => ({}));
    throw new UnauthorizedError(
      errorData.message || 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.'
    );
  }

  if (res.status === 403) {
    const errorData = await res.json().catch(() => ({}));
    throw new ForbiddenError(
      errorData.message || 'Tài khoản hiện tại không có quyền xem thông tin cá nhân khách hàng.'
    );
  }

  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.message || 'Không thể tải thông tin cá nhân. Vui lòng thử lại.');
  }

  return mapBackendCustomerProfile(await res.json());
}

export async function updateMyProfileApi(
  payload: UpdateCustomerProfilePayload,
  signal?: AbortSignal
): Promise<CustomerProfileData> {
  const token = getAuthToken();
  if (!token) {
    throw new UnauthorizedError('Phiên đăng nhập đã hết hạn hoặc thiếu mã xác thực. Vui lòng đăng nhập lại.');
  }

  const res = await fetch(`${API_BASE_URL}/users/me`, {
    method: 'PUT',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      Accept: 'application/json'
    },
    body: JSON.stringify({
      name: payload.name,
      address: payload.address,
      city: payload.city
    }),
    signal
  });

  if (res.status === 401) {
    const errorData = await res.json().catch(() => ({}));
    throw new UnauthorizedError(
      errorData.message || 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.'
    );
  }

  if (res.status === 403) {
    const errorData = await res.json().catch(() => ({}));
    throw new ForbiddenError(
      errorData.message || 'Tài khoản hiện tại không có quyền chỉnh sửa thông tin cá nhân.'
    );
  }

  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.message || 'Không thể cập nhật thông tin cá nhân. Vui lòng thử lại.');
  }

  return mapBackendCustomerProfile(await res.json());
}

export async function confirmUserActivityApi(
  token: string,
  signal?: AbortSignal
): Promise<void> {
  if (!token) {
    throw new UnauthorizedError('Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.');
  }

  const res = await fetch(`${API_BASE_URL}/users/me/activity`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`
    },
    signal
  });

  if (res.status === 401) {
    const errorData = await res.json().catch(() => ({}));
    throw new UnauthorizedError(
      errorData.message || 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.'
    );
  }

  if (res.status === 204 || res.ok) {
    return;
  }

  throw new Error(`Activity heartbeat failed with status ${res.status}`);
}
