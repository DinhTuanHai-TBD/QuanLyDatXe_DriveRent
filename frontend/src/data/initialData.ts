import {
  Vehicle,
  Customer,
  RentalContract,
  MaintenanceTask,
  StoreSettings,
  User,
  ActivityLog,
  OnlineBooking
} from '../types';

export const initialUsers: User[] = [];

export const initialStoreSettings: StoreSettings = {
  storeName: 'Nha Trang Car - Thuê Xe Online',
  brandTitle: 'Nha Trang Car',
  address: 'Số 25 Đường Lê Lợi, Phường Xương Huân, TP. Nha Trang, Tỉnh Khánh Hòa',
  hotline: '0905 888 999',
  email: 'hotro@nhatrangcar.vn',
  city: 'Nha Trang',
  bankName: 'Ngân hàng TMCP Quân Đội (MB Bank)',
  bankAccount: '0905888999888',
  bankAccountName: 'NGUYEN VAN MINH - NHA TRANG CAR',
  bufferHours: 2,
  hourlyOverdueRateCar: 100000,
  hourlyOverdueRateBike: 30000,
  maintenanceKmThreshold: 3000,
  maintenanceDaysThreshold: 90
};

// ============================================================================
// DỮ LIỆU THỰC: 100% dữ liệu được nạp và đồng bộ trực tiếp từ .NET Backend & Supabase DB
// Các mảng dưới đây được khởi tạo rỗng để loại bỏ hoàn toàn dữ liệu mẫu/ảo
// ============================================================================
export const initialVehicles: Vehicle[] = [];
export const initialCustomers: Customer[] = [];
export const initialContracts: RentalContract[] = [];
export const initialMaintenanceTasks: MaintenanceTask[] = [];
export const initialActivityLogs: ActivityLog[] = [];
export const initialOnlineBookings: OnlineBooking[] = [];
