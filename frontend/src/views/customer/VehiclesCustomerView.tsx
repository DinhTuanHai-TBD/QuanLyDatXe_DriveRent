import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useApp } from '../../context/AppContext';
import { Vehicle } from '../../types';
import {
  Car,
  Search,
  Building2,
  ChevronDown,
  ArrowRight,
  Zap,
  Users,
  Box,
  Fuel,
  CheckCircle2,
  SearchX,
  RotateCcw,
  Sparkles,
  Bike,
  SlidersHorizontal,
  X,
  Layers,
  CircleDollarSign,
  ShieldCheck,
  Gauge,
  Info,
  Calendar,
  AlertCircle,
  RefreshCw,
  Scale,
  Check
} from 'lucide-react';

// Component hiển thị ảnh xe với hiệu ứng khung xương (Skeleton loader) và dự phòng khi lỗi mạng
export const VehicleImageWithSkeleton: React.FC<{
  src: string;
  alt: string;
  type?: 'car' | 'motorbike' | string;
  className?: string;
}> = ({ src, alt, type = 'car', className }) => {
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState(false);

  return (
    <div className="relative w-full h-full flex items-center justify-center overflow-hidden">
      {/* Skeleton Shimmer ánh sáng chạy ngang khi ảnh đang được tải */}
      {!loaded && !error && (
        <div className="absolute inset-0 skeleton-shimmer flex flex-col items-center justify-center gap-2">
          <Car className="w-9 h-9 text-sky-400/60 stroke-[1.5]" />
          <div className="w-16 h-2 bg-white/60 rounded-md" />
        </div>
      )}

      {/* Giao diện dự phòng an toàn khi link ảnh lỗi */}
      {error ? (
        <div className="w-full h-full flex flex-col items-center justify-center bg-slate-100 text-slate-400 gap-2 p-4 text-center select-none">
          <Car className="w-10 h-10 text-slate-400 stroke-[1.5]" />
          <span className="text-xs font-semibold text-slate-500">
            {type === 'motorbike' ? 'Ảnh xe máy DriveRent' : 'Ảnh xe tự lái DriveRent'}
          </span>
        </div>
      ) : (
        <img
          src={src}
          alt={alt}
          referrerPolicy="no-referrer"
          onLoad={() => setLoaded(true)}
          onError={() => setError(true)}
          className={`${className || ''} ${
            loaded ? 'opacity-100' : 'opacity-0'
          } transition-opacity duration-300`}
        />
      )}
    </div>
  );
};

// Skeleton Card Shimmer khi đang tải dữ liệu danh sách xe
const VehicleCardSkeleton: React.FC = () => (
  <div className="bg-white rounded-2xl border-2 border-sky-200/80 shadow-2xs overflow-hidden flex flex-col justify-between p-3.5 space-y-3">
    <div className="h-40 sm:h-44 skeleton-shimmer rounded-xl relative overflow-hidden flex items-center justify-center">
      <Car className="w-8 h-8 text-sky-400/60" />
    </div>
    <div className="w-3/4 h-5 skeleton-shimmer rounded-md" />
    <div className="w-1/2 h-3.5 skeleton-shimmer rounded-md" />
    <div className="border-t border-slate-100 pt-2 grid grid-cols-2 gap-2">
      <div className="h-4 skeleton-shimmer rounded" />
      <div className="h-4 skeleton-shimmer rounded" />
      <div className="h-4 skeleton-shimmer rounded" />
      <div className="h-4 skeleton-shimmer rounded" />
    </div>
    <div className="h-9 skeleton-shimmer rounded-xl" />
  </div>
);

