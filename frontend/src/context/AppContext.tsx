import React, { createContext, useContext, useState, useEffect } from 'react';
import {
  Vehicle,
  Customer,
  RentalContract,
  MaintenanceTask,
  StoreSettings,
  User,
  ActivityLog,
  ActiveTab,
  HandoverRecord,
  ReturnRecord,
  FinalSettlement,
  OnlineBooking,
  CustomerTab,
  AppMode,
  AppLanguage
} from '../types';
import { translations, TranslatedVehicleInfo } from '../i18n/translations';
import {
  checkBackendHealth,
  fetchVehiclesFromApi,
  fetchCustomersFromApi,
  createCustomerApi,
  fetchContractsFromApi,
  fetchMaintenanceFromApi,
  fetchBookingsFromApi,
  fetchUsersFromApi,
  loginUserApi,
  registerUserApi,
  clearAuthToken,
  RegisterUserPayload,
  createVehicleApi,
  updateVehicleStatusApi,
  createContractApi,
  handoverContractApi,
  returnContractApi,
  settleContractApi,
  createBookingApi,
  confirmBookingPaymentApi,
  startMaintenanceApi,
  completeMaintenanceApi
} from '../services/api';
import {
  initialStoreSettings,
  initialActivityLogs
} from '../data/initialData';

interface ToastNotification {
  id: string;
  type: 'success' | 'error' | 'info' | 'warning';
  message: string;
}

export interface CustomerSearchCriteria {
  startDate: string;
  endDate: string;
  pickupLocation: string;
  vehicleType: string;
}

interface AppContextType {
  currentUser: User;
  isLoggedIn: boolean;
  authSessionVersion: number;
  isBackendConnected: boolean;
  isSyncing: boolean;
  refreshData: () => Promise<void>;
  appMode: AppMode;
  setAppMode: (mode: AppMode) => void;
  customerTab: CustomerTab;
  setCustomerTab: (tab: CustomerTab) => void;
  activeTab: ActiveTab;
  setActiveTab: (tab: ActiveTab) => void;
  vehicles: Vehicle[];
  customers: Customer[];
  contracts: RentalContract[];
  maintenanceTasks: MaintenanceTask[];
  onlineBookings: OnlineBooking[];
  settings: StoreSettings;
  activityLogs: ActivityLog[];
  toasts: ToastNotification[];
  users: User[];

  currentLanguage: AppLanguage;
  setLanguage: (lang: AppLanguage) => void;
  t: (key: string, fallback?: string) => string;
  translateVehicle: (vehicle: Vehicle, lang?: AppLanguage) => TranslatedVehicleInfo;
  customerSearchCriteria: CustomerSearchCriteria;
  setCustomerSearchCriteria: (criteria: CustomerSearchCriteria) => void;
  selectedCustomerVehicleId: string | null;
  setSelectedCustomerVehicleId: (id: string | null) => void;
  activeDetailVehicle: Vehicle | null;
  activeDetailDurationTab: 'day' | 'month';
  openVehicleDetailModal: (vehicle: Vehicle, durationTab?: 'day' | 'month') => void;
  closeVehicleDetailModal: () => void;
  activeCheckoutBooking: OnlineBooking | null;
  setActiveCheckoutBooking: (booking: OnlineBooking | null) => void;
  isAdminLoginModalOpen: boolean;
  setIsAdminLoginModalOpen: (open: boolean) => void;
  isCustomerAuthModalOpen: boolean;
  setIsCustomerAuthModalOpen: (open: boolean) => void;
  customerAuthTab: 'login' | 'register';
  setCustomerAuthTab: (tab: 'login' | 'register') => void;
  openCustomerAuthModal: (tab?: 'login' | 'register') => void;

  // Modal & Selection States (Admin)
  selectedVehicleId: string | null;
  setSelectedVehicleId: (id: string | null) => void;
  selectedContractId: string | null;
  setSelectedContractId: (id: string | null) => void;
  isCreateContractOpen: boolean;
  setIsCreateContractOpen: (open: boolean) => void;
  isHandoverModalOpen: boolean;
  setIsHandoverModalOpen: (open: boolean) => void;
  isReturnModalOpen: boolean;
  setIsReturnModalOpen: (open: boolean) => void;
  isSettlementModalOpen: boolean;
  setIsSettlementModalOpen: (open: boolean) => void;
  isPrintContractOpen: boolean;
  setIsPrintContractOpen: (open: boolean) => void;
  isAddVehicleOpen: boolean;
  setIsAddVehicleOpen: (open: boolean) => void;
  isMaintenanceModalOpen: boolean;
  setIsMaintenanceModalOpen: (open: boolean) => void;
  activeContractForAction: RentalContract | null;
  setActiveContractForAction: (contract: RentalContract | null) => void;

  // Actions
  login: (username: string, pass: string) => Promise<User | null>;
  registerCustomer: (payload: RegisterUserPayload) => Promise<User>;
  updateCurrentUserProfile: (
    profile: Pick<User, 'id' | 'username' | 'name' | 'role' | 'roleTitle' | 'phone' | 'customerId'>
  ) => void;
  logout: () => void;
  switchUser: (userId: string) => void;
  showToast: (message: string, type?: 'success' | 'error' | 'info' | 'warning') => void;
  removeToast: (id: string) => void;
  resetToSampleData: () => void;

  // Online Booking Operations
  createOnlineBooking: (bookingData: Omit<OnlineBooking, 'id' | 'status' | 'createdAt' | 'expiresAt'>) => OnlineBooking | null;
  verifyOnlineBookingPayment: (bookingId: string, paymentMethod: string) => boolean;
  cancelOnlineBooking: (bookingId: string, reason: string) => boolean;
  changeOnlineBookingDates: (bookingId: string, newStart: string, newEnd: string) => boolean;
  lookupBooking: (bookingId: string, phone: string) => OnlineBooking | null;

  // Vehicle operations
  addVehicle: (vehicle: Omit<Vehicle, 'id'>) => Vehicle;
  updateVehicle: (id: string, updates: Partial<Vehicle>) => void;

  // Customer operations
  addCustomer: (customer: Omit<Customer, 'id' | 'rentalCount' | 'rating'>) => Customer;

  // Contract operations
  createContract: (contract: Omit<RentalContract, 'id' | 'createdAt' | 'createdBy'>) => RentalContract | null;
  handoverVehicle: (contractId: string, record: HandoverRecord) => boolean;
  returnVehicle: (contractId: string, record: ReturnRecord) => boolean;
  settleContract: (contractId: string, settlement: FinalSettlement) => boolean;
  cancelContract: (contractId: string, reason: string) => boolean;
  extendContract: (contractId: string, newEndDate: string, extraUnits: number, extraFee: number) => boolean;

  // Maintenance operations
  addMaintenanceTask: (task: Omit<MaintenanceTask, 'id'>) => MaintenanceTask;
  startMaintenance: (taskId: string) => boolean;
  completeMaintenance: (
    taskId: string,
    result: string,
    cost: number,
    nextKm: number,
    nextDate: string
  ) => boolean;

  // Settings
  updateSettings: (newSettings: Partial<StoreSettings>) => void;

  // Helpers
  checkVehicleAvailability: (
    vehicleId: string,
    startDate: string,
    endDate: string,
    excludeContractId?: string
  ) => { available: boolean; conflictReason?: string };
}

const AppContext = createContext<AppContextType | undefined>(undefined);