export const VehiclesCustomerView: React.FC<{
  footerVisible?: boolean;
  onStickyFilterActiveChange?: (active: boolean) => void;
}> = ({ onStickyFilterActiveChange }) => {
  const {
    vehicles,
    customerSearchCriteria,
    setCustomerSearchCriteria,
    openVehicleDetailModal,
    checkVehicleAvailability,
    createOnlineBooking,
    translateVehicle,
    t,
    isBackendConnected,
    isSyncing,
    refreshData
  } = useApp();

  // State So sánh nhanh 2–3 xe (Quick Compare)
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [isCompareModalOpen, setIsCompareModalOpen] = useState(false);

  const toggleCompareVehicle = (vehicleId: string) => {
    setCompareIds((prev) => {
      if (prev.includes(vehicleId)) {
        return prev.filter((id) => id !== vehicleId);
      }
      if (prev.length >= 3) {
        return [...prev.slice(1), vehicleId];
      }
      return [...prev, vehicleId];
    });
  };

  // Rental duration tabs: 'day' | 'month'
  const [durationTab, setDurationTab] = useState<'day' | 'month'>('day');

  // Search form fields
  const [selectedCity, setSelectedCity] = useState(
    customerSearchCriteria?.pickupLocation?.includes('Hà Nội') ? 'Hà Nội' : 'Nha Trang'
  );
  const [startDateStr, setStartDateStr] = useState(
    customerSearchCriteria?.startDate ? customerSearchCriteria.startDate.split('T')[0] : ''
  );
  const [startTimeStr, setStartTimeStr] = useState(
    customerSearchCriteria?.startDate ? (customerSearchCriteria.startDate.split('T')[1] || '08:00') : '08:00'
  );
  const [endDateStr, setEndDateStr] = useState(
    customerSearchCriteria?.endDate ? customerSearchCriteria.endDate.split('T')[0] : ''
  );
  const [endTimeStr, setEndTimeStr] = useState(
    customerSearchCriteria?.endDate ? (customerSearchCriteria.endDate.split('T')[1] || '08:00') : '08:00'
  );

  // Tính toán giá động theo gói Thuê ngày hoặc Thuê tháng
  const getVehiclePrice = (v: Vehicle) => {
    if (durationTab === 'month') {
      // Giá tháng = monthlyPrice (nếu có) hoặc tự động tính theo gói ưu đãi tháng: dailyPrice * 22 làm tròn đến 100.000đ (~giảm 27-30%)
      const monthly = (v as any).monthlyPrice || Math.round((v.dailyPrice * 22) / 100000) * 100000;
      return {
        amount: monthly,
        formatted: monthly.toLocaleString('vi-VN'),
        unit: t('specs.month_unit'),
        discountBadge: t('duration.month_discount_tag')
      };
    }
    return {
      amount: v.dailyPrice,
      formatted: v.dailyPrice.toLocaleString('vi-VN'),
      unit: t('specs.day_unit'),
      discountBadge: null
    };
  };

  // Tự động cập nhật Form tìm kiếm ngày trả khi chuyển tab Thuê tháng (cộng 30 ngày)
  const handleDurationTabChange = (tab: 'day' | 'month') => {
    setDurationTab(tab);
    const start = new Date(startDateStr);
    if (!isNaN(start.getTime())) {
      if (tab === 'month') {
        start.setDate(start.getDate() + 30);
      } else {
        start.setDate(start.getDate() + 1);
      }
      const yyyy = start.getFullYear();
      const mm = String(start.getMonth() + 1).padStart(2, '0');
      const dd = String(start.getDate()).padStart(2, '0');
      setEndDateStr(`${yyyy}-${mm}-${dd}`);
    }
  };

  // Tự động giữ khoảng cách 30 ngày khi người dùng đổi ngày nhận trong tab Thuê tháng
  const handleStartDateChange = (newDateStr: string) => {
    setStartDateStr(newDateStr);
    if (durationTab === 'month') {
      const start = new Date(newDateStr);
      if (!isNaN(start.getTime())) {
        start.setDate(start.getDate() + 30);
        const yyyy = start.getFullYear();
        const mm = String(start.getMonth() + 1).padStart(2, '0');
        const dd = String(start.getDate()).padStart(2, '0');
        setEndDateStr(`${yyyy}-${mm}-${dd}`);
      }
    }
  };

  // Vehicle category & Price tier filter types
  type PriceRangeKey = 'all' | 'under500' | '500to1000' | '1000to1800' | 'above1800';


  const [selectedCategory, setSelectedCategory] = useState<'all' | 'electric' | 'car' | 'motorbike'>('all');
  const [priceRange, setPriceRange] = useState<PriceRangeKey>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [priceSort, setPriceSort] = useState<'default' | 'asc' | 'desc'>('default');

  // Trạng thái thanh lọc dính & bảng bộ lọc nhanh (tách biệt ý định người dùng với tự động thu gọn khi chạm xe chân trang)
  const [pastFilterThreshold, setPastFilterThreshold] = useState(false);
  // Chỉ thay đổi sang false khi có tác động trực tiếp từ người dùng (Thu gọn / X / Xem X xe khả dụng)
  const [isFilterDrawerRequestedOpen, setIsFilterDrawerRequestedOpen] = useState(false);
  const [isDrawerAutoCollapsed, setIsDrawerAutoCollapsed] = useState(false);
  const [isStickyBarBlockedByCar, setIsStickyBarBlockedByCar] = useState(false);

  const stickyAsideRef = useRef<HTMLElement>(null);
  const stickyBarRef = useRef<HTMLDivElement>(null);
  const filterDrawerRef = useRef<HTMLDivElement>(null);
  const drawerHeightRef = useRef<number>(360);
  const manualOpenScrollYRef = useRef<number | null>(null);
  const scrollAssistUntilRef = useRef<number>(0);

  const isStickyFilterVisible = pastFilterThreshold && !isStickyBarBlockedByCar;
  const isDrawerVisible = isStickyFilterVisible && isFilterDrawerRequestedOpen && !isDrawerAutoCollapsed;

  const COLLAPSE_CAR_BUFFER = 6;
  const REOPEN_CAR_BUFFER = 22;

  // Cập nhật chiều cao thực tế của bảng bộ lọc mở rộng (kể cả khi đang thu gọn vẫn giữ nguyên offsetHeight)
  useEffect(() => {
    const drawerEl = filterDrawerRef.current;
    if (!drawerEl) return;

    const updateDrawerHeight = () => {
      const h = drawerEl.offsetHeight;
      if (h > 0) drawerHeightRef.current = h;
    };

    updateDrawerHeight();
    const observer = new ResizeObserver(updateDrawerHeight);
    observer.observe(drawerEl);
    return () => observer.disconnect();
  }, []);

  // Đo tọa độ nóc chiếc xe ở chân trang so với mép dưới thanh dính và bảng bộ lọc mở rộng (không bị ảnh hưởng bởi transform animation)
  const measureFooterCarGeometry = useCallback(() => {
    const carAnchor = document.querySelector<HTMLElement>('[data-footer-car-anchor="true"]');
    const asideEl = stickyAsideRef.current;
    const barEl = stickyBarRef.current;
    if (!carAnchor || !asideEl || !barEl) return null;

    const carRect = carAnchor.getBoundingClientRect();
    // Mép nóc xe nằm khoảng ~12% từ mép trên SVG viewBox 560x80
    const carRoofTop = carRect.top + carRect.height * 0.12;
    const stickyBarTop = parseFloat(window.getComputedStyle(asideEl).top) || 74;
    const stickyBarBottom = stickyBarTop + barEl.offsetHeight;
    const drawerHeight = filterDrawerRef.current?.offsetHeight || drawerHeightRef.current;
    // Cộng 8px khoảng hở (pt-2) giữa thanh lọc dính và khung bảng bộ lọc
    const expandedDrawerBottom = stickyBarBottom + 8 + drawerHeight;

    return { carRoofTop, stickyBarBottom, expandedDrawerBottom };
  }, []);

  const evaluateScrollAndCollision = useCallback(() => {
    const scrollY = window.scrollY || document.documentElement.scrollTop;
    setPastFilterThreshold(scrollY > 340);

    const geom = measureFooterCarGeometry();
    if (!geom) {
      setIsStickyBarBlockedByCar(false);
      setIsDrawerAutoCollapsed(false);
      return;
    }

    const { carRoofTop, stickyBarBottom, expandedDrawerBottom } = geom;

    // 1. Chỉ ẩn thanh lọc dính khi chính mép dưới thanh lọc dính đụng tới nóc chiếc xe chân trang
    setIsStickyBarBlockedByCar((prev) => {
      if (!prev && carRoofTop <= stickyBarBottom + COLLAPSE_CAR_BUFFER) return true;
      if (prev && carRoofTop > stickyBarBottom + REOPEN_CAR_BUFFER) return false;
      return prev;
    });

    // Đang trong nhịp cuộn mượt hỗ trợ sau khi người dùng chủ động bấm mở bộ lọc gần chân trang
    if (performance.now() < scrollAssistUntilRef.current) {
      return;
    }

    // Nếu người dùng chủ động mở/chọn bộ lọc ngay gần chân trang, giữ mở cho tới khi họ cuộn xuống thêm
    if (manualOpenScrollYRef.current !== null) {
      if (carRoofTop > expandedDrawerBottom + REOPEN_CAR_BUFFER) {
        manualOpenScrollYRef.current = null;
      } else if (scrollY < manualOpenScrollYRef.current) {
        manualOpenScrollYRef.current = scrollY;
        return;
      } else if (scrollY <= manualOpenScrollYRef.current + 12) {
        return;
      } else {
        manualOpenScrollYRef.current = null;
      }
    }

    // 2. Bảng bộ lọc tự động thu gọn khi mép dưới đụng tới chiếc xe chân trang và tự mở lại khi kéo lên
    setIsDrawerAutoCollapsed((prev) => {
      if (!prev && carRoofTop <= expandedDrawerBottom + COLLAPSE_CAR_BUFFER) return true;
      if (prev && carRoofTop > expandedDrawerBottom + REOPEN_CAR_BUFFER) return false;
      return prev;
    });
  }, [measureFooterCarGeometry]);

  useEffect(() => {
    let rafId: number | null = null;
    const scheduleEvaluation = () => {
      if (rafId !== null) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = null;
        evaluateScrollAndCollision();
      });
    };

    evaluateScrollAndCollision();
    window.addEventListener('scroll', scheduleEvaluation, { passive: true });
    window.addEventListener('resize', scheduleEvaluation, { passive: true });
    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', scheduleEvaluation);
      window.removeEventListener('resize', scheduleEvaluation);
    };
  }, [evaluateScrollAndCollision]);

  // Đồng bộ với Mobile Header để header không ẩn sớm khi thanh lọc dính vẫn đang mở phía trên xe chân trang
  useEffect(() => {
    onStickyFilterActiveChange?.(isStickyFilterVisible);
  }, [isStickyFilterVisible, onStickyFilterActiveChange]);

  useEffect(() => {
    return () => {
      onStickyFilterActiveChange?.(false);
    };
  }, [onStickyFilterActiveChange]);

  // Chỉ đóng/tắt bảng bộ lọc khi có tác động trực tiếp từ người dùng
  const handleCloseFilterDrawer = () => {
    manualOpenScrollYRef.current = null;
    scrollAssistUntilRef.current = 0;
    setIsFilterDrawerRequestedOpen(false);
  };

  // Khi người dùng thao tác chọn tiêu chí ngay trong bảng lọc, không đột ngột tự đóng nếu danh sách rút ngắn lại
  const keepDrawerOpenOnFilterInteract = () => {
    if (isDrawerVisible) {
      manualOpenScrollYRef.current = window.scrollY || document.documentElement.scrollTop;
    }
  };

  const handleToggleFilterDrawer = () => {
    if (isDrawerVisible) {
      handleCloseFilterDrawer();
      return;
    }

    setIsFilterDrawerRequestedOpen(true);

    const geom = measureFooterCarGeometry();
    if (geom && geom.carRoofTop <= geom.expandedDrawerBottom + COLLAPSE_CAR_BUFFER) {
      const scrollY = window.scrollY || document.documentElement.scrollTop;
      const neededUp = geom.expandedDrawerBottom + REOPEN_CAR_BUFFER + 6 - geom.carRoofTop;
      const targetScrollY = scrollY - neededUp;

      setIsDrawerAutoCollapsed(false);
      if (targetScrollY >= 355) {
        scrollAssistUntilRef.current = performance.now() + 500;
        manualOpenScrollYRef.current = null;
        window.scrollTo({ top: targetScrollY, behavior: 'smooth' });
      } else {
        manualOpenScrollYRef.current = scrollY;
      }
    } else {
      manualOpenScrollYRef.current = null;
      setIsDrawerAutoCollapsed(false);
    }
  };

  // Đồng bộ tiêu chí tìm kiếm từ trang chủ (HomeCustomerView) khi người dùng tra cứu & chuyển trang
  useEffect(() => {
    if (customerSearchCriteria) {
      if (customerSearchCriteria.startDate) {
        const [d, t] = customerSearchCriteria.startDate.split('T');
        if (d) setStartDateStr(d);
        if (t) setStartTimeStr(t.slice(0, 5));
      }
      if (customerSearchCriteria.endDate) {
        const [d, t] = customerSearchCriteria.endDate.split('T');
        if (d) setEndDateStr(d);
        if (t) setEndTimeStr(t.slice(0, 5));
      }
      if (customerSearchCriteria.vehicleType) {
        if (customerSearchCriteria.vehicleType === 'car') {
          setSelectedCategory('car');
        } else if (customerSearchCriteria.vehicleType === 'scooter') {
          setSelectedCategory('motorbike');
        } else {
          setSelectedCategory('all');
        }
      }
      if (customerSearchCriteria.pickupLocation) {
        setSelectedCity(
          customerSearchCriteria.pickupLocation.includes('Hà Nội') ? 'Hà Nội' : 'Nha Trang'
        );
      }
    }
  }, [customerSearchCriteria]);

  const fullStartIso = `${startDateStr}T${startTimeStr}:00`;
  const fullEndIso = `${endDateStr}T${endTimeStr}:00`;

  // Helper functions to identify vehicle categories reliably
  const isElectricVehicle = (v: Vehicle) => {
    return (
      v.fuelType === 'electric' ||
      v.name.toLowerCase().includes('vf') ||
      v.name.toLowerCase().includes('vinfast') ||
      v.category.toLowerCase().includes('điện')
    );
  };

  const isGasolineCar = (v: Vehicle) => {
    return v.type === 'car' && !isElectricVehicle(v);
  };

  const isMotorbike = (v: Vehicle) => {
    return v.type === 'motorbike';
  };

  // Check if a vehicle is currently available to rent
  const isVehicleAvailable = (v: Vehicle) => {
    // 1. Exclude vehicles in maintenance
    if (v.status === 'maintenance') return false;
    // 2. Exclude vehicles currently rented
    if (v.status === 'rented') return false;
    // 3. Exclude vehicles with booking schedule conflict
    const avail = checkVehicleAvailability(v.id, fullStartIso, fullEndIso);
    return avail.available;
  };

  // Only take vehicles that are AVAILABLE to rent (User Request 5)
  const availableVehicles = vehicles.filter((v) => isVehicleAvailable(v));

  // Compute counts for available vehicles
  const countAll = availableVehicles.length;
  const countElectric = availableVehicles.filter((v) => isElectricVehicle(v)).length;
  const countCar = availableVehicles.filter((v) => isGasolineCar(v)).length;
  const countMotorbike = availableVehicles.filter((v) => isMotorbike(v)).length;

  // Helper phân loại khoảng giá xe theo ngày hoặc tháng
  const getVehiclePriceTier = (v: Vehicle): PriceRangeKey => {
    const amount = getVehiclePrice(v).amount;
    if (durationTab === 'day') {
      if (amount < 500000) return 'under500';
      if (amount <= 1000000) return '500to1000';
      if (amount <= 1800000) return '1000to1800';
      return 'above1800';
    } else {
      if (amount < 10000000) return 'under500';
      if (amount <= 20000000) return '500to1000';
      if (amount <= 35000000) return '1000to1800';
      return 'above1800';
    }
  };

  // Danh sách xe cơ sở theo danh mục đã chọn (để tính counter động cho từng khoảng giá)
  const baseCategoryVehicles = availableVehicles.filter((v) => {
    if (selectedCategory === 'electric' && !isElectricVehicle(v)) return false;
    if (selectedCategory === 'car' && !isGasolineCar(v)) return false;
    if (selectedCategory === 'motorbike' && !isMotorbike(v)) return false;
    return true;
  });

  const countTierAll = baseCategoryVehicles.length;
  const countTierUnder500 = baseCategoryVehicles.filter((v) => getVehiclePriceTier(v) === 'under500').length;
  const countTier500to1000 = baseCategoryVehicles.filter((v) => getVehiclePriceTier(v) === '500to1000').length;
  const countTier1000to1800 = baseCategoryVehicles.filter((v) => getVehiclePriceTier(v) === '1000to1800').length;
  const countTierAbove1800 = baseCategoryVehicles.filter((v) => getVehiclePriceTier(v) === 'above1800').length;

  const priceTierOptions =
    durationTab === 'day'
      ? [
          { id: 'all' as PriceRangeKey, label: t('filter.all_prices'), tag: 'Đa dạng', count: countTierAll },
          { id: 'under500' as PriceRangeKey, label: '< 500k/ngày', tag: 'Tiết kiệm', count: countTierUnder500 },
          { id: '500to1000' as PriceRangeKey, label: '500k - 1tr', tag: 'Phổ thông', count: countTier500to1000 },
          { id: '1000to1800' as PriceRangeKey, label: '1tr - 1.8tr', tag: 'Cao cấp', count: countTier1000to1800 },
          { id: 'above1800' as PriceRangeKey, label: '> 1.8tr', tag: 'Hạng sang / 7 chỗ', count: countTierAbove1800 }
        ]
      : [
          { id: 'all' as PriceRangeKey, label: t('filter.all_prices'), tag: 'Đa dạng', count: countTierAll },
          { id: 'under500' as PriceRangeKey, label: '< 10 triệu', tag: 'Tiết kiệm', count: countTierUnder500 },
          { id: '500to1000' as PriceRangeKey, label: '10 - 20 triệu', tag: 'Phổ thông', count: countTier500to1000 },
          { id: '1000to1800' as PriceRangeKey, label: '20 - 35 triệu', tag: 'Cao cấp', count: countTier1000to1800 },
          { id: 'above1800' as PriceRangeKey, label: '> 35 triệu', tag: 'Hạng sang', count: countTierAbove1800 }
        ];

  // Filter based on selected persona, category, price tier & search term
  let displayVehicles = availableVehicles.filter((v) => {
    if (selectedCategory === 'electric' && !isElectricVehicle(v)) return false;
    if (selectedCategory === 'car' && !isGasolineCar(v)) return false;
    if (selectedCategory === 'motorbike' && !isMotorbike(v)) return false;

    if (priceRange !== 'all') {
      if (getVehiclePriceTier(v) !== priceRange) return false;
    }

    if (searchTerm.trim()) {
      const term = searchTerm.toLowerCase();
      const matchName = v.name.toLowerCase().includes(term);
      const matchCat = v.category.toLowerCase().includes(term);
      const matchBody = v.bodyType?.toLowerCase().includes(term);
      if (!matchName && !matchCat && !matchBody) return false;
    }

    return true;
  });

  // Số lượng bộ lọc đang kích hoạt
  const activeFilterCount =
    (selectedCategory !== 'all' ? 1 : 0) +
    (priceRange !== 'all' ? 1 : 0) +
    (searchTerm.trim() !== '' ? 1 : 0) +
    (priceSort !== 'default' ? 1 : 0);

  const hasActiveFilters = activeFilterCount > 0;

  const handleResetFilters = () => {
    setSelectedCategory('all');
    setPriceRange('all');
    setSearchTerm('');
    setPriceSort('default');
  };

  // Sort by price (hỗ trợ cả giá ngày và giá tháng tương ứng theo durationTab)
  if (priceSort === 'asc') {
    displayVehicles.sort((a, b) => getVehiclePrice(a).amount - getVehiclePrice(b).amount);
  } else if (priceSort === 'desc') {
    displayVehicles.sort((a, b) => getVehiclePrice(b).amount - getVehiclePrice(a).amount);
  }

  // Khi số lượng xe thay đổi làm chiều cao danh sách thay đổi, đo lại vị trí chiếc xe chân trang ở khung hình kế tiếp
  useEffect(() => {
    const rafId = window.requestAnimationFrame(evaluateScrollAndCollision);
    return () => window.cancelAnimationFrame(rafId);
  }, [displayVehicles.length, hasActiveFilters, evaluateScrollAndCollision]);

  const handleApplySearch = () => {
    setCustomerSearchCriteria({
      ...customerSearchCriteria,
      startDate: fullStartIso,
      endDate: fullEndIso,
      pickupLocation: selectedCity
    });
  };

  const handleBookNowFromModal = (v: Vehicle) => {
    const startIso = fullStartIso;
    const endIso = fullEndIso;

    const startDate = new Date(startIso);
    const endDate = new Date(endIso);
    const diffHours = Math.max(1, Math.round((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60)));
    const diffDays = Math.max(1, Math.ceil(diffHours / 24));

    let pricingType: 'daily' | 'hourly' = 'daily';
    let units = diffDays;
    let rate = v.dailyPrice;
    let rentalFee = 0;

    if (durationTab === 'month') {
      const monthlyPrice = (v as any).monthlyPrice || Math.round((v.dailyPrice * 22) / 100000) * 100000;
      rate = monthlyPrice;
      units = Math.max(1, Math.ceil(diffDays / 30));
      rentalFee = rate * units;
    } else {
      rentalFee = rate * units;
    }

    const deliveryFee = 0;
    const totalEstimatedAmount = rentalFee + deliveryFee;
    const bookingDepositRequired = Math.round(totalEstimatedAmount * 0.2); // 20% online deposit
    const remainingAmountDue = totalEstimatedAmount - bookingDepositRequired;
    const securityDepositOnPickup = v.type === 'car' ? 10000000 : 3000000;

    setCustomerSearchCriteria({
      ...customerSearchCriteria,
      startDate: startIso,
      endDate: endIso,
      pickupLocation: selectedCity
    });

    createOnlineBooking({
      vehicleId: v.id,
      customerName: '',
      customerPhone: '',
      customerEmail: '',
      pickupLocation: selectedCity,
      startDate: startIso,
      endDate: endIso,
      pricingType,
      units,
      rate,
      rentalFee,
      deliveryFee,
      totalEstimatedAmount,
      bookingDepositRequired,
      bookingDepositPaid: bookingDepositRequired,
      remainingAmountDue,
      securityDepositOnPickup,
      notes: ''
    });
  };

  // Mở chung 1 popup chi tiết xe duy nhất, đồng bộ ngày/địa điểm đang chọn
  const handleOpenVehicleDetail = (v: Vehicle) => {
    if (startDateStr && endDateStr) {
      setCustomerSearchCriteria({
        ...customerSearchCriteria,
        startDate: fullStartIso,
        endDate: fullEndIso,
        pickupLocation: selectedCity
      });
    }
    openVehicleDetailModal(v, durationTab);
  };

  return (
    <div className="bg-[#f8f9fb] min-h-screen pb-16 relative">
      {/* Thanh lọc dính (Sticky Filter Bar) trên Mobile / Desktop khi cuộn xuống */}
      <aside
        ref={stickyAsideRef}
        aria-label="Thanh lọc dính"
        inert={!isStickyFilterVisible}
        className={`fixed top-[calc(var(--customer-header-height,64px)+10px)] left-0 right-0 z-40 px-3 sm:px-6 transition-[opacity,transform] duration-[380ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none pointer-events-none will-change-[opacity,transform] ${
          isStickyFilterVisible
            ? 'opacity-100 translate-y-0 scale-100'
            : 'opacity-0 -translate-y-4 scale-[0.985]'
        }`}
      >
        <div className="max-w-[1360px] mx-auto pointer-events-none">
          <div
            ref={stickyBarRef}
            className={`bg-white/95 backdrop-blur-xl border-2 border-sky-300 rounded-2xl shadow-[0_10px_30px_-5px_rgba(2,132,199,0.22),0_4px_12px_rgba(0,0,0,0.08)] p-2 sm:p-2.5 flex items-center justify-between gap-1.5 sm:gap-2.5 ${
              isStickyFilterVisible ? 'pointer-events-auto' : 'pointer-events-none'
            }`}
          >
            
            {/* Trạng thái xe khả dụng với chấm Live Ping */}
            <div className="flex items-center gap-1.5 sm:gap-2 pl-1 sm:pl-2 min-w-0 sm:shrink-0">
              <span className="relative flex h-2.5 w-2.5 shrink-0">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500 shadow-xs" />
              </span>
              <span className="text-xs sm:text-sm font-black text-slate-900 truncate">
                <span className="hidden sm:inline">Đang có </span>
                <span className="text-sky-600 font-black">{displayVehicles.length}</span> xe sẵn sàng
              </span>
            </div>

            {/* Quick category scroll chips in sticky bar */}
            <div className="hidden md:flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5">
              {[
                { id: 'all', label: t('category.all'), icon: Layers },
                { id: 'electric', label: t('category.electric'), icon: Zap },
                { id: 'car', label: t('category.car'), icon: Fuel },
                { id: 'motorbike', label: t('category.motorbike'), icon: Bike }
              ].map((c) => {
                const isActive = selectedCategory === c.id;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => {
                      keepDrawerOpenOnFilterInteract();
                      setSelectedCategory(c.id as any);
                    }}
                    className={`text-xs px-2.5 py-1.5 rounded-xl font-bold transition-all flex items-center gap-1 shrink-0 cursor-pointer ${
                      isActive
                        ? 'bg-sky-700 text-white shadow-2xs'
                        : 'bg-slate-100 hover:bg-slate-200/80 text-slate-700'
                    }`}
                  >
                    <c.icon className="w-3.5 h-3.5" />
                    <span>{c.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Nút Mở rộng bộ lọc nhanh + Nút Đặt lại */}
            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={() => {
                    keepDrawerOpenOnFilterInteract();
                    handleResetFilters();
                  }}
                  className="min-h-[36px] sm:min-h-[38px] px-2 sm:px-2.5 py-1.5 rounded-xl text-xs font-bold text-slate-600 hover:text-rose-600 hover:bg-rose-50 border border-slate-200 hover:border-rose-200 transition-all flex items-center gap-1 cursor-pointer shrink-0"
                  title="Đặt lại tất cả bộ lọc"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Đặt lại</span>
                </button>
              )}

              <button
                type="button"
                onClick={handleToggleFilterDrawer}
                aria-expanded={isDrawerVisible}
                className={`min-h-[36px] sm:min-h-[40px] px-2.5 sm:px-4 py-1.5 sm:py-2 rounded-xl text-xs sm:text-sm font-black transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] flex items-center gap-1 sm:gap-1.5 cursor-pointer shadow-sm active:scale-95 whitespace-nowrap shrink-0 ${
                  isDrawerVisible
                    ? 'bg-slate-900 text-white ring-2 ring-slate-900/20'
                    : hasActiveFilters
                    ? 'bg-sky-700 text-white shadow-sky-800/25 hover:bg-sky-800'
                    : 'bg-gradient-to-r from-sky-600 to-sky-700 hover:from-sky-700 hover:to-sky-800 text-white'
                }`}
              >
                <SlidersHorizontal className="w-3.5 h-3.5 stroke-[2.5] shrink-0" />
                <span>
                  {isDrawerVisible ? (
                    'Thu gọn'
                  ) : (
                    <>
                      Bộ lọc<span className="hidden sm:inline"> nhanh</span>
                    </>
                  )}
                </span>
                {activeFilterCount > 0 && (
                  <span className="w-4 h-4 sm:w-5 sm:h-5 rounded-full bg-white text-sky-900 text-[10px] sm:text-[11px] font-black flex items-center justify-center ml-0.5 shrink-0">
                    {activeFilterCount}
                  </span>
                )}
                <ChevronDown
                  className={`w-3.5 h-3.5 shrink-0 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                    isDrawerVisible ? 'rotate-180' : ''
                  }`}
                />
              </button>
            </div>

          </div>

          {/* Quick Filter Drawer — giữ mounted với clip-path + spring để đóng/mở và đảo chiều cuộn mượt mà, không mất bóng đổ */}
          <motion.div
            initial={false}
            animate={isDrawerVisible ? 'open' : 'collapsed'}
            variants={{
              open: {
                opacity: 1,
                y: 0,
                scale: 1,
                clipPath: 'inset(0% 0% 0% 0%)',
                visibility: 'visible' as const,
                transition: {
                  opacity: { duration: 0.26, ease: [0.22, 1, 0.36, 1] },
                  y: { type: 'spring', stiffness: 280, damping: 28, mass: 0.9 },
                  scale: { type: 'spring', stiffness: 280, damping: 28, mass: 0.9 },
                  clipPath: { duration: 0.4, ease: [0.22, 1, 0.36, 1] }
                }
              },
              collapsed: {
                opacity: 0,
                y: -14,
                scale: 0.975,
                clipPath: 'inset(0% 0% 100% 0%)',
                transition: {
                  opacity: { duration: 0.22, ease: [0.4, 0, 0.2, 1] },
                  y: { duration: 0.32, ease: [0.32, 0, 0.2, 1] },
                  scale: { duration: 0.3, ease: [0.32, 0, 0.2, 1] },
                  clipPath: { duration: 0.32, ease: [0.32, 0, 0.2, 1] }
                },
                transitionEnd: {
                  visibility: 'hidden' as const
                }
              }
            }}
            aria-hidden={!isDrawerVisible}
            inert={!isDrawerVisible}
            style={{ transformOrigin: 'top center', willChange: 'transform, opacity, clip-path' }}
            className="-mx-4 px-4 pb-8 -mb-8 pt-2 pointer-events-none"
          >
            <div
              ref={filterDrawerRef}
              className={`bg-white/95 backdrop-blur-xl border-2 border-sky-300 rounded-3xl shadow-2xl p-4 sm:p-5 space-y-3.5 max-h-[70vh] overflow-y-auto ${
                isDrawerVisible ? 'pointer-events-auto' : 'pointer-events-none select-none'
              }`}
            >
              {/* Header của Drawer */}
              <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                <span className="text-xs font-black text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                  <SlidersHorizontal className="w-4 h-4 text-sky-600" />
                  <span>Bộ lọc nhanh đang áp dụng</span>
                </span>
                <button
                  type="button"
                  onClick={handleCloseFilterDrawer}
                  className="w-7 h-7 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center cursor-pointer transition-colors"
                  aria-label="Đóng bộ lọc"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Category selection in drawer */}
              <div className="space-y-1.5">
                <span className="text-xs font-bold text-slate-700">Loại động cơ &amp; Dòng xe:</span>
                <div className="grid grid-cols-2 gap-1.5">
                  {[
                    { id: 'all', label: t('category.all'), icon: Layers },
                    { id: 'electric', label: t('category.electric'), icon: Zap },
                    { id: 'car', label: t('category.car'), icon: Fuel },
                    { id: 'motorbike', label: t('category.motorbike'), icon: Bike }
                  ].map((c) => {
                    const isActive = selectedCategory === c.id;
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => {
                          keepDrawerOpenOnFilterInteract();
                          setSelectedCategory(c.id as any);
                        }}
                        className={`p-2 rounded-xl text-xs font-bold text-left flex items-center gap-1.5 border cursor-pointer transition-colors ${
                          isActive
                            ? 'bg-sky-700 text-white border-sky-700'
                            : 'bg-slate-50 hover:bg-slate-100 text-slate-800 border-slate-200'
                        }`}
                      >
                        <c.icon className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">{c.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Price range in drawer */}
              <div className="space-y-1.5">
                <span className="text-xs font-bold text-slate-700">Khoảng giá ({durationTab === 'day' ? 'ngày' : 'tháng'}):</span>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                  {priceTierOptions.map((tier) => {
                    const isActive = priceRange === tier.id;
                    return (
                      <button
                        key={tier.id}
                        type="button"
                        onClick={() => {
                          keepDrawerOpenOnFilterInteract();
                          setPriceRange(tier.id);
                        }}
                        className={`p-2 rounded-xl text-xs font-bold text-left flex items-center justify-between border cursor-pointer transition-colors ${
                          isActive
                            ? 'bg-sky-700 text-white border-sky-700'
                            : 'bg-slate-50 hover:bg-slate-100 text-slate-800 border-slate-200'
                        }`}
                      >
                        <span className="truncate">{tier.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Apply / Close button in drawer */}
              <div className="pt-2 flex items-center gap-2">
                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={() => {
                      keepDrawerOpenOnFilterInteract();
                      handleResetFilters();
                    }}
                    className="py-2.5 px-4 rounded-xl text-xs font-bold text-rose-600 bg-rose-50 hover:bg-rose-100 border border-rose-200 cursor-pointer transition-colors"
                  >
                    Đặt lại
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleCloseFilterDrawer}
                  className="flex-1 py-2.5 px-4 rounded-xl text-xs font-black text-white bg-sky-700 hover:bg-sky-800 shadow-md shadow-sky-800/25 cursor-pointer text-center transition-colors"
                >
                  Xem {displayVehicles.length} xe khả dụng
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      </aside>

      {/* Main Container */}
      <div className="max-w-[1440px] mx-auto px-4 sm:px-8 pt-4 sm:pt-6 space-y-5">
        
        {/* Top Booking Widget (Tinh gọn để lưới xe lộ ra sớm hơn) */}
        <div className="space-y-2.5">
          
          {/* Hàng chọn thời gian thuê */}
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="inline-flex items-center p-1 bg-white rounded-xl border border-slate-200/90 shadow-2xs">
              <button
                type="button"
                onClick={() => handleDurationTabChange('day')}
                className={`px-4 sm:px-5 py-2 rounded-lg font-bold text-xs sm:text-sm transition-all cursor-pointer ${
                  durationTab === 'day'
                    ? 'bg-sky-700 text-white shadow-xs'
                    : 'text-slate-700 hover:text-slate-950 hover:bg-slate-50'
                }`}
              >
                {t('duration.day')}
              </button>
              <button
                type="button"
                onClick={() => handleDurationTabChange('month')}
                className={`px-4 sm:px-5 py-2 rounded-lg font-bold text-xs sm:text-sm transition-all cursor-pointer ${
                  durationTab === 'month'
                    ? 'bg-sky-700 text-white shadow-xs'
                    : 'text-slate-700 hover:text-slate-950 hover:bg-slate-50'
                }`}
              >
                {t('duration.month')}
              </button>
            </div>

            {durationTab === 'month' && (
              <div className="text-xs font-bold text-sky-800 bg-sky-50 px-3 py-1.5 rounded-full border border-sky-200 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                <span>{t('duration.month_badge')}</span>
              </div>
            )}
          </div>

          {/* Search Card Container */}
          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-[0_6px_24px_-8px_rgba(15,23,42,0.08)] p-3.5 sm:p-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3.5 items-end">
              
              {/* Field 1: Tỉnh/Thành phố (Col span 3) */}
              <div className="lg:col-span-3 space-y-1.5">
                <label className="text-xs font-semibold text-slate-700 block">
                  {t('search.city')}
                </label>
                <div className="relative">
                  <div className="flex items-center gap-2 px-3.5 py-2 bg-white border border-slate-200/90 rounded-xl focus-within:border-sky-500 focus-within:ring-2 focus-within:ring-sky-500/20 transition-all">
                    <Building2 className="w-4 h-4 text-slate-400 shrink-0" />
                    <select
                      value={selectedCity}
                      onChange={(e) => setSelectedCity(e.target.value)}
                      className="w-full bg-transparent text-sm font-semibold text-slate-800 focus:outline-hidden appearance-none cursor-pointer pr-4"
                    >
                      <option value="Hà Nội">Hà Nội</option>
                      <option value="Đà Nẵng">Đà Nẵng</option>
                      <option value="Nha Trang">Nha Trang</option>
                      <option value="TP. Hồ Chí Minh">TP. Hồ Chí Minh</option>
                      <option value="Phú Quốc">Phú Quốc</option>
                    </select>
                    <ChevronDown className="w-4 h-4 text-slate-400 absolute right-3 pointer-events-none" />
                  </div>
                </div>
              </div>

              {/* Field 2: Ngày nhận xe (Col span 3) */}
              <div className="lg:col-span-3 space-y-1.5">
                <label className="text-xs font-semibold text-slate-700 block">
                  {t('search.pickup_date')}
                </label>
                <div className="grid grid-cols-12 gap-1.5 bg-white border border-slate-200/90 rounded-xl px-2.5 py-1.5 focus-within:border-sky-500 focus-within:ring-2 focus-within:ring-sky-500/20 transition-all">
                  <div className="col-span-7 flex items-center gap-1.5">
                    <input
                      type="date"
                      value={startDateStr}
                      onChange={(e) => handleStartDateChange(e.target.value)}
                      className="w-full text-xs sm:text-sm font-semibold text-slate-800 bg-transparent focus:outline-hidden cursor-pointer"
                    />
                  </div>
                  <div className="col-span-5 flex items-center gap-1 border-l border-slate-200 pl-2">
                    <select
                      value={startTimeStr}
                      onChange={(e) => setStartTimeStr(e.target.value)}
                      className="w-full text-xs sm:text-sm font-semibold text-slate-800 bg-transparent focus:outline-hidden cursor-pointer"
                    >
                      {['07:00', '08:00', '09:00', '10:00', '11:00', '13:00', '14:00', '16:00', '18:00', '20:00'].map((t) => (
                        <option key={t} value={t}>{t}</option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              {/* Field 3: Ngày trả xe (Col span 3) */}
              <div className="lg:col-span-3 space-y-1.5">
                <label className="text-xs font-semibold text-slate-700 block">
                  {t('search.return_date')}
                </label>
                <div className="grid grid-cols-12 gap-1.5 bg-white border border-slate-200/90 rounded-xl px-2.5 py-1.5 focus-within:border-sky-500 focus-within:ring-2 focus-within:ring-sky-500/20 transition-all">
                  <div className="col-span-7 flex items-center gap-1.5">
                    <input
                      type="date"
                      value={endDateStr}
                      onChange={(e) => setEndDateStr(e.target.value)}
                      className="w-full text-xs sm:text-sm font-semibold text-slate-800 bg-transparent focus:outline-hidden cursor-pointer"
                    />
                  </div>
                  <div className="col-span-5 flex items-center gap-1 border-l border-slate-200 pl-2">
                    <select
                      value={endTimeStr}
                      onChange={(e) => setEndTimeStr(e.target.value)}
                      className="w-full text-xs sm:text-sm font-semibold text-slate-800 bg-transparent focus:outline-hidden cursor-pointer"
                    >
                      {['07:00', '08:00', '09:00', '10:00', '11:00', '13:00', '14:00', '16:00', '18:00', '20:00'].map((t) => (
                        <option key={t} value={t}>{t}</option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              {/* Field 4: Nút Tìm kiếm xe (Col span 3) */}
              <div className="lg:col-span-3">
                <button
                  onClick={handleApplySearch}
                  className="w-full min-h-[44px] bg-sky-700 hover:bg-sky-800 active:scale-[0.99] text-white font-bold rounded-xl text-sm sm:text-base flex items-center justify-center gap-2 shadow-md shadow-sky-800/25 transition-all cursor-pointer"
                >
                  <Search className="w-4 h-4" />
                  <span>{t('action.search_cars')}</span>
                </button>
              </div>

            </div>
          </div>
        </div>

        {/* Bộ lọc xe tinh gọn 2 hàng (lộ lưới xe sớm hơn) */}
        <section className="bg-white rounded-2xl border border-slate-200/90 shadow-[0_4px_18px_-6px_rgba(15,23,42,0.06)] p-3.5 sm:p-4 space-y-3">
          
          {/* Hàng 1: Dòng xe + Khoảng giá gọn gàng */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5 touch-pan-x">
              {[
                { id: 'all', label: t('category.all'), icon: Layers },
                { id: 'electric', label: t('category.electric'), icon: Zap, isElectric: true },
                { id: 'car', label: t('category.car'), icon: Fuel },
                { id: 'motorbike', label: t('category.motorbike'), icon: Bike }
              ].map((tab) => {
                const IconComponent = tab.icon;
                const isActive = selectedCategory === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="button"
                    aria-pressed={isActive}
                    onClick={() => setSelectedCategory(tab.id as any)}
                    className={`min-h-[38px] px-3 sm:px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 shrink-0 cursor-pointer select-none active:scale-[0.98] ${
                      isActive
                        ? 'bg-sky-700 text-white shadow-xs'
                        : 'bg-slate-100/90 text-slate-700 hover:bg-slate-200/80 hover:text-slate-900 border border-slate-200/60'
                    }`}
                  >
                    <IconComponent className={`w-3.5 h-3.5 ${tab.isElectric && isActive ? 'text-amber-300' : ''}`} />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5 touch-pan-x">
              {priceTierOptions.map((tier) => {
                const isActive = priceRange === tier.id;
                return (
                  <button
                    key={tier.id}
                    type="button"
                    role="button"
                    aria-pressed={isActive}
                    onClick={() => setPriceRange(tier.id)}
                    className={`min-h-[36px] px-3 py-1 rounded-xl text-xs font-semibold transition-all shrink-0 cursor-pointer select-none active:scale-[0.98] ${
                      isActive
                        ? 'bg-slate-900 text-white shadow-xs font-bold'
                        : 'bg-slate-50 hover:bg-sky-50 text-slate-700 hover:text-sky-900 border border-slate-200/80'
                    }`}
                  >
                    <span>{tier.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Hàng 2: Tìm kiếm nhanh & Sắp xếp giá */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5 pt-2.5 border-t border-slate-100">
            {/* Input tìm kiếm */}
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder={t('filter.search_placeholder', 'Tìm xe VF 3, VF 5, Vios, Vision...')}
                className="w-full min-h-[44px] pl-10 pr-9 py-2 text-xs sm:text-sm font-medium bg-slate-50 border border-slate-200/90 rounded-xl focus:bg-white focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20 focus:outline-hidden transition-all text-slate-900 placeholder:text-slate-500"
              />
              {searchTerm && (
                <button
                  type="button"
                  aria-label={t('filter.clear_search', 'Xóa tìm kiếm')}
                  onClick={() => setSearchTerm('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full bg-slate-200 hover:bg-slate-300 text-slate-600 flex items-center justify-center transition-colors cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Dropdown sắp xếp giá */}
            <div className="sm:w-56 shrink-0">
              <select
                value={priceSort}
                onChange={(e) => setPriceSort(e.target.value as any)}
                aria-label={t('filter.sort_price')}
                className="w-full min-h-[44px] text-xs sm:text-sm font-semibold text-slate-700 bg-slate-50 border border-slate-200/90 rounded-xl px-3.5 py-2 focus:bg-white focus:border-sky-500 focus:outline-hidden cursor-pointer transition-all"
              >
                <option value="default">{t('filter.sort_price')}</option>
                <option value="asc">{t('filter.sort_asc')}</option>
                <option value="desc">{t('filter.sort_desc')}</option>
              </select>
            </div>
          </div>

          {/* Hàng 5: Báo cáo trạng thái bộ lọc đang bật & Nút Đặt lại nhanh */}
          <div className="flex flex-wrap items-center justify-between gap-2.5 pt-3 border-t border-slate-100 text-xs">
            <div className="flex flex-wrap items-center gap-1.5 text-slate-600 font-medium">
              <span className="font-bold text-slate-700">{t('filter.active_filters', 'Đang lọc:')}</span>
              
              {/* Badge danh mục */}
              {selectedCategory !== 'all' && (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-sky-50 text-sky-700 border border-sky-200 font-semibold">
                  {selectedCategory === 'electric' && <Zap className="w-3 h-3 text-sky-600" />}
                  {selectedCategory === 'car' && <Fuel className="w-3 h-3 text-sky-600" />}
                  {selectedCategory === 'motorbike' && <Bike className="w-3 h-3 text-sky-600" />}
                  <span>{selectedCategory === 'electric' ? t('category.electric') : selectedCategory === 'car' ? t('category.car') : t('category.motorbike')}</span>
                  <button
                    type="button"
                    onClick={() => setSelectedCategory('all')}
                    className="hover:text-sky-900 ml-0.5 cursor-pointer"
                    aria-label="Xóa bộ lọc danh mục"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              )}

              {/* Badge khoảng giá */}
              {priceRange !== 'all' && (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 font-semibold">
                  <span>{priceTierOptions.find(t => t.id === priceRange)?.label}</span>
                  <button
                    type="button"
                    onClick={() => setPriceRange('all')}
                    className="hover:text-emerald-900 ml-0.5 cursor-pointer"
                    aria-label="Xóa bộ lọc khoảng giá"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              )}

              {/* Badge từ khóa */}
              {searchTerm.trim() !== '' && (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-50 text-amber-700 border border-amber-200 font-semibold">
                  <span>"{searchTerm}"</span>
                  <button
                    type="button"
                    onClick={() => setSearchTerm('')}
                    className="hover:text-amber-900 ml-0.5 cursor-pointer"
                    aria-label="Xóa bộ lọc từ khóa"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </span>
              )}

              {/* Badge sắp xếp */}
              {priceSort !== 'default' && (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-700 border border-indigo-200 font-semibold">
                  <span>{priceSort === 'asc' ? t('filter.sort_asc') : t('filter.sort_desc')}</span>
                  <button
                    type="button"
                    onClick={() => setPriceSort('default')}
                    className="hover:text-indigo-900 ml-0.5 cursor-pointer"
                    aria-label="Xóa bộ lọc sắp xếp"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              )}

              {!hasActiveFilters && (
                <span className="text-slate-600 font-medium">Mặc định (Tất cả xe)</span>
              )}
            </div>

            <div className="flex items-center gap-3">
              <span className="text-xs font-bold text-sky-700 bg-sky-50 px-2.5 py-1 rounded-lg border border-sky-100">
                {displayVehicles.length} {t('filter.vehicles_found', 'xe phù hợp')}
              </span>

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-slate-600 hover:text-rose-600 hover:bg-rose-50 border border-slate-200 hover:border-rose-200 transition-colors font-medium cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>{t('filter.reset_all', 'Đặt lại')}</span>
                </button>
              )}
            </div>
          </div>

        </section>

        {/* Skeleton Shimmer khi đang tải dữ liệu hoặc Empty state nếu không có xe khả dụng */}
        {displayVehicles.length === 0 && isSyncing && vehicles.length === 0 && (
          <div
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5"
            aria-busy="true"
            aria-label="Đang tải danh sách xe"
          >
            {Array.from({ length: 8 }).map((_, idx) => (
              <VehicleCardSkeleton key={idx} />
            ))}
          </div>
        )}

        {displayVehicles.length === 0 && !(isSyncing && vehicles.length === 0) && (
          !isBackendConnected && vehicles.length === 0 ? (
            <div className="py-14 px-4 text-center bg-white rounded-3xl border border-rose-100 shadow-xs space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto">
                <AlertCircle className="w-6 h-6" />
              </div>
              <p className="text-sm font-bold text-rose-600">
                Không thể kết nối với máy chủ, vui lòng thử lại sau
              </p>
              <button
                type="button"
                onClick={() => refreshData()}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold cursor-pointer transition-colors"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Thử kết nối lại</span>
              </button>
            </div>
          ) : (
            <div className="py-14 px-4 text-center bg-white rounded-3xl border border-slate-200/85 shadow-xs space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-sky-50 text-sky-600 flex items-center justify-center mx-auto">
                <SearchX className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <h3 className="text-base font-black text-slate-900">
                  Không tìm thấy xe khả dụng phù hợp
                </h3>
                <p className="text-xs sm:text-sm text-slate-500 max-w-md mx-auto">
                  {hasActiveFilters
                    ? 'Hiện chưa có mẫu xe nào khớp với bộ lọc bạn đang chọn. Hãy thử điều chỉnh tiêu chí hoặc đặt lại bộ lọc.'
                    : 'Hiện chưa có mẫu xe khả dụng trong danh mục này.'}
                </p>
              </div>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-sky-700 hover:bg-sky-800 text-white text-xs sm:text-sm font-bold cursor-pointer transition-colors shadow-xs active:scale-95"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Đặt lại bộ lọc</span>
                </button>
              )}
            </div>
          )
        )}

        {/* Danh sách xe khả dụng */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
          {displayVehicles.map((v) => {
            const priceInfo = getVehiclePrice(v);
            const transV = translateVehicle(v);
            const isCompared = compareIds.includes(v.id);

            return (
              <div
                key={v.id}
                onClick={() => handleOpenVehicleDetail(v)}
                className={`bg-white rounded-2xl border shadow-[0_6px_20px_-8px_rgba(15,23,42,0.08)] hover:shadow-[0_18px_36px_-12px_rgba(2,132,199,0.2)] hover:-translate-y-1 transition-all duration-200 overflow-hidden flex flex-col justify-between group cursor-pointer relative min-w-0 ${
                  isCompared ? 'border-sky-500 ring-2 ring-sky-500/20' : 'border-slate-200/85 hover:border-sky-300'
                }`}
              >
                <div className="min-w-0">
                  {/* Photo area tinh gọn: tối đa 1 nhãn góc trái + nút chọn So sánh góc phải */}
                  <div
                    onClick={() => handleOpenVehicleDetail(v)}
                    className="relative h-40 sm:h-44 bg-gradient-to-b from-sky-50/40 via-slate-50/70 to-slate-50 overflow-hidden flex items-center justify-center p-2.5 sm:p-3 cursor-pointer"
                  >
                    {/* 1 Badge gọn góc trên trái */}
                    <div className="absolute top-2.5 left-2.5 z-10 max-w-[56%] truncate">
                      {priceInfo.discountBadge ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black bg-rose-600 text-white shadow-xs">
                          <Sparkles className="w-3 h-3 text-amber-200 shrink-0" />
                          <span className="truncate">{priceInfo.discountBadge}</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-slate-900/85 text-white backdrop-blur-xs">
                          <span className="truncate">{transV.category}</span>
                        </span>
                      )}
                    </div>

                    {/* Nút chọn so sánh nhanh 2–3 xe góc trên phải */}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleCompareVehicle(v.id);
                      }}
                      aria-pressed={isCompared}
                      title={isCompared ? 'Bỏ khỏi danh sách so sánh' : 'Thêm vào so sánh nhanh (tối đa 3 xe)'}
                      className={`absolute top-2.5 right-2.5 z-10 px-2.5 py-1 rounded-full text-[10px] font-bold flex items-center gap-1 transition-all cursor-pointer border backdrop-blur-xs ${
                        isCompared
                          ? 'bg-sky-700 text-white border-sky-700 shadow-xs'
                          : 'bg-white/90 text-slate-700 border-slate-200/90 hover:border-sky-400 hover:text-sky-800'
                      }`}
                    >
                      {isCompared ? <Check className="w-3 h-3 stroke-[3]" /> : <Scale className="w-3 h-3" />}
                      <span>{isCompared ? 'Đã chọn' : 'So sánh'}</span>
                    </button>

                    {/* Car Image with Skeleton & fallback */}
                    <VehicleImageWithSkeleton
                      src={v.image}
                      alt={v.name}
                      type={v.type}
                      className="w-full h-full object-contain filter drop-shadow-[0_8px_16px_rgba(0,0,0,0.12)] group-hover:scale-105 transition-transform duration-300"
                    />
                  </div>

                  {/* Vehicle Name & Category */}
                  <div className="px-3.5 pt-3 pb-0.5">
                    <div className="min-w-0">
                      <h3
                        onClick={() => handleOpenVehicleDetail(v)}
                        title={v.name}
                        className="text-sm sm:text-base font-black text-slate-900 group-hover:text-sky-600 transition-colors truncate block cursor-pointer"
                      >
                        {v.name}
                      </h3>
                      <span className="text-[11px] text-slate-500 font-semibold block mt-0.5 truncate">
                        {transV.category || (v.type === 'motorbike' ? 'Xe máy du lịch' : 'Ô tô du lịch tự lái')}
                      </span>
                    </div>
                  </div>

                  {/* Tối ưu 4 thông số cốt lõi (Số chỗ, Hộp số, Nhiên liệu, Đời xe) dưới dạng icon + text ngắn */}
                  <div className="px-3.5 py-1.5">
                    <div className="bg-slate-50/90 rounded-xl p-2 border border-slate-300 grid grid-cols-2 gap-1.5 text-slate-700">
                      
                      {/* Metric 1: Số chỗ ngồi */}
                      <div className="flex items-center gap-1.5 min-w-0" title={`Số chỗ: ${v.type === 'motorbike' ? '2 chỗ' : `${v.seats || 5} chỗ`}`}>
                        <div className="w-6 h-6 rounded-md bg-sky-50 text-sky-700 flex items-center justify-center shrink-0 border border-sky-100">
                          <Users className="w-3 h-3" />
                        </div>
                        <span className="truncate font-bold text-slate-800 text-[10px] sm:text-[11px]">
                          {v.type === 'motorbike' ? '2 chỗ' : `${v.seats || 5} chỗ`}
                        </span>
                      </div>

                      {/* Metric 2: Hộp số tự động / Số sàn */}
                      <div className="flex items-center gap-1.5 min-w-0" title={`Hộp số: ${transV.transmission?.includes('Số sàn') || transV.transmission?.includes('Manual') ? 'Số sàn' : 'Tự động'}`}>
                        <div className="w-6 h-6 rounded-md bg-sky-50 text-sky-700 flex items-center justify-center shrink-0 border border-sky-100">
                          <Gauge className="w-3 h-3" />
                        </div>
                        <span className="truncate font-bold text-slate-800 text-[10px] sm:text-[11px]">
                          {transV.transmission?.includes('Số sàn') || transV.transmission?.includes('Manual') ? 'Số sàn' : 'Tự động'}
                        </span>
                      </div>

                      {/* Metric 3: Nhiên liệu */}
                      <div className="flex items-center gap-1.5 min-w-0" title={`Nhiên liệu: ${isElectricVehicle(v) ? 'Xe điện' : ((v.fuelType as string) === 'diesel' ? 'Dầu' : 'Xăng')}`}>
                        <div className={`w-6 h-6 rounded-md flex items-center justify-center shrink-0 border ${
                          isElectricVehicle(v) ? 'bg-amber-50 text-amber-600 border-amber-200' : 'bg-sky-50 text-sky-700 border-sky-100'
                        }`}>
                          {isElectricVehicle(v) ? <Zap className="w-3 h-3" /> : <Fuel className="w-3 h-3" />}
                        </div>
                        <span className="truncate font-bold text-slate-800 text-[10px] sm:text-[11px]">
                          {isElectricVehicle(v) ? 'Xe điện' : ((v.fuelType as string) === 'diesel' ? 'Dầu' : 'Xăng')}
                        </span>
                      </div>

                      {/* Metric 4: Năm sản xuất */}
                      <div className="flex items-center gap-1.5 min-w-0" title={`Đời xe: ${v.year || 2024}`}>
                        <div className="w-6 h-6 rounded-md bg-sky-50 text-sky-700 flex items-center justify-center shrink-0 border border-sky-100">
                          <Calendar className="w-3 h-3" />
                        </div>
                        <span className="truncate font-bold text-slate-800 text-[10px] sm:text-[11px]">
                          Đời {v.year || 2024}
                        </span>
                      </div>

                    </div>
                  </div>

                </div>

                {/* Khu vực giá & nút bấm: Tách biệt 2 nút chuẩn ngón tay cái */}
                <div className="p-3.5 pt-2 border-t border-slate-200 mt-1 space-y-2.5">
                  
                  {/* Hiển thị giá to rõ & Cam kết 0đ phụ phí ẩn */}
                  <div className="flex items-end justify-between gap-2">
                    <div>
                      <span className="text-[10px] text-slate-400 font-semibold block leading-tight">
                        Giá niêm yết
                      </span>
                      <div className="flex items-baseline gap-1 mt-0.5">
                        <span className="text-xl sm:text-2xl font-black text-slate-900 font-mono tracking-tight tabular-nums">
                          {priceInfo.formatted}
                        </span>
                        <span className="text-xs font-bold text-sky-700">
                          {priceInfo.unit}
                        </span>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200/80">
                        <ShieldCheck className="w-3 h-3 text-emerald-600 shrink-0" />
                        <span>0đ phụ phí ẩn</span>
                      </span>
                    </div>
                  </div>

                  {/* 2 nút bấm gọn gàng */}
                  <div className="flex items-center gap-2">
                    {/* Nút 1: Chi tiết (viền sắc nét) */}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleOpenVehicleDetail(v);
                      }}
                      className="min-h-[38px] px-2.5 py-1.5 rounded-xl border-2 border-sky-300 text-sky-800 hover:text-sky-950 hover:bg-sky-50/80 hover:border-sky-400 active:scale-95 text-xs font-bold transition-all flex items-center justify-center gap-1 cursor-pointer shrink-0"
                    >
                      <Info className="w-3.5 h-3.5 text-sky-600" />
                      <span>Chi tiết</span>
                    </button>

                    {/* Nút 2: Đặt giữ xe (Gradient xanh biển nổi bật) */}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleBookNowFromModal(v);
                      }}
                      className="btn-sheen flex-1 min-h-[38px] px-3 py-1.5 bg-gradient-to-r from-sky-600 via-sky-700 to-cyan-600 hover:from-sky-700 hover:to-cyan-700 active:scale-[0.98] text-white font-black rounded-xl shadow-sm hover:shadow-md shadow-sky-600/25 transition-all text-xs flex items-center justify-center gap-1.5 cursor-pointer group/btn"
                    >
                      <span>Đặt giữ xe</span>
                      <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover/btn:translate-x-1" />
                    </button>
                  </div>

                </div>
              </div>
            );
          })}
        </div>

      </div>

      {/* Khay so sánh nhanh 2–3 xe nổi ở đáy màn hình */}
      <AnimatePresence>
        {compareIds.length > 0 && (
          <motion.div
            key="quick-compare-bar"
            initial={{ opacity: 0, y: 28 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 28 }}
            transition={{ type: 'spring', stiffness: 380, damping: 30 }}
            className="fixed bottom-20 sm:bottom-5 left-1/2 -translate-x-1/2 z-40 w-[calc(100%-1.5rem)] max-w-2xl bg-slate-900/95 backdrop-blur-xl text-white rounded-2xl border border-slate-700/80 shadow-[0_18px_48px_rgba(15,23,42,0.45)] p-3 sm:px-4 flex flex-wrap items-center justify-between gap-3"
          >
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar min-w-0 flex-1">
              {compareIds.map((id) => {
                const item = vehicles.find((x) => x.id === id);
                if (!item) return null;
                return (
                  <div
                    key={id}
                    className="flex items-center gap-1.5 bg-white/10 border border-white/15 rounded-xl pl-1.5 pr-2 py-1 shrink-0"
                  >
                    <img src={item.image} alt={item.name} className="w-8 h-6 object-contain rounded bg-white/90 p-0.5" />
                    <span className="text-[11px] font-bold max-w-[96px] truncate">{item.name}</span>
                    <button
                      type="button"
                      onClick={() => toggleCompareVehicle(id)}
                      aria-label={`Bỏ ${item.name}`}
                      className="text-slate-300 hover:text-white cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setCompareIds([])}
                className="px-2.5 py-2 rounded-xl text-xs font-bold text-slate-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
              >
                Xóa
              </button>
              <button
                type="button"
                disabled={compareIds.length < 2}
                onClick={() => setIsCompareModalOpen(true)}
                className="btn-sheen px-4 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 disabled:bg-slate-700 disabled:text-slate-400 text-white text-xs font-black flex items-center gap-1.5 transition-all cursor-pointer disabled:cursor-not-allowed"
              >
                <Scale className="w-3.5 h-3.5" />
                <span>{compareIds.length < 2 ? 'Chọn thêm 1 xe' : `So sánh (${compareIds.length})`}</span>
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Modal So sánh nhanh 2–3 xe cạnh nhau */}
      <AnimatePresence>
        {isCompareModalOpen && compareIds.length >= 2 && (
          <motion.div
            key="compare-vehicles-modal"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={() => setIsCompareModalOpen(false)}
            className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-md flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 18 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 10 }}
              transition={{ type: 'spring', stiffness: 360, damping: 28 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-white rounded-3xl border border-slate-200 shadow-2xl w-full max-w-4xl max-h-[88vh] flex flex-col overflow-hidden"
            >
              <div className="px-5 sm:px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-sky-50 text-sky-700 flex items-center justify-center border border-sky-200">
                    <Scale className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-base font-black text-slate-900">So sánh nhanh các dòng xe</h3>
                    <p className="text-xs text-slate-500">Đối chiếu giá niêm yết, thông số và chọn đặt ngay</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setIsCompareModalOpen(false)}
                  aria-label="Đóng bảng so sánh"
                  className="w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-4 sm:p-6 overflow-auto flex-1">
                <div className={`grid gap-4 ${compareIds.length === 2 ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1 sm:grid-cols-3'}`}>
                  {compareIds.map((id) => {
                    const item = vehicles.find((x) => x.id === id);
                    if (!item) return null;
                    const pInfo = getVehiclePrice(item);
                    const tInfo = translateVehicle(item);
                    const deposit = item.type === 'motorbike' ? 500000 : 1000000;
                    return (
                      <div key={id} className="rounded-2xl border border-slate-200/90 bg-slate-50/50 p-4 flex flex-col justify-between gap-4">
                        <div className="space-y-3">
                          <div
                            onClick={() => {
                              setIsCompareModalOpen(false);
                              handleOpenVehicleDetail(item);
                            }}
                            className="h-32 bg-white rounded-xl border border-slate-100 hover:border-sky-300 p-2 flex items-center justify-center cursor-pointer transition-colors"
                          >
                            <img src={item.image} alt={item.name} className="max-h-full max-w-full object-contain" />
                          </div>
                          <div>
                            <h4
                              onClick={() => {
                                setIsCompareModalOpen(false);
                                handleOpenVehicleDetail(item);
                              }}
                              className="font-black text-base text-slate-900 hover:text-sky-700 truncate cursor-pointer transition-colors"
                            >
                              {item.name}
                            </h4>
                            <p className="text-xs text-slate-500 font-medium">{tInfo.category}</p>
                          </div>
                          <div className="pt-2 border-t border-slate-200/80">
                            <span className="text-[11px] font-semibold text-slate-500 block">Giá niêm yết</span>
                            <span className="text-xl font-black text-sky-700 font-mono tabular-nums">
                              {pInfo.formatted} <span className="text-xs font-bold">{pInfo.unit}</span>
                            </span>
                          </div>
                          <dl className="divide-y divide-slate-200/70 text-xs">
                            <div className="py-2 flex justify-between gap-2">
                              <dt className="text-slate-500">Cọc giữ chỗ</dt>
                              <dd className="font-bold text-slate-900 font-mono tabular-nums">{deposit.toLocaleString('vi-VN')} đ</dd>
                            </div>
                            <div className="py-2 flex justify-between gap-2">
                              <dt className="text-slate-500">Số chỗ</dt>
                              <dd className="font-bold text-slate-900">{item.type === 'motorbike' ? '2 chỗ' : `${item.seats || 5} chỗ`}</dd>
                            </div>
                            <div className="py-2 flex justify-between gap-2">
                              <dt className="text-slate-500">Hộp số</dt>
                              <dd className="font-bold text-slate-900">{tInfo.transmission}</dd>
                            </div>
                            <div className="py-2 flex justify-between gap-2">
                              <dt className="text-slate-500">Nhiên liệu</dt>
                              <dd className="font-bold text-slate-900">
                                {isElectricVehicle(item) ? 'Xe điện' : ((item.fuelType as string) === 'diesel' ? 'Dầu' : 'Xăng')}
                              </dd>
                            </div>
                            <div className="py-2 flex justify-between gap-2">
                              <dt className="text-slate-500">Đời xe</dt>
                              <dd className="font-bold text-slate-900">{item.year || 2024}</dd>
                            </div>
                          </dl>
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setIsCompareModalOpen(false);
                              handleOpenVehicleDetail(item);
                            }}
                            className="py-2.5 px-3 rounded-xl border-2 border-sky-300 text-sky-800 hover:bg-sky-50 text-xs font-bold flex items-center justify-center gap-1 cursor-pointer transition-colors shrink-0"
                          >
                            <Info className="w-3.5 h-3.5 text-sky-600" />
                            <span>Chi tiết</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setIsCompareModalOpen(false);
                              handleBookNowFromModal(item);
                            }}
                            className="btn-sheen flex-1 py-2.5 px-4 rounded-xl bg-sky-700 hover:bg-sky-800 text-white text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer transition-all"
                          >
                            <span>Đặt xe này</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