const STORAGE_KEY_PREFIX = 'driverent_live_';

// Tự động dọn dẹp các cache dữ liệu mẫu cũ trong LocalStorage của trình duyệt
try {
  const staleKeys = Object.keys(localStorage).filter(
    (k) => k.startsWith('driverent_v4_') || k.startsWith('driverent_sample_')
  );
  staleKeys.forEach((k) => localStorage.removeItem(k));
} catch (e) {
  // ignore
}

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // Initialize state from LocalStorage or defaults
  const [currentUser, setCurrentUser] = useState<User>(() => {
    const saved = localStorage.getItem(`${STORAGE_KEY_PREFIX}user`);
    return saved ? JSON.parse(saved) : { id: '', username: '', name: 'Chưa đăng nhập', role: 'staff', roleTitle: 'Nhân viên', phone: '' };
  });

  const [isLoggedIn, setIsLoggedIn] = useState<boolean>(() => {
    const saved = localStorage.getItem(`${STORAGE_KEY_PREFIX}auth`);
    return saved !== null ? JSON.parse(saved) : false;
  });

  const [authSessionVersion, setAuthSessionVersion] = useState<number>(0);

  const [activeTab, setActiveTab] = useState<ActiveTab>('dashboard');
  const [appMode, setAppModeState] = useState<AppMode>('customer');

  // Ánh xạ đường dẫn dạng postname (slug thân thiện chuẩn WordPress)
  const TAB_TO_SLUG: Record<CustomerTab, string> = {
    home: '',
    vehicles: 'xe-cho-thue',
    vehicle_detail: 'xe-cho-thue',
    regulations: 'quy-dinh-thue-xe',
    guide: 'huong-dan-thue-xe',
    lookup: 'tra-cuu-dat-xe',
    my_bookings: 'don-dat-xe-cua-toi',
    contact: 'lien-he',
    about: 'gioi-thieu'
  };

  const SLUG_TO_TAB: Record<string, CustomerTab> = {
    '': 'home',
    'trang-chu': 'home',
    home: 'home',
    'xe-cho-thue': 'vehicles',
    vehicles: 'vehicles',
    'quy-dinh-thue-xe': 'regulations',
    regulations: 'regulations',
    'huong-dan-thue-xe': 'guide',
    guide: 'guide',
    'tra-cuu-dat-xe': 'lookup',
    lookup: 'lookup',
    'don-dat-xe-cua-toi': 'my_bookings',
    'my-bookings': 'my_bookings',
    my_bookings: 'my_bookings',
    'lien-he': 'contact',
    contact: 'contact',
    'gioi-thieu': 'about',
    about: 'about'
  };

  const getBasePath = (): string => {
    try {
      const injected = (window as unknown as { __DRIVERENT_BASE_PATH__?: string }).__DRIVERENT_BASE_PATH__;
      if (injected && typeof injected === 'string') {
        return injected.endsWith('/') ? injected : `${injected}/`;
      }
      const pathname = window.location.pathname || '/';
      const segments = pathname.split('/').filter(Boolean);
      if (segments.length > 0 && SLUG_TO_TAB[segments[segments.length - 1].toLowerCase()]) {
        const prefix = segments.slice(0, -1).join('/');
        return prefix ? `/${prefix}/` : '/';
      }
      if (pathname.endsWith('.html')) {
        return pathname.slice(0, pathname.lastIndexOf('/') + 1) || '/';
      }
      return pathname.endsWith('/') ? pathname : `${pathname}/`;
    } catch {
      return '/';
    }
  };

  const resolveTabFromLocation = (): CustomerTab => {
    try {
      const basePath = getBasePath();
      const pathname = window.location.pathname || '/';
      if (window.location.protocol !== 'file:') {
        const normalizedPath = pathname.endsWith('/') ? pathname : `${pathname}/`;
        const relative = normalizedPath.startsWith(basePath)
          ? normalizedPath.slice(basePath.length)
          : pathname.replace(/^\/+/, '');
        const firstSeg = relative.split('/').filter(Boolean)[0]?.toLowerCase() || '';
        if (firstSeg && SLUG_TO_TAB[firstSeg]) {
          return SLUG_TO_TAB[firstSeg];
        }
      }

      // Tương thích ngược với đường dẫn #hash hoặc ?tab= cũ
      const hash = window.location.hash.replace(/^#\/?/, '').toLowerCase();
      if (hash && SLUG_TO_TAB[hash]) {
        return SLUG_TO_TAB[hash];
      }
      const params = new URLSearchParams(window.location.search);
      const tabParam = (params.get('tab') || '').toLowerCase();
      if (tabParam && SLUG_TO_TAB[tabParam]) {
        return SLUG_TO_TAB[tabParam];
      }
    } catch {
      // ignore
    }
    return 'home';
  };

  const [customerTab, setCustomerTabState] = useState<CustomerTab>(() => resolveTabFromLocation());

  const setCustomerTab = (tab: CustomerTab) => {
    setCustomerTabState(tab);
    try {
      const slug = TAB_TO_SLUG[tab] ?? '';
      if (window.location.protocol === 'file:') {
        const nextHash = slug ? `#${slug}` : '';
        if (window.location.hash !== nextHash) {
          window.history.pushState(null, '', nextHash || '#');
        }
        return;
      }
      const basePath = getBasePath();
      const targetUrl = slug ? `${basePath}${slug}/` : basePath;
      if (window.location.pathname !== targetUrl || window.location.hash) {
        window.history.pushState({ tab }, '', targetUrl);
      }
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    const syncFromUrl = () => {
      setCustomerTabState(resolveTabFromLocation());
    };
    window.addEventListener('popstate', syncFromUrl);
    window.addEventListener('hashchange', syncFromUrl);
    return () => {
      window.removeEventListener('popstate', syncFromUrl);
      window.removeEventListener('hashchange', syncFromUrl);
    };
  }, []);

  const getDynamicDate = (daysAhead: number, hour: number) => {
    const d = new Date();
    d.setDate(d.getDate() + daysAhead);
    d.setHours(hour, 0, 0, 0);
    const pad = (n: number) => n.toString().padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:00`;
  };

  const [customerSearchCriteria, setCustomerSearchCriteria] = useState<CustomerSearchCriteria>({
    startDate: getDynamicDate(1, 9),
    endDate: getDynamicDate(3, 18),
    pickupLocation: 'Văn phòng DriveRent (25 Lê Lợi, TP. Nha Trang)',
    vehicleType: 'all'
  });
  const [selectedCustomerVehicleId, setSelectedCustomerVehicleId] = useState<string | null>(null);
  const [activeDetailVehicle, setActiveDetailVehicle] = useState<Vehicle | null>(null);
  const [activeDetailDurationTab, setActiveDetailDurationTab] = useState<'day' | 'month'>('day');
  const [activeCheckoutBooking, setActiveCheckoutBooking] = useState<OnlineBooking | null>(null);
  const [isAdminLoginModalOpen, setIsAdminLoginModalOpen] = useState(false);
  const [isCustomerAuthModalOpen, setIsCustomerAuthModalOpen] = useState(false);
  const [customerAuthTab, setCustomerAuthTab] = useState<'login' | 'register'>('login');

  const openVehicleDetailModal = (vehicle: Vehicle, durationTab: 'day' | 'month' = 'day') => {
    setActiveDetailDurationTab(durationTab);
    setActiveDetailVehicle(vehicle);
  };

  const closeVehicleDetailModal = () => {
    setActiveDetailVehicle(null);
  };

  const openCustomerAuthModal = (tab: 'login' | 'register' = 'login') => {
    setCustomerAuthTab(tab);
    setIsCustomerAuthModalOpen(true);
  };

  const setAppMode = (mode: AppMode) => {
    if (mode === 'admin' && isLoggedIn && currentUser.role === 'customer') {
      showToast('Tài khoản khách hàng không có quyền truy cập trang Quản trị.', 'error');
      setAppModeState('customer');
      return;
    }
    setAppModeState(mode);
  };

  // i18n Multilingual State (persisted to LocalStorage)
  const [currentLanguage, setCurrentLanguage] = useState<AppLanguage>(() => {
    try {
      const saved = localStorage.getItem(`${STORAGE_KEY_PREFIX}language`);
      if (saved && (saved === 'vi' || saved === 'en' || saved === 'ru' || saved === 'ko')) {
        return saved as AppLanguage;
      }
    } catch (e) {
      console.error(e);
    }
    return 'vi';
  });

  const setLanguage = (lang: AppLanguage) => {
    setCurrentLanguage(lang);
    try {
      localStorage.setItem(`${STORAGE_KEY_PREFIX}language`, lang);
    } catch (e) {
      console.error(e);
    }
  };

  const t = (key: string, fallback?: string): string => {
    const langDict = translations[currentLanguage];
    if (langDict && langDict[key] !== undefined) {
      return langDict[key];
    }
    const viDict = translations['vi'];
    if (viDict && viDict[key] !== undefined) {
      return viDict[key];
    }
    return fallback || key;
  };

  const translateVehicle = (vehicle: Vehicle, lang?: AppLanguage): TranslatedVehicleInfo => {
    const l = lang || currentLanguage;
    const isElectric =
      vehicle.fuelType === 'electric' ||
      vehicle.name.toLowerCase().includes('vf') ||
      vehicle.name.toLowerCase().includes('vinfast') ||
      vehicle.category.toLowerCase().includes('điện');

    // 1. Category
    let category = '';
    if (vehicle.type === 'motorbike') {
      category = translations[l]['vehicle.type.motorbike'] || 'Xe máy';
    } else if (isElectric) {
      category = translations[l]['vehicle.type.electric'] || 'Xe điện';
    } else {
      category = translations[l]['vehicle.type.gasoline'] || 'Ô tô xăng';
    }

    // 2. Transmission
    let transmission = '';
    const transLower = (vehicle.transmission || '').toLowerCase();
    if (transLower.includes('sàn') || transLower.includes('manual')) {
      transmission = translations[l]['vehicle.transmission.manual'] || 'Số sàn';
    } else if (transLower.includes('cơ') || transLower.includes('4 số') || transLower.includes('semi')) {
      transmission = translations[l]['vehicle.transmission.gear'] || 'Số cơ';
    } else {
      transmission = translations[l]['vehicle.transmission.auto'] || 'Tự động';
    }

    // 3. BodyType
    let bodyType = vehicle.bodyType || vehicle.category;
    const btLower = bodyType.toLowerCase();
    if (btLower.includes('minicar')) {
      bodyType = translations[l]['vehicle.body.minicar'] || 'Minicar 4 chỗ';
    } else if (btLower.includes('suv')) {
      bodyType = translations[l]['vehicle.body.suv'] || 'SUV';
    } else if (btLower.includes('sedan')) {
      bodyType = translations[l]['vehicle.body.sedan'] || 'Sedan 5 chỗ';
    } else if (btLower.includes('mpv')) {
      bodyType = translations[l]['vehicle.body.mpv'] || 'MPV 7 chỗ';
    } else if (btLower.includes('tay ga') || btLower.includes('ga cao cấp') || btLower.includes('scooter')) {
      bodyType = translations[l]['vehicle.body.scooter'] || 'Xe tay ga';
    } else if (btLower.includes('xe số')) {
      bodyType = translations[l]['vehicle.body.semi_auto'] || 'Xe số';
    }

    // 4. FuelType
    const fuelType = isElectric
      ? translations[l]['vehicle.fuel.electric'] || 'Điện'
      : translations[l]['vehicle.fuel.gasoline'] || 'Xăng';

    // 5. Range
    let range = vehicle.range || (isElectric ? '300 km/lần sạc' : '5.8L/100km');
    if (range.includes('lần sạc') || range.includes('charge') || range.includes('зарядка') || range.includes('1회 충전')) {
      if (l === 'en') range = range.replace(/lần sạc|зарядка|1회 충전/, 'charge');
      else if (l === 'ru') range = range.replace(/lần sạc|charge|1회 충전/, 'зарядка');
      else if (l === 'ko') range = range.replace(/lần sạc|charge|зарядка/, '1회 충전');
      else range = range.replace(/charge|зарядка|1회 충전/, 'lần sạc');
    }

    // 6. Luggage
    let luggage = vehicle.luggage || (vehicle.type === 'motorbike' ? 'Cốp 1 nón bảo hiểm' : 'Dung tích cốp 285L');
    if (luggage.includes('285L')) {
      if (l === 'en') luggage = 'Trunk capacity 285L';
      else if (l === 'ru') luggage = 'Багажник 285л';
      else if (l === 'ko') luggage = '트렁크 용량 285L';
      else luggage = 'Dung tích cốp 285L';
    } else if (luggage.includes('500L')) {
      if (l === 'en') luggage = 'Spacious trunk 500L';
      else if (l === 'ru') luggage = 'Просторный багажник 500л';
      else if (l === 'ko') luggage = '대형 트렁크 500L';
      else luggage = 'Cốp rộng 500L';
    } else if (luggage.includes('1 nón') || luggage.includes('1 helmet') || luggage.includes('1 шлем') || luggage.includes('헬멧 1개')) {
      if (l === 'en') luggage = 'Fits 1 helmet';
      else if (l === 'ru') luggage = 'Вмещает 1 шлем';
      else if (l === 'ko') luggage = '헬멧 1개 수납';
      else luggage = 'Cốp 1 nón bảo hiểm';
    } else if (luggage.includes('2 nón') || luggage.includes('2 helmets') || luggage.includes('2 шлема') || luggage.includes('헬멧 2개')) {
      if (l === 'en') luggage = 'Fits 2 helmets';
      else if (l === 'ru') luggage = 'Вмещает 2 шлема';
      else if (l === 'ko') luggage = '헬멧 2개 수납';
      else luggage = 'Cốp 2 nón bảo hiểm';
    }

    // 7. Status
    let status = translations[l]['vehicle.status.available'] || 'Còn xe';
    if (vehicle.status === 'rented') {
      status = translations[l]['vehicle.status.rented'] || 'Đang thuê';
    } else if (vehicle.status === 'maintenance') {
      status = translations[l]['vehicle.status.maintenance'] || 'Bảo trì';
    }

    return {
      category,
      transmission,
      bodyType,
      fuelType,
      range,
      luggage,
      status
    };
  };

  // Real Database Entities (Strict mode: 100% live from .NET Backend & Supabase Database, no localStorage cache)
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [contracts, setContracts] = useState<RentalContract[]>([]);
  const [maintenanceTasks, setMaintenanceTasks] = useState<MaintenanceTask[]>([]);
  const [onlineBookings, setOnlineBookings] = useState<OnlineBooking[]>([]);
  const [users, setUsers] = useState<User[]>([]);

  const [settings, setSettings] = useState<StoreSettings>(() => {
    const saved = localStorage.getItem(`${STORAGE_KEY_PREFIX}settings`);
    return saved ? JSON.parse(saved) : initialStoreSettings;
  });

  const [activityLogs, setActivityLogs] = useState<ActivityLog[]>(() => {
    const saved = localStorage.getItem(`${STORAGE_KEY_PREFIX}logs`);
    return saved ? JSON.parse(saved) : initialActivityLogs;
  });

  const [toasts, setToasts] = useState<ToastNotification[]>([]);

  // Modal states
  const [selectedVehicleId, setSelectedVehicleId] = useState<string | null>(null);
  const [selectedContractId, setSelectedContractId] = useState<string | null>(null);
  const [isCreateContractOpen, setIsCreateContractOpen] = useState(false);
  const [isHandoverModalOpen, setIsHandoverModalOpen] = useState(false);
  const [isReturnModalOpen, setIsReturnModalOpen] = useState(false);
  const [isSettlementModalOpen, setIsSettlementModalOpen] = useState(false);
  const [isPrintContractOpen, setIsPrintContractOpen] = useState(false);
  const [isAddVehicleOpen, setIsAddVehicleOpen] = useState(false);
  const [isMaintenanceModalOpen, setIsMaintenanceModalOpen] = useState(false);
  const [activeContractForAction, setActiveContractForAction] = useState<RentalContract | null>(null);

  // Purge legacy cache for database entities to enforce 100% strict live DB data
  useEffect(() => {
    try {
      localStorage.removeItem(`${STORAGE_KEY_PREFIX}vehicles`);
      localStorage.removeItem(`${STORAGE_KEY_PREFIX}customers`);
      localStorage.removeItem(`${STORAGE_KEY_PREFIX}contracts`);
      localStorage.removeItem(`${STORAGE_KEY_PREFIX}maintenance`);
      localStorage.removeItem(`${STORAGE_KEY_PREFIX}online_bookings`);
      localStorage.removeItem(`${STORAGE_KEY_PREFIX}users`);
    } catch {}
  }, []);

  // Sync session and UI state changes with localStorage
  useEffect(() => {
    localStorage.setItem(`${STORAGE_KEY_PREFIX}user`, JSON.stringify(currentUser));
  }, [currentUser]);

  useEffect(() => {
    localStorage.setItem(`${STORAGE_KEY_PREFIX}auth`, JSON.stringify(isLoggedIn));
  }, [isLoggedIn]);

  useEffect(() => {
    localStorage.setItem(`${STORAGE_KEY_PREFIX}settings`, JSON.stringify(settings));
  }, [settings]);

  useEffect(() => {
    localStorage.setItem(`${STORAGE_KEY_PREFIX}logs`, JSON.stringify(activityLogs));
  }, [activityLogs]);

  // Backend API Sync State
  const [isBackendConnected, setIsBackendConnected] = useState<boolean>(false);
  const [isSyncing, setIsSyncing] = useState<boolean>(false);

  const refreshData = async () => {
    try {
      setIsSyncing(true);
      const isOnline = await checkBackendHealth();
      setIsBackendConnected(isOnline);
      if (isOnline) {
        console.log('[DriveRent] Connected to .NET Backend & Supabase DB!');
        const [apiVehicles, apiCustomers, apiContracts, apiTasks, apiBookings, apiUsers] = await Promise.all([
          fetchVehiclesFromApi().catch(() => []),
          fetchCustomersFromApi().catch(() => []),
          fetchContractsFromApi().catch(() => []),
          fetchMaintenanceFromApi().catch(() => []),
          fetchBookingsFromApi().catch(() => []),
          fetchUsersFromApi().catch(() => [])
        ]);
        setVehicles(apiVehicles);
        setCustomers(apiCustomers);
        setContracts(apiContracts);
        setMaintenanceTasks(apiTasks);
        setOnlineBookings(apiBookings);
        if (apiUsers.length > 0) {
          setUsers(apiUsers);
        }
      } else {
        console.warn('[DriveRent] Backend .NET (http://localhost:5075) is currently offline.');
        setVehicles([]);
        setCustomers([]);
        setContracts([]);
        setMaintenanceTasks([]);
        setOnlineBookings([]);
      }
    } catch (e) {
      console.warn('[DriveRent] Sync error:', e);
    } finally {
      setIsSyncing(false);
    }
  };

  useEffect(() => {
    refreshData();
  }, []);

  // Toast helper
  const showToast = (message: string, type: 'success' | 'error' | 'info' | 'warning' = 'info') => {
    const id = Date.now().toString() + Math.random().toString(36).substring(2, 5);
    setToasts((prev) => [...prev, { id, type, message }]);
    setTimeout(() => {
      removeToast(id);
    }, 4500);
  };

  const removeToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  const addLog = (action: string, details: string, type: ActivityLog['type']) => {
    const newLog: ActivityLog = {
      id: `log-${Date.now()}`,
      timestamp: new Date().toISOString(),
      action,
      actor: currentUser.name,
      details,
      type
    };
    setActivityLogs((prev) => [newLog, ...prev]);
  };

  // Auth
  const login = async (username: string, pass: string): Promise<User | null> => {
    let connected = isBackendConnected;
    if (!connected) {
      connected = await checkBackendHealth();
      setIsBackendConnected(connected);
    }

    if (!connected) {
      throw new Error('Không thể kết nối với máy chủ, vui lòng thử lại sau');
    }

    try {
      const user = await loginUserApi(username, pass);
      setCurrentUser(user);
      setIsLoggedIn(true);
      setAuthSessionVersion((v) => v + 1);
      showToast(`Đăng nhập thành công! Chào mừng ${user.name}`, 'success');
      addLog('Đăng nhập', `Tài khoản ${user.name} (${user.roleTitle}) đã đăng nhập hệ thống`, 'system');
      return user;
    } catch (err: any) {
      const msg = err.message || 'Tên đăng nhập hoặc mật khẩu không chính xác.';
      showToast(msg, 'error');
      throw new Error(msg);
    }
  };

  const registerCustomer = async (payload: RegisterUserPayload): Promise<User> => {
    let connected = isBackendConnected;
    if (!connected) {
      connected = await checkBackendHealth();
      setIsBackendConnected(connected);
    }

    if (!connected) {
      throw new Error('Không thể kết nối với máy chủ, vui lòng thử lại sau');
    }

    try {
      const user = await registerUserApi(payload);
      setCurrentUser(user);
      setIsLoggedIn(true);
      setAuthSessionVersion((v) => v + 1);
      setAppModeState('customer');
      showToast(`Đăng ký thành công! Chào mừng ${user.name} đến với Nha Trang Car`, 'success');
      addLog('Đăng ký khách hàng', `Khách hàng ${user.name} (${user.phone}) đã tạo tài khoản mới`, 'system');
      fetchCustomersFromApi().then(setCustomers).catch(() => {});
      return user;
    } catch (err: any) {
      const msg = err.message || 'Đăng ký tài khoản thất bại, vui lòng thử lại.';
      showToast(msg, 'error');
      throw new Error(msg);
    }
  };

  const updateCurrentUserProfile = (
    profile: Pick<User, 'id' | 'username' | 'name' | 'role' | 'roleTitle' | 'phone' | 'customerId'>
  ) => {
    setCurrentUser((prev) => ({
      ...prev,
      id: profile.id || prev.id,
      username: profile.username || prev.username,
      name: profile.name,
      role: profile.role || prev.role,
      roleTitle: profile.roleTitle || prev.roleTitle,
      phone: profile.phone || prev.phone,
      customerId: profile.customerId ?? prev.customerId
    }));
  };

  const logout = () => {
    clearAuthToken();
    setIsLoggedIn(false);
    setAuthSessionVersion((v) => v + 1);
    setCurrentUser({
      id: '',
      username: '',
      name: 'Chưa đăng nhập',
      role: 'staff',
      roleTitle: 'Nhân viên',
      phone: ''
    });
    showToast('Đã đăng xuất khỏi phiên làm việc', 'info');
  };

  const switchUser = (userId: string) => {
    const user = users.find((u) => u.id === userId);
    if (user) {
      setCurrentUser(user);
      showToast(`Đã chuyển sang vai trò: ${user.name} (${user.roleTitle})`, 'info');
    }
  };

  const resetToSampleData = () => {
    refreshData();
    showToast('Đang làm mới và đồng bộ lại dữ liệu từ Database...', 'info');
  };

  // Vehicle Availability check (checks maintenance, active contracts, and active online bookings)
  const checkVehicleAvailability = (
    vehicleId: string,
    startDate: string,
    endDate: string,
    excludeContractId?: string
  ): { available: boolean; conflictReason?: string } => {
    const vehicle = vehicles.find((v) => v.id === vehicleId);
    if (!vehicle) {
      return { available: false, conflictReason: 'Không tìm thấy xe' };
    }

    if (vehicle.status === 'maintenance') {
      return { available: false, conflictReason: `Xe ${vehicle.name} hiện đang ở trong xưởng bảo dưỡng.` };
    }

    const start = new Date(startDate).getTime();
    const end = new Date(endDate).getTime();

    if (isNaN(start) || isNaN(end) || end <= start) {
      return { available: false, conflictReason: 'Thời gian kết thúc phải lớn hơn thời gian bắt đầu.' };
    }

    // Check conflict against existing active contracts
    const conflictingContract = contracts.find((c) => {
      if (c.id === excludeContractId) return false;
      if (c.vehicleId !== vehicleId) return false;
      if (c.status === 'cancelled' || c.status === 'completed') return false;

      const cStart = new Date(c.startDate).getTime();
      const cEnd = new Date(c.endDate).getTime();

      // Check overlap
      return (start < cEnd && end > cStart);
    });

    if (conflictingContract) {
      return {
        available: false,
        conflictReason: `Xe đã có lịch thuê trong khoảng này (Hợp đồng ${conflictingContract.id}: ${new Date(conflictingContract.startDate).toLocaleDateString('vi-VN')} - ${new Date(conflictingContract.endDate).toLocaleDateString('vi-VN')})`
      };
    }

    // Check conflict against online bookings (confirmed or active within 10-minute payment hold)
    const nowTime = Date.now();
    const conflictingBooking = onlineBookings.find((b) => {
      if (b.vehicleId !== vehicleId) return false;
      if (b.status === 'cancelled' || b.status === 'refunded' || b.status === 'expired') return false;
      // If pending payment and expired past 10 minutes, treat as freed
      if (b.status === 'pending_payment' && new Date(b.expiresAt).getTime() < nowTime) return false;

      const bStart = new Date(b.startDate).getTime();
      const bEnd = new Date(b.endDate).getTime();

      return (start < bEnd && end > bStart);
    });

    if (conflictingBooking) {
      return {
        available: false,
        conflictReason: `Xe đã có khách đặt giữ chỗ trực tuyến (Mã đơn: ${conflictingBooking.id} - ${new Date(conflictingBooking.startDate).toLocaleDateString('vi-VN')})`
      };
    }

    // Check maintenance tasks overlap
    const maintenanceTask = maintenanceTasks.find((m) => {
      if (m.vehicleId !== vehicleId) return false;
      if (m.status === 'completed') return false;
      const dueTime = new Date(m.dueDate).getTime();
      return (start <= dueTime && end >= dueTime);
    });

    if (maintenanceTask) {
      return {
        available: false,
        conflictReason: `Xe có lịch bảo trì định kỳ vào ngày ${new Date(maintenanceTask.dueDate).toLocaleDateString('vi-VN')} (${maintenanceTask.title})`
      };
    }

    return { available: true };
  };

  // Online Booking operations
  const createOnlineBooking = (
    bookingData: Omit<OnlineBooking, 'id' | 'status' | 'createdAt' | 'expiresAt'>
  ): OnlineBooking | null => {
    // Check availability
    const check = checkVehicleAvailability(bookingData.vehicleId, bookingData.startDate, bookingData.endDate);
    if (!check.available) {
      showToast(check.conflictReason || 'Xe không khả dụng trong thời gian yêu cầu!', 'error');
      return null;
    }

    const randomSuffix = Math.floor(1000 + Math.random() * 9000);
    const bookingId = `BK-${new Date().getFullYear()}-${randomSuffix}`;
    const now = new Date();
    const expiresAt = new Date(now.getTime() + 10 * 60 * 1000).toISOString(); // 10 minutes hold

    const newBooking: OnlineBooking = {
      ...bookingData,
      id: bookingId,
      status: 'pending_payment',
      createdAt: now.toISOString(),
      expiresAt
    };

    setOnlineBookings((prev) => [newBooking, ...prev]);
    setActiveCheckoutBooking(newBooking);

    if (isBackendConnected) {
      createBookingApi(newBooking).catch((err) =>
        console.error('[DriveRent] Failed to sync online booking to backend:', err)
      );
    }
    addLog(
      'Khách đặt xe trực tuyến',
      `Tạo yêu cầu giữ chỗ ${bookingId} cho xe ${vehicles.find((v) => v.id === bookingData.vehicleId)?.name}`,
      'contract'
    );
    return newBooking;
  };

  const verifyOnlineBookingPayment = (bookingId: string, paymentMethod: string): boolean => {
    const booking = onlineBookings.find((b) => b.id === bookingId);
    if (!booking) {
      showToast('Không tìm thấy thông tin đơn đặt xe!', 'error');
      return false;
    }

    // Check if expired and already claimed by another contract
    const isExpired = new Date(booking.expiresAt).getTime() < Date.now();
    if (isExpired && booking.status === 'pending_payment') {
      const check = checkVehicleAvailability(booking.vehicleId, booking.startDate, booking.endDate);
      if (!check.available) {
        showToast('Rất tiếc! Đơn đặt xe đã hết hạn giữ chỗ và xe đã được bố trí cho khách khác. Vui lòng liên hệ nhân viên để được hỗ trợ xe tương đương hoặc hoàn tiền.', 'error');
        setOnlineBookings((prev) =>
          prev.map((b) => (b.id === bookingId ? { ...b, status: 'expired' } : b))
        );
        return false;
      }
    }

    const nowIso = new Date().toISOString();
    const targetVehicle = vehicles.find((v) => v.id === booking.vehicleId);

    // 1. Ensure customer profile exists or create one
    let targetCust = customers.find(
      (c) => c.phone.replace(/\s+/g, '') === booking.customerPhone.replace(/\s+/g, '')
    );
    if (!targetCust) {
      targetCust = addCustomer({
        fullName: booking.customerName,
        phone: booking.customerPhone,
        identityNumber: 'Khách đặt online (Kiểm tra khi nhận xe)',
        driverLicense: 'Khách đặt online (Kiểm tra khi nhận xe)',
        address: booking.pickupLocation,
        city: 'Nha Trang',
        notes: `Khách đặt cọc online ${booking.id}`
      });
    }

    // 2. Automatically generate corresponding contract in internal contracts list
    const nextIndex = contracts.length + 1;
    const contractId = `HD-${new Date().getFullYear()}-${String(nextIndex).padStart(3, '0')}`;
    const newContract: RentalContract = {
      id: contractId,
      vehicleId: booking.vehicleId,
      customerId: targetCust.id,
      pricingType: booking.pricingType,
      status: 'confirmed',
      startDate: booking.startDate,
      endDate: booking.endDate,
      rate: booking.rate,
      units: booking.units,
      baseRentalFee: booking.rentalFee,
      deposit: booking.securityDepositOnPickup, // security deposit upon delivery
      discount: 0,
      surcharges: booking.deliveryFee > 0 ? [{ id: `sur-${Date.now()}`, reason: `Phí giao xe: ${booking.pickupLocation}`, amount: booking.deliveryFee }] : [],
      totalServiceFee: booking.totalEstimatedAmount,
      amountPaid: booking.bookingDepositPaid, // online deposit paid
      note: `[Đặt xe trực tuyến #${booking.id}] ${booking.notes || ''} · Phương thức: ${paymentMethod}`,
      createdAt: nowIso,
      createdBy: 'Hệ thống Đặt xe Trực tuyến (Web)'
    };

    setContracts((prev) => [newContract, ...prev]);

    // 3. Update online booking status
    setOnlineBookings((prev) =>
      prev.map((b) =>
        b.id === bookingId
          ? {
              ...b,
              status: 'confirmed',
              paymentMethod,
              verifiedAt: nowIso,
              contractId
            }
          : b
      )
    );

    addLog(
      'Xác nhận cọc trực tuyến',
      `Khách ${booking.customerName} đã thanh toán cọc giữ chỗ ${booking.bookingDepositPaid.toLocaleString('vi-VN')} đ cho đơn ${booking.id}. Tự động tạo HĐ ${contractId}`,
      'payment'
    );

    if (isBackendConnected) {
      confirmBookingPaymentApi(bookingId).catch((err) =>
        console.error('[DriveRent] Failed to sync payment to backend:', err)
      );
    }

    showToast(`Xác nhận thanh toán cọc thành công! Lịch xe đã được giữ cho đơn ${bookingId}`, 'success');
    return true;
  };

  const cancelOnlineBooking = (bookingId: string, reason: string): boolean => {
    const booking = onlineBookings.find((b) => b.id === bookingId);
    if (!booking) return false;

    setOnlineBookings((prev) =>
      prev.map((b) =>
        b.id === bookingId
          ? {
              ...b,
              status: b.bookingDepositPaid > 0 ? 'refund_pending' : 'cancelled',
              notes: `${b.notes || ''} [Lý do hủy: ${reason}]`
            }
          : b
      )
    );

    // Cancel linked contract if present
    if (booking.contractId) {
      cancelContract(booking.contractId, `Khách hủy đơn online ${booking.id}: ${reason}`);
    }

    addLog(
      'Hủy đơn đặt online',
      `Đơn đặt xe ${booking.id} đã bị hủy. ${booking.bookingDepositPaid > 0 ? 'Chuyển sang Chờ hoàn cọc theo chính sách' : ''}`,
      'contract'
    );

    showToast(`Đã tiếp nhận yêu cầu hủy đơn ${bookingId}!`, 'info');
    return true;
  };

  const changeOnlineBookingDates = (bookingId: string, newStart: string, newEnd: string): boolean => {
    const booking = onlineBookings.find((b) => b.id === bookingId);
    if (!booking) return false;

    // Check availability
    const check = checkVehicleAvailability(booking.vehicleId, newStart, newEnd, booking.contractId);
    if (!check.available) {
      showToast(`Không thể đổi sang khoảng thời gian này: ${check.conflictReason}`, 'error');
      return false;
    }

    setOnlineBookings((prev) =>
      prev.map((b) =>
        b.id === bookingId
          ? {
              ...b,
              startDate: newStart,
              endDate: newEnd
            }
          : b
      )
    );

    if (booking.contractId) {
      setContracts((prev) =>
        prev.map((c) =>
          c.id === booking.contractId
            ? { ...c, startDate: newStart, endDate: newEnd }
            : c
        )
      );
    }

    showToast(`Đã cập nhật thời gian đặt xe mới cho đơn ${bookingId}`, 'success');
    return true;
  };

  const lookupBooking = (bookingId: string, phone: string): OnlineBooking | null => {
    const cleanId = bookingId.trim().toUpperCase();
    const cleanPhone = phone.trim().replace(/\s+/g, '');

    const found = onlineBookings.find((b) => {
      const matchId = b.id.toUpperCase() === cleanId;
      const bPhoneClean = b.customerPhone.replace(/\s+/g, '');
      const matchPhone = bPhoneClean.endsWith(cleanPhone) || cleanPhone.endsWith(bPhoneClean);
      return matchId && matchPhone;
    });

    return found || null;
  };

  // Vehicle operations
  const addVehicle = (data: Omit<Vehicle, 'id'>): Vehicle => {
    const id = `V-${String(vehicles.length + 1).padStart(2, '0')}`;
    const newVehicle: Vehicle = { ...data, id };
    setVehicles((prev) => [newVehicle, ...prev]);
    showToast(`Đã thêm xe mới: ${newVehicle.name} (${newVehicle.plateNumber})`, 'success');
    addLog('Thêm xe mới', `Thêm xe ${newVehicle.name} - Biển số ${newVehicle.plateNumber}`, 'vehicle');

    if (isBackendConnected) {
      createVehicleApi(newVehicle)
        .then((created) => {
          setVehicles((prev) => prev.map((v) => (v.id === id ? created : v)));
        })
        .catch((err) => {
          console.error('[DriveRent] Failed to sync vehicle to backend:', err);
          showToast('Không thể đồng bộ xe mới lên máy chủ. Vui lòng thử lại!', 'error');
        });
    }

    return newVehicle;
  };

  const updateVehicle = (id: string, updates: Partial<Vehicle>) => {
    setVehicles((prev) => prev.map((v) => (v.id === id ? { ...v, ...updates } : v)));
    showToast('Đã cập nhật thông tin xe thành công', 'success');
    addLog('Cập nhật xe', `Cập nhật thông tin xe mã ${id}`, 'vehicle');

    if (isBackendConnected && updates.status) {
      updateVehicleStatusApi(id, updates.status).catch((err) =>
        console.error('[DriveRent] Failed to sync vehicle status to backend:', err)
      );
    }
  };

  // Customer operations
  const addCustomer = (data: Omit<Customer, 'id' | 'rentalCount' | 'rating'>): Customer => {
    const id = `CUST-${String(customers.length + 1).padStart(2, '0')}`;
    const newCust: Customer = {
      ...data,
      id,
      rentalCount: 0,
      rating: 5
    };
    setCustomers((prev) => [newCust, ...prev]);
    showToast(`Đã thêm hồ sơ khách hàng: ${newCust.fullName}`, 'success');
    addLog('Thêm khách hàng', `Thêm khách hàng mới ${newCust.fullName} (${newCust.phone})`, 'system');

    if (isBackendConnected) {
      createCustomerApi(newCust).catch((err) =>
        console.error('[DriveRent] Failed to sync customer to backend:', err)
      );
    }

    return newCust;
  };

  // Contract operations
  const createContract = (data: Omit<RentalContract, 'id' | 'createdAt' | 'createdBy'>): RentalContract | null => {
    // Conflict check
    const availability = checkVehicleAvailability(data.vehicleId, data.startDate, data.endDate);
    if (!availability.available) {
      showToast(availability.conflictReason || 'Xe không khả dụng trong khoảng thời gian này!', 'error');
      return null;
    }

    const nextIndex = contracts.length + 1;
    const contractId = `HD-${new Date().getFullYear()}-${String(nextIndex).padStart(3, '0')}`;
    const newContract: RentalContract = {
      ...data,
      id: contractId,
      createdAt: new Date().toISOString(),
      createdBy: currentUser.name
    };

    setContracts((prev) => [newContract, ...prev]);

    // If created directly in confirmed or rented, update vehicle
    if (newContract.status === 'rented') {
      setVehicles((prev) => prev.map((v) => (v.id === newContract.vehicleId ? { ...v, status: 'rented' } : v)));
    }

    // Update customer rental count
    setCustomers((prev) =>
      prev.map((c) => (c.id === newContract.customerId ? { ...c, rentalCount: c.rentalCount + 1 } : c))
    );

    showToast(`Đã tạo hợp đồng ${contractId} thành công!`, 'success');
    addLog(
      'Tạo hợp đồng',
      `Tạo mới hợp đồng ${contractId} cho xe ${vehicles.find((v) => v.id === data.vehicleId)?.name || data.vehicleId}`,
      'contract'
    );

    if (isBackendConnected) {
      createContractApi(newContract).catch((err) =>
        console.error('[DriveRent] Failed to sync contract to backend:', err)
      );
    }

    return newContract;
  };

  const handoverVehicle = (contractId: string, record: HandoverRecord): boolean => {
    const contract = contracts.find((c) => c.id === contractId);
    if (!contract) {
      showToast('Không tìm thấy hợp đồng', 'error');
      return false;
    }

    setContracts((prev) =>
      prev.map((c) =>
        c.id === contractId
          ? {
              ...c,
              status: 'rented',
              handoverRecord: record
            }
          : c
      )
    );

    // Update vehicle status & odometer & fuel
    setVehicles((prev) =>
      prev.map((v) =>
        v.id === contract.vehicleId
          ? {
              ...v,
              status: 'rented',
              currentOdometer: record.odometer,
              fuelLevel: record.fuelLevel
            }
          : v
      )
    );

    showToast(`Bàn giao xe thành công cho hợp đồng ${contractId}! Trạng thái xe: Đang cho thuê`, 'success');
    addLog(
      'Bàn giao xe',
      `Giao xe ${vehicles.find((v) => v.id === contract.vehicleId)?.name} (Odo: ${record.odometer.toLocaleString('vi-VN')} km)`,
      'contract'
    );

    if (isBackendConnected) {
      handoverContractApi(contractId, record).catch((err) =>
        console.error('[DriveRent] Failed to sync handover to backend:', err)
      );
    }

    return true;
  };

  const returnVehicle = (contractId: string, record: ReturnRecord): boolean => {
    const contract = contracts.find((c) => c.id === contractId);
    if (!contract) {
      showToast('Không tìm thấy hợp đồng', 'error');
      return false;
    }

    // Check odo constraint
    const startOdo = contract.handoverRecord?.odometer || 0;
    if (record.odometer < startOdo) {
      showToast(`Số km khi nhận xe (${record.odometer}) không được nhỏ hơn lúc giao (${startOdo})!`, 'error');
      return false;
    }

    setContracts((prev) =>
      prev.map((c) =>
        c.id === contractId
          ? {
              ...c,
              status: 'pending_settlement',
              returnRecord: record
            }
          : c
      )
    );

    // Update vehicle odo & fuel
    setVehicles((prev) =>
      prev.map((v) =>
        v.id === contract.vehicleId
          ? {
              ...v,
              currentOdometer: record.odometer,
              fuelLevel: record.fuelLevel,
              // Post status is finalized on settlement or inspection
              status: record.postStatus === 'maintenance' ? 'maintenance' : 'available'
            }
          : v
      )
    );

    showToast(`Đã hoàn tất nhận trả xe cho hợp đồng ${contractId}! Chuyển sang Chờ quyết toán`, 'success');
    addLog(
      'Nhận trả xe',
      `Nhận lại xe hợp đồng ${contractId} (Odo mới: ${record.odometer.toLocaleString('vi-VN')} km)`,
      'contract'
    );

    if (isBackendConnected) {
      returnContractApi(contractId, record).catch((err) =>
        console.error('[DriveRent] Failed to sync return to backend:', err)
      );
    }

    return true;
  };

  const settleContract = (contractId: string, settlement: FinalSettlement): boolean => {
    const contract = contracts.find((c) => c.id === contractId);
    if (!contract) {
      showToast('Không tìm thấy hợp đồng', 'error');
      return false;
    }

    setContracts((prev) =>
      prev.map((c) =>
        c.id === contractId
          ? {
              ...c,
              status: 'completed',
              finalSettlement: settlement
            }
          : c
      )
    );

    // Free vehicle back to available if not maintenance
    const postStatus = contract.returnRecord?.postStatus || 'available';
    setVehicles((prev) =>
      prev.map((v) =>
        v.id === contract.vehicleId
          ? {
              ...v,
              status: postStatus === 'maintenance' ? 'maintenance' : 'available'
            }
          : v
      )
    );

    showToast(`Quyết toán hợp đồng ${contractId} thành công! Hợp đồng đã hoàn tất.`, 'success');
    addLog(
      'Quyết toán hợp đồng',
      `Quyết toán ${contractId}: Tiền dịch vụ ${settlement.totalServiceFee.toLocaleString('vi-VN')} đ, Cọc hoàn trả: ${settlement.refundAmount.toLocaleString('vi-VN')} đ`,
      'payment'
    );

    if (isBackendConnected) {
      settleContractApi(contractId, settlement).catch((err) =>
        console.error('[DriveRent] Failed to sync settlement to backend:', err)
      );
    }

    return true;
  };

  const cancelContract = (contractId: string, reason: string): boolean => {
    const contract = contracts.find((c) => c.id === contractId);
    if (!contract) {
      showToast('Không tìm thấy hợp đồng', 'error');
      return false;
    }

    setContracts((prev) =>
      prev.map((c) =>
        c.id === contractId
          ? {
              ...c,
              status: 'cancelled',
              note: `${c.note || ''} [Đã hủy: ${reason}]`
            }
          : c
      )
    );

    // If vehicle was held or rented, set back to available
    setVehicles((prev) =>
      prev.map((v) =>
        v.id === contract.vehicleId && v.status === 'rented'
          ? { ...v, status: 'available' }
          : v
      )
    );

    showToast(`Đã hủy hợp đồng ${contractId}!`, 'info');
    addLog('Hủy hợp đồng', `Hủy hợp đồng ${contractId}. Lý do: ${reason}`, 'contract');
    return true;
  };

  const extendContract = (
    contractId: string,
    newEndDate: string,
    extraUnits: number,
    extraFee: number
  ): boolean => {
    const contract = contracts.find((c) => c.id === contractId);
    if (!contract) {
      showToast('Không tìm thấy hợp đồng', 'error');
      return false;
    }

    // Check conflict
    const availability = checkVehicleAvailability(contract.vehicleId, contract.endDate, newEndDate, contractId);
    if (!availability.available) {
      showToast(`Không thể gia hạn: ${availability.conflictReason}`, 'error');
      return false;
    }

    setContracts((prev) =>
      prev.map((c) =>
        c.id === contractId
          ? {
              ...c,
              endDate: newEndDate,
              units: c.units + extraUnits,
              baseRentalFee: c.baseRentalFee + extraFee,
              totalServiceFee: c.totalServiceFee + extraFee
            }
          : c
      )
    );

    showToast(`Đã gia hạn hợp đồng ${contractId} đến ${new Date(newEndDate).toLocaleString('vi-VN')}`, 'success');
    addLog('Gia hạn hợp đồng', `Gia hạn ${contractId} thêm ${extraUnits} đơn vị (Phí thêm: ${extraFee.toLocaleString('vi-VN')} đ)`, 'contract');
    return true;
  };

  // Maintenance operations
  const addMaintenanceTask = (data: Omit<MaintenanceTask, 'id'>): MaintenanceTask => {
    const id = `MAINT-${String(maintenanceTasks.length + 1).padStart(2, '0')}`;
    const newTask: MaintenanceTask = { ...data, id };
    setMaintenanceTasks((prev) => [newTask, ...prev]);
    showToast(`Đã lập lịch bảo trì cho xe ${vehicles.find((v) => v.id === data.vehicleId)?.name}`, 'success');
    addLog('Lập lịch bảo dưỡng', `Lập lịch bảo dưỡng ${newTask.title} cho xe mã ${data.vehicleId}`, 'maintenance');
    return newTask;
  };

  const startMaintenance = (taskId: string): boolean => {
    const task = maintenanceTasks.find((m) => m.id === taskId);
    if (!task) return false;

    const vehicle = vehicles.find((v) => v.id === task.vehicleId);
    if (vehicle?.status === 'rented') {
      showToast(`Xe ${vehicle.name} hiện đang cho khách thuê! Không thể đưa vào bảo dưỡng lúc này.`, 'error');
      return false;
    }

    setMaintenanceTasks((prev) =>
      prev.map((m) => (m.id === taskId ? { ...m, status: 'in_progress' } : m))
    );

    setVehicles((prev) =>
      prev.map((v) => (v.id === task.vehicleId ? { ...v, status: 'maintenance' } : v))
    );

    showToast(`Đã chuyển xe ${vehicle?.name} vào xưởng bảo dưỡng!`, 'info');
    addLog('Bắt đầu bảo dưỡng', `Đưa xe ${vehicle?.name} vào bảo dưỡng (${task.title})`, 'maintenance');

    if (isBackendConnected) {
      startMaintenanceApi(taskId).catch((err) =>
        console.error('[DriveRent] Failed to sync start maintenance to backend:', err)
      );
    }

    return true;
  };

  const completeMaintenance = (
    taskId: string,
    result: string,
    cost: number,
    nextKm: number,
    nextDate: string
  ): boolean => {
    const task = maintenanceTasks.find((m) => m.id === taskId);
    if (!task) return false;

    setMaintenanceTasks((prev) =>
      prev.map((m) =>
        m.id === taskId
          ? {
              ...m,
              status: 'completed',
              result,
              cost,
              completedAt: new Date().toISOString(),
              nextTargetKm: nextKm,
              nextTargetDate: nextDate
            }
          : m
      )
    );

    // Update vehicle
    setVehicles((prev) =>
      prev.map((v) =>
        v.id === task.vehicleId
          ? {
              ...v,
              status: 'available',
              lastMaintenanceDate: new Date().toISOString().split('T')[0],
              lastMaintenanceKm: v.currentOdometer,
              nextMaintenanceDate: nextDate,
              nextMaintenanceKm: nextKm
            }
          : v
      )
    );

    showToast(`Bảo dưỡng hoàn thành! Xe đã sẵn sàng phục vụ khách hàng.`, 'success');
    addLog(
      'Hoàn thành bảo dưỡng',
      `Hoàn tất bảo dưỡng xe mã ${task.vehicleId} (Chi phí: ${cost.toLocaleString('vi-VN')} đ)`,
      'maintenance'
    );

    if (isBackendConnected) {
      completeMaintenanceApi(taskId, result, cost, nextKm, nextDate).catch((err) =>
        console.error('[DriveRent] Failed to sync complete maintenance to backend:', err)
      );
    }

    return true;
  };

  const updateSettings = (newSettings: Partial<StoreSettings>) => {
    setSettings((prev) => ({ ...prev, ...newSettings }));
    showToast('Đã lưu cấu hình cửa hàng thành công!', 'success');
    addLog('Cài đặt hệ thống', 'Cập nhật cấu hình cửa hàng & bảng giá', 'system');
  };

  return (
    <AppContext.Provider
      value={{
        currentUser,
        isLoggedIn,
        authSessionVersion,
        isBackendConnected,
        isSyncing,
        refreshData,
        appMode,
        setAppMode,
        customerTab,
        setCustomerTab,
        activeTab,
        setActiveTab,
        vehicles,
        customers,
        contracts,
        maintenanceTasks,
        onlineBookings,
        settings,
        activityLogs,
        toasts,
        users,

        currentLanguage,
        setLanguage,
        t,
        translateVehicle,

        customerSearchCriteria,
        setCustomerSearchCriteria,
        selectedCustomerVehicleId,
        setSelectedCustomerVehicleId,
        activeDetailVehicle,
        activeDetailDurationTab,
        openVehicleDetailModal,
        closeVehicleDetailModal,
        activeCheckoutBooking,
        setActiveCheckoutBooking,
        isAdminLoginModalOpen,
        setIsAdminLoginModalOpen,
        isCustomerAuthModalOpen,
        setIsCustomerAuthModalOpen,
        customerAuthTab,
        setCustomerAuthTab,
        openCustomerAuthModal,

        selectedVehicleId,
        setSelectedVehicleId,
        selectedContractId,
        setSelectedContractId,
        isCreateContractOpen,
        setIsCreateContractOpen,
        isHandoverModalOpen,
        setIsHandoverModalOpen,
        isReturnModalOpen,
        setIsReturnModalOpen,
        isSettlementModalOpen,
        setIsSettlementModalOpen,
        isPrintContractOpen,
        setIsPrintContractOpen,
        isAddVehicleOpen,
        setIsAddVehicleOpen,
        isMaintenanceModalOpen,
        setIsMaintenanceModalOpen,
        activeContractForAction,
        setActiveContractForAction,

        login,
        registerCustomer,
        updateCurrentUserProfile,
        logout,
        switchUser,
        showToast,
        removeToast,
        resetToSampleData,

        createOnlineBooking,
        verifyOnlineBookingPayment,
        cancelOnlineBooking,
        changeOnlineBookingDates,
        lookupBooking,

        addVehicle,
        updateVehicle,
        addCustomer,
        createContract,
        handoverVehicle,
        returnVehicle,
        settleContract,
        cancelContract,
        extendContract,
        addMaintenanceTask,
        startMaintenance,
        completeMaintenance,
        updateSettings,
        checkVehicleAvailability
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
};
