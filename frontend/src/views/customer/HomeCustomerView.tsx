import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useApp } from '../../context/AppContext';
import { Vehicle } from '../../types';
import { HeroBannerSlider } from '../../components/customer/HeroBannerSlider';
import { VehicleDetailModal } from '../../components/customer/VehicleDetailModal';
import { VehicleImageWithSkeleton } from './VehiclesCustomerView';
import { VehicleCardSkeletonGrid } from '../../components/common/SkeletonLoaders';
import {
  Car,
  Bike,
  Search,
  Calendar,
  Clock,
  ShieldCheck,
  Sparkles,
  CheckCircle2,
  PhoneCall,
  QrCode,
  Key,
  FileText,
  ArrowRight,
  HelpCircle,
  ChevronDown,
  AlertCircle,
  RefreshCw,
  Layers,
  Zap,
  Compass,
  MapPin
} from 'lucide-react';
import { formatVND } from '../../utils/formatters';
import nhaTrangCoastalBay from '../../assets/images/nha_trang_coastal_bay.jpg';
import nhatrangCoastalRoad from '../../assets/images/nhatrang_coastal_road.jpg';
import nhatrangCurveBg from '../../assets/images/nhatrang_curve_bg.jpg';
import carInteriorClean from '../../assets/images/car_interior_clean.jpg';
import carRearTrunk from '../../assets/images/car_rear_trunk.jpg';
import carViosShadow from '../../assets/images/car_vios_realistic_shadow.png';
import scooterAirBladeShadow from '../../assets/images/scooter_airblade_realistic_shadow.png';

export const HomeCustomerView: React.FC = () => {
  const {
    vehicles,
    setCustomerTab,
    settings,
    t,
    translateVehicle,
    customerSearchCriteria,
    setCustomerSearchCriteria,
    createOnlineBooking,
    isBackendConnected,
    isSyncing,
    refreshData
  } = useApp();

  // State mở Modal chi tiết và đặt xe cho đúng chiếc xe vừa bấm ở trang chủ
  const [selectedVehicleForModal, setSelectedVehicleForModal] = useState<Vehicle | null>(null);

  // Bộ lọc tìm kiếm nhanh gắn tiếp giáp chân trang bìa
  const [selectedVehicleType, setSelectedVehicleType] = useState<'all' | 'car' | 'scooter'>(
    (customerSearchCriteria?.vehicleType as any) || 'all'
  );
  const [startDate, setStartDate] = useState(customerSearchCriteria?.startDate || '');
  const [endDate, setEndDate] = useState(customerSearchCriteria?.endDate || '');

  // Trạng thái hiển thị thanh tìm kiếm: Khi ở đầu trang thì ẩn đi, khi kéo xuống mới hiện lên với animation
  const [isSearchVisible, setIsSearchVisible] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      const scrollY = window.scrollY || document.documentElement.scrollTop;
      setIsSearchVisible(scrollY > 60);
    };
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Accordion FAQ state
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);

  // Bộ lọc nhanh ngay trên khu vực Xe nổi bật ở Trang chủ
  const [featuredFilter, setFeaturedFilter] = useState<'all' | 'car' | 'electric' | 'motorbike'>('all');

  const isElectricCar = (v: typeof vehicles[number]) =>
    v.fuelType === 'electric' ||
    v.name.toLowerCase().includes('vf') ||
    v.name.toLowerCase().includes('vinfast') ||
    v.category.toLowerCase().includes('điện');

  const featuredVehicles = vehicles
    .filter((v) => {
      if (featuredFilter === 'electric') return isElectricCar(v);
      if (featuredFilter === 'car') return v.type === 'car' && !isElectricCar(v);
      if (featuredFilter === 'motorbike') return v.type === 'motorbike';
      return true;
    })
    .slice(0, 4);

  // 3 Cung đường tự lái gợi ý đặc trưng tại Nha Trang
  const coastalRoutes = [
    {
      id: 'luong-son',
      title: 'Đèo Lương Sơn & Bãi Tiên',
      distance: '18 km · 35 phút',
      desc: 'Cung đường ôm cua sát vách núi và vịnh biển, lý tưởng đón bình minh và dừng chụp ảnh toàn cảnh Nha Trang.',
      suggestedVehicle: 'Gợi ý: Xe máy tay ga / Mazda 3',
      vehicleType: 'scooter' as const,
      image: nhatrangCurveBg
    },
    {
      id: 'bai-dai',
      title: 'Bãi Dài & Bán Đảo Cam Ranh',
      distance: '32 km · 45 phút',
      desc: 'Đại lộ ven biển rộng thoáng nối trung tâm phố biển với các khu nghỉ dưỡng Bãi Dài và Sân bay Cam Ranh.',
      suggestedVehicle: 'Gợi ý: Ô tô 5–7 chỗ / VinFast VF8',
      vehicleType: 'car' as const,
      image: nhatrangCoastalRoad
    },
    {
      id: 'vinh-hy',
      title: 'Vịnh Vĩnh Hy & Hang Rái',
      distance: '95 km · Trong ngày',
      desc: 'Một trong những cung đường ven biển đẹp nhất miền Trung, kết hợp vườn nho, Hang Rái và vịnh nước trong xanh.',
      suggestedVehicle: 'Gợi ý: Ô tô tự lái 5–7 chỗ',
      vehicleType: 'car' as const,
      image: nhaTrangCoastalBay
    }
  ];

  // Trạng thái kiểm tra lỗi nhập ngày giờ (tránh dùng alert gây gián đoạn trải nghiệm)
  const [dateError, setDateError] = useState<string | null>(null);


  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (startDate && endDate && new Date(endDate) <= new Date(startDate)) {
      setDateError(t('error.invalid_date_range', 'Ngày & Giờ trả xe phải sau ngày & giờ nhận xe ít nhất 1 tiếng!'));
      return;
    }
    setDateError(null);

    setCustomerSearchCriteria({
      startDate,
      endDate,
      pickupLocation: t('home.loc_office', 'Văn phòng Showroom (25 Lê Lợi, TP. Nha Trang)'),
      vehicleType: selectedVehicleType,
    });
    setCustomerTab('vehicles');
  };

  // Mở trực tiếp bảng chi tiết & đặt cọc của đúng chiếc xe được chọn (không nhảy sang danh sách xe)
  const handleSelectVehicle = (vehicle: Vehicle) => {
    if (startDate && endDate && new Date(endDate) > new Date(startDate)) {
      setCustomerSearchCriteria({
        ...customerSearchCriteria,
        startDate,
        endDate
      });
    }
    setSelectedVehicleForModal(vehicle);
  };

  // Tạo đơn giữ chỗ trực tuyến khi bấm "Tiến hành đặt cọc ngay" trong Modal chi tiết xe
  const handleBookNowFromModal = (v: Vehicle) => {
    setSelectedVehicleForModal(null);

    const pad = (n: number) => String(n).padStart(2, '0');
    const formatLocalIso = (d: Date) =>
      `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}:00`;
    const normalizeIso = (val: string) => (val.length === 16 ? `${val}:00` : val);

    const fallbackStartDate = new Date(Date.now() + 24 * 60 * 60 * 1000);
    fallbackStartDate.setHours(9, 0, 0, 0);
    const fallbackEndDate = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000);
    fallbackEndDate.setHours(18, 0, 0, 0);

    const rawStart = startDate || customerSearchCriteria?.startDate || formatLocalIso(fallbackStartDate);
    const rawEnd = endDate || customerSearchCriteria?.endDate || formatLocalIso(fallbackEndDate);

    const startIso = normalizeIso(rawStart);
    let endIso = normalizeIso(rawEnd);

    const startDt = new Date(startIso);
    let endDt = new Date(endIso);
    if (isNaN(endDt.getTime()) || endDt <= startDt) {
      endDt = new Date(startDt.getTime() + 48 * 60 * 60 * 1000);
      endIso = formatLocalIso(endDt);
    }

    const diffHours = Math.max(1, Math.round((endDt.getTime() - startDt.getTime()) / (1000 * 60 * 60)));
    const diffDays = Math.max(1, Math.ceil(diffHours / 24));

    const rate = v.dailyPrice;
    const rentalFee = rate * diffDays;
    const deliveryFee = 0;
    const totalEstimatedAmount = rentalFee + deliveryFee;
    const bookingDepositRequired = Math.round(totalEstimatedAmount * 0.2);
    const remainingAmountDue = totalEstimatedAmount - bookingDepositRequired;
    const securityDepositOnPickup = v.type === 'car' ? 10000000 : 3000000;
    const pickupLocation =
      customerSearchCriteria?.pickupLocation ||
      t('home.loc_office', 'Văn phòng Showroom (25 Lê Lợi, TP. Nha Trang)');

    setCustomerSearchCriteria({
      ...customerSearchCriteria,
      startDate: startIso,
      endDate: endIso,
      pickupLocation
    });

    createOnlineBooking({
      vehicleId: v.id,
      customerName: '',
      customerPhone: '',
      customerEmail: '',
      pickupLocation,
      startDate: startIso,
      endDate: endIso,
      pricingType: 'daily',
      units: diffDays,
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

  const qualityStandards = [
    {
      step: '01',
      title: t('home.std_1_title'),
      desc: t('home.std_1_desc')
    },
    {
      step: '02',
      title: t('home.std_2_title'),
      desc: t('home.std_2_desc')
    },
    {
      step: '03',
      title: t('home.std_3_title'),
      desc: t('home.std_3_desc')
    },
    {
      step: '04',
      title: t('home.std_4_title'),
      desc: t('home.std_4_desc')
    }
  ];

  const faqs = [
    {
      q: t('home.faq_q1'),
      a: t('home.faq_a1')
    },
    {
      q: t('home.faq_q2'),
      a: t('home.faq_a2')
    },
    {
      q: t('home.faq_q3'),
      a: t('home.faq_a3')
    }
  ];

  return (
    <div className="bg-slate-50 min-h-screen selection:bg-sky-500 selection:text-white">
      {/* 1. TRANG BÌA VỪA VẶN MÀN HÌNH (100dvh FULL VIEWPORT COVER) */}
      <HeroBannerSlider onExploreClick={() => setCustomerTab('vehicles')} />

      {/* 2. KHUNG TÌM KIẾM NẰM TIẾP GIÁP CHÂN TRANG BÌA (FLOATING ISLAND / GLASSMORPHISM BIỂN NHA TRANG) */}
      <div
        id="home-search-layer"
        className={`max-w-[1440px] mx-auto px-4 sm:px-8 relative z-30 -mt-6 sm:-mt-10 lg:-mt-16 transition-all duration-500 ease-out transform ${
          isSearchVisible
            ? 'opacity-100 translate-y-0 pointer-events-auto scale-100'
            : 'opacity-100 translate-y-0 pointer-events-auto scale-100 lg:opacity-0 lg:translate-y-8 lg:pointer-events-none lg:scale-[0.98]'
        }`}
      >
        <div className="relative bg-white/95 backdrop-blur-xl rounded-3xl p-5 sm:p-7 text-slate-900 shadow-[0_24px_60px_-15px_rgba(15,23,42,0.16),0_4px_16px_rgba(2,132,199,0.08)] border border-slate-200/80 transition-all overflow-hidden">
          <form onSubmit={handleSearchSubmit} className="space-y-4 sm:space-y-5">
            {/* Header: Title with Live Ping Dot + Segmented Vehicle Chips */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3.5 border-b border-slate-200/80">
              <div className="flex items-center gap-2.5">
                <span className="relative flex h-3 w-3 shrink-0">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-sky-400 opacity-75" />
                  <span className="relative inline-flex rounded-full h-3 w-3 bg-sky-600 shadow-xs" />
                </span>
                <h2 className="text-xs sm:text-sm font-black uppercase tracking-wider text-slate-900">
                  {t('home.search_title')}
                </h2>
              </div>

              {/* Tùy chọn phân loại nhanh chuẩn WCAG: Tất cả / Ô tô / Xe máy (Sliding Pill) */}
              <div className="grid grid-cols-3 w-full sm:inline-flex sm:w-auto p-1 rounded-2xl bg-sky-50/80 border border-sky-200/80 text-xs font-bold gap-1 shadow-inner">
                {(
                  [
                    { id: 'all' as const, label: t('filter.all', 'Tất cả xe'), icon: Sparkles },
                    { id: 'car' as const, label: t('filter.car', 'Ô tô'), icon: Car },
                    { id: 'scooter' as const, label: t('filter.scooter', 'Xe máy'), icon: Bike }
                  ]
                ).map((opt) => {
                  const Icon = opt.icon;
                  const isActive = selectedVehicleType === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setSelectedVehicleType(opt.id)}
                      className={`relative min-h-[44px] px-2 sm:px-3.5 py-2 rounded-xl transition-colors cursor-pointer flex items-center justify-center gap-1.5 whitespace-nowrap ${
                        isActive
                          ? 'text-white font-black'
                          : 'text-slate-700 hover:text-sky-800 hover:bg-white/60'
                      }`}
                    >
                      {isActive && (
                        <motion.span
                          layoutId="home-vehicle-type-pill"
                          transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                          className="absolute inset-0 rounded-xl bg-gradient-to-r from-sky-700 to-sky-600 shadow-xs"
                        />
                      )}
                      <Icon className="w-3.5 h-3.5 shrink-0 relative z-10" />
                      <span className="relative z-10">{opt.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Hiển thị lỗi ngày giờ nếu có */}
            {dateError && (
              <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-xs font-bold flex items-center gap-2 animate-in fade-in">
                <HelpCircle className="w-4 h-4 text-amber-600 shrink-0" />
                <span>{dateError}</span>
              </div>
            )}

            {/* Main Form Fields Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5 lg:gap-4 items-end">
              {/* Field 1: Pickup Date & Time */}
              <div className="space-y-1.5">
                <label htmlFor="search-pickup-datetime" className="font-bold text-slate-800 flex items-center gap-1.5 cursor-pointer text-xs">
                  <Calendar className="w-4 h-4 text-sky-600 shrink-0" />
                  <span>{t('home.pickup_datetime')}</span>
                </label>
                <input
                  id="search-pickup-datetime"
                  aria-label={t('home.pickup_datetime')}
                  type="datetime-local"
                  required
                  value={startDate}
                  onChange={(e) => {
                    setStartDate(e.target.value);
                    if (dateError) setDateError(null);
                  }}
                  className="w-full px-3.5 py-3 min-h-[48px] bg-slate-50/80 hover:bg-white focus:bg-white border border-slate-300 focus:border-sky-600 focus:ring-4 focus:ring-sky-500/15 rounded-xl focus:outline-hidden font-bold text-slate-900 text-xs shadow-2xs transition-all cursor-pointer"
                />
              </div>

              {/* Field 2: Return Date & Time */}
              <div className="space-y-1.5">
                <label htmlFor="search-return-datetime" className="font-bold text-slate-800 flex items-center gap-1.5 cursor-pointer text-xs">
                  <Clock className="w-4 h-4 text-sky-600 shrink-0" />
                  <span>{t('home.return_datetime')}</span>
                </label>
                <input
                  id="search-return-datetime"
                  aria-label={t('home.return_datetime')}
                  type="datetime-local"
                  required
                  value={endDate}
                  onChange={(e) => {
                    setEndDate(e.target.value);
                    if (dateError) setDateError(null);
                  }}
                  className="w-full px-3.5 py-3 min-h-[48px] bg-slate-50/80 hover:bg-white focus:bg-white border border-slate-300 focus:border-sky-600 focus:ring-4 focus:ring-sky-500/15 rounded-xl focus:outline-hidden font-bold text-slate-900 text-xs shadow-2xs transition-all cursor-pointer"
                />
              </div>

              {/* Field 3: Search CTA Button */}
              <div className="md:col-span-2 lg:col-span-1">
                <button
                  type="submit"
                  aria-label={t('home.btn_search')}
                  className="btn-sheen w-full py-3.5 px-6 min-h-[48px] bg-gradient-to-r from-sky-600 via-sky-700 to-cyan-600 hover:from-sky-700 hover:to-cyan-700 active:scale-[0.98] text-white font-black rounded-xl shadow-lg shadow-sky-600/30 hover:shadow-xl hover:shadow-sky-600/40 transition-all flex items-center justify-center gap-2 text-xs sm:text-sm tracking-wide cursor-pointer group"
                >
                  <Search className="w-4 h-4 stroke-[2.5] group-hover:scale-110 transition-transform" />
                  <span>{t('home.btn_search')}</span>
                  <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                </button>
              </div>
            </div>
          </form>
        </div>
      </div>

      {/* CÁC LAYER NỘI DUNG XUẤT HIỆN KHI KÉO XUỐNG */}
      <div className="space-y-16 sm:space-y-24 pt-16 sm:pt-20 pb-24">

      {/* 3. BỘ SƯU TẬP XE TIÊU BIỂU */}
      <section className="max-w-[1440px] mx-auto px-4 sm:px-8 space-y-8">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          className="space-y-5 pb-4 border-b border-slate-200/90"
        >
          <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
            <div className="space-y-1.5">
              <h2 className="text-2xl sm:text-3xl lg:text-4xl font-black text-slate-900 tracking-tight">
                {t('home.featured_title')}
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 font-medium">
                Xe đời mới 2023 - 2025, khử khuẩn sạch sẽ và bảo dưỡng định kỳ trước từng chuyến lăn bánh
              </p>
            </div>
            <button
              type="button"
              onClick={() => setCustomerTab('vehicles')}
              aria-label={`${t('home.view_all_prefix')} ${vehicles.length > 0 ? `${vehicles.length} ` : ''}${t('home.view_all_suffix')}`}
              className="btn-sheen group inline-flex items-center gap-2 text-xs font-black text-white bg-slate-900 hover:bg-sky-700 active:scale-95 cursor-pointer px-5 py-3 min-h-[44px] rounded-full shadow-md hover:shadow-lg transition-all shrink-0 self-start sm:self-auto"
            >
              <span>{t('home.view_all_prefix')} {vehicles.length > 0 ? `${vehicles.length} ` : ''}{t('home.view_all_suffix')}</span>
              <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1" />
            </button>
          </div>

          {/* Tab lọc nhanh ngay tại Trang chủ (Sliding Pill) */}
          <div className="flex items-center gap-1.5 p-1 bg-slate-100/90 border border-slate-200/80 rounded-2xl w-fit max-w-full overflow-x-auto no-scrollbar">
            {(
              [
                { id: 'all' as const, label: t('category.all', 'Tất cả'), icon: Layers },
                { id: 'car' as const, label: t('filter.car', 'Ô tô tự lái'), icon: Car },
                { id: 'electric' as const, label: t('category.electric', 'Xe điện VinFast'), icon: Zap },
                { id: 'motorbike' as const, label: t('category.motorbike', 'Xe máy'), icon: Bike }
              ]
            ).map((tab) => {
              const TabIcon = tab.icon;
              const isActive = featuredFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFeaturedFilter(tab.id)}
                  className={`relative min-h-[40px] px-3.5 sm:px-4 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer shrink-0 ${
                    isActive ? 'text-white font-black' : 'text-slate-700 hover:text-sky-800'
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="home-featured-filter-pill"
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                      className="absolute inset-0 rounded-xl bg-sky-700 shadow-xs"
                    />
                  )}
                  <TabIcon className="w-3.5 h-3.5 relative z-10 shrink-0" />
                  <span className="relative z-10">{tab.label}</span>
                </button>
              );
            })}
          </div>
        </motion.div>

        {featuredVehicles.length === 0 ? (
          isSyncing && vehicles.length === 0 ? (
            <VehicleCardSkeletonGrid count={4} />
          ) : vehicles.length === 0 ? (
            <div className="py-12 text-center">
              <p className="text-sm font-semibold text-rose-600">
                Không thể kết nối với máy chủ, vui lòng thử lại sau
              </p>
            </div>
          ) : (
            <div className="py-10 text-center bg-white rounded-3xl border border-slate-200/80 space-y-3">
              <p className="text-sm font-bold text-slate-700">
                Hiện chưa có mẫu xe thuộc phân loại này trong danh sách nổi bật.
              </p>
              <button
                type="button"
                onClick={() => setFeaturedFilter('all')}
                className="px-4 py-2 rounded-xl bg-sky-50 hover:bg-sky-100 text-sky-800 text-xs font-bold cursor-pointer transition-colors"
              >
                Xem tất cả xe nổi bật
              </button>
            </div>
          )
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {featuredVehicles.map((v, cardIdx) => {
            const transInfo = translateVehicle(v);
            return (
              <motion.div
                key={v.id}
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{ duration: 0.48, delay: cardIdx * 0.07, ease: [0.22, 1, 0.36, 1] }}
                className="min-w-0 flex"
              >
              <div
                onClick={() => handleSelectVehicle(v)}
                className="w-full bg-white rounded-2xl border border-slate-200/85 shadow-[0_6px_24px_-8px_rgba(15,23,42,0.08)] hover:shadow-[0_20px_40px_-14px_rgba(2,132,199,0.22)] hover:border-sky-300 transition-all duration-200 ease-out overflow-hidden flex flex-col justify-between group hover:-translate-y-1.5 cursor-pointer min-w-0"
              >
                <div className="min-w-0">
                  <div className="relative aspect-4/3 bg-gradient-to-b from-sky-50/60 to-sky-100/40 border-b border-sky-100 overflow-hidden flex items-center justify-center p-3">
                    <VehicleImageWithSkeleton
                      src={v.image}
                      alt={v.name}
                      type={v.type}
                      className="w-full h-full object-contain filter drop-shadow-md group-hover:scale-105 transition-transform duration-300 ease-out relative z-10"
                    />
                    <div className="absolute top-3 left-3 z-20">
                      <span className="px-3 py-1 rounded-full text-xs font-black bg-slate-900 text-white shadow-md border border-slate-700 uppercase tracking-wider">
                        {transInfo.category}
                      </span>
                    </div>
                  </div>

                  <div className="p-5 space-y-2.5 min-w-0">
                    <h3
                      title={v.name}
                      className="font-black text-lg text-slate-900 group-hover:text-sky-600 transition-colors truncate tracking-tight block max-w-full"
                    >
                      {v.name}
                    </h3>
                    <p className="text-xs text-slate-600 font-semibold flex items-center gap-1.5 truncate">
                      <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-xs font-bold shrink-0">{transInfo.transmission}</span>
                      <span className="shrink-0">· {t('home.model_year')} {v.year}</span>
                      <span className="truncate">· {v.color}</span>
                    </p>
                    <div className="flex flex-wrap gap-1.5 pt-0.5 min-w-0">
                      {v.features.slice(0, 2).map((feat, idx) => (
                        <span key={idx} className="text-xs text-sky-950 bg-sky-50 px-2.5 py-1 rounded-full font-bold border border-sky-200/90 flex items-center gap-1 max-w-full min-w-0" title={feat}>
                          <CheckCircle2 className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                          <span className="truncate">{feat}</span>
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="p-5 pt-0 border-t border-sky-100/90 mt-2 space-y-3 min-w-0">
                  <div className="flex items-baseline justify-between pt-2.5 min-w-0">
                    <div className="min-w-0">
                      <span className="text-xs text-slate-600 uppercase font-bold tracking-wider block">{t('home.rate_daily')}</span>
                      <span className="text-xl font-black text-sky-700 font-mono tracking-tight tabular-nums block truncate">
                        {formatVND(v.dailyPrice)}
                        <span className="text-xs text-slate-600 font-bold ml-0.5">{t('home.per_day')}</span>
                      </span>
                    </div>
                    <div className="text-right shrink-0">
                      <span className="text-xs text-slate-600 uppercase font-bold block">{t('home.rate_hourly')}</span>
                      <span className="text-xs text-slate-700 font-mono font-bold tabular-nums">
                        {formatVND(v.hourlyPrice)}{t('home.per_hour')}
                      </span>
                    </div>
                  </div>

                  <div className="pt-1">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleSelectVehicle(v);
                      }}
                      aria-label={`${t('home.btn_book_car')}: ${v.name}`}
                      className="btn-sheen group/btn w-full py-3 px-4 min-h-[44px] text-xs font-black text-white bg-sky-700 hover:bg-sky-800 active:scale-[0.98] focus:outline-hidden focus:ring-4 focus:ring-sky-500/25 rounded-xl text-center shadow-md shadow-sky-800/30 hover:shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <span>{t('home.btn_book_car')}</span>
                      <ArrowRight className="w-4 h-4 stroke-[2.5] transition-transform duration-200 group-hover/btn:translate-x-1" />
                    </button>
                  </div>
                </div>
              </div>
              </motion.div>
            );
          })}
        </div>
        )}
      </section>

      {/* 4A. MỤC GIỚI THIỆU & 2 DÒNG XE CHỦ LỰC (EDITORIAL SPLIT + ẢNH THỰC TẾ) */}
      <section className="max-w-[1440px] mx-auto px-4 sm:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Cột trái (5/12): Giới thiệu thoáng + 3 cột chỉ số mở không đóng khung */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
            className="lg:col-span-5 space-y-5"
          >
            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-black text-slate-900 tracking-tight leading-tight">
              {t('home.about_title')}
            </h2>
            <p className="text-slate-700 text-sm leading-relaxed font-medium">
              {t('home.about_desc1')}
            </p>
            <p className="text-slate-600 text-sm leading-relaxed font-medium">
              {t('home.about_desc2')}
            </p>

            {/* 3 Chỉ số mở ngăn cách bằng vạch mảnh (phá vỡ kiểu đóng hộp lặp lại) */}
            <div className="grid grid-cols-3 divide-x divide-sky-200 pt-4 border-t border-sky-200/80">
              <div className="pr-3 sm:pr-4">
                <span className="text-2xl sm:text-3xl font-black text-sky-700 font-mono tracking-tight block">100%</span>
                <p className="text-xs font-black text-slate-900 mt-1">{t('home.stat_new_cars')}</p>
                <p className="text-[11px] text-slate-500 font-semibold mt-0.5">2023 - 2025</p>
              </div>
              <div className="px-3 sm:px-4">
                <span className="text-2xl sm:text-3xl font-black text-sky-700 font-mono tracking-tight block">24/7</span>
                <p className="text-xs font-black text-slate-900 mt-1">{t('home.stat_rescue')}</p>
                <p className="text-[11px] text-slate-500 font-semibold mt-0.5">{t('home.stat_rescue_sub')}</p>
              </div>
              <div className="pl-3 sm:pl-4">
                <span className="text-2xl sm:text-3xl font-black text-sky-700 font-mono tracking-tight block">0 đ</span>
                <p className="text-xs font-black text-slate-900 mt-1">{t('home.stat_no_hidden')}</p>
                <p className="text-[11px] text-slate-500 font-semibold mt-0.5">{t('home.stat_no_hidden_sub')}</p>
              </div>
            </div>
          </motion.div>

          {/* Cột phải (7/12): 2 Thẻ Visual Showcase có ảnh biển Nha Trang & hình xe thực tế */}
          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-6">
            <motion.div
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.5, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
              onClick={() => {
                setCustomerSearchCriteria({ ...customerSearchCriteria, vehicleType: 'car' });
                setCustomerTab('vehicles');
              }}
              className="group relative rounded-3xl overflow-hidden shadow-[0_16px_40px_-12px_rgba(2,132,199,0.28)] cursor-pointer min-h-[320px] flex flex-col justify-between p-6 text-white"
            >
              <img
                src={nhaTrangCoastalBay}
                alt={t('home.fleet_car_title')}
                loading="lazy"
                className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-b from-slate-950/75 via-sky-950/65 to-slate-950/90" />

              <div className="relative z-10 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="w-8 h-8 rounded-xl bg-sky-500/25 backdrop-blur-md border border-sky-300/40 flex items-center justify-center">
                    <Car className="w-4 h-4 text-cyan-300" />
                  </span>
                  <span className="text-xs font-black uppercase tracking-wider text-white">
                    {t('home.fleet_car_title')}
                  </span>
                </div>
                <span className="text-[11px] font-black bg-white/95 text-sky-950 px-2.5 py-1 rounded-full shadow-xs">
                  {t('home.fleet_car_badge')}
                </span>
              </div>

              <div className="relative z-10 my-3 flex items-center justify-center h-32">
                <img
                  src={carViosShadow}
                  alt="Ô tô tự lái Nha Trang"
                  loading="lazy"
                  className="max-h-full w-auto object-contain filter drop-shadow-[0_12px_20px_rgba(0,0,0,0.45)] transition-transform duration-300 group-hover:scale-105 group-hover:-translate-y-1"
                />
              </div>

              <div className="relative z-10 space-y-3">
                <p className="text-xs text-sky-100/90 leading-relaxed font-medium">
                  {t('home.fleet_car_desc')}
                </p>
                <div className="flex items-center justify-between gap-2 pt-2 border-t border-white/15">
                  <span className="text-xs font-black text-cyan-300 font-mono">
                    {t('home.fleet_car_price')}
                  </span>
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-white group-hover:text-cyan-300 transition-colors">
                    <span>Xem xe</span>
                    <ArrowRight className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-1" />
                  </span>
                </div>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.5, delay: 0.16, ease: [0.22, 1, 0.36, 1] }}
              onClick={() => {
                setCustomerSearchCriteria({ ...customerSearchCriteria, vehicleType: 'scooter' });
                setCustomerTab('vehicles');
              }}
              className="group relative rounded-3xl overflow-hidden shadow-[0_16px_40px_-12px_rgba(15,23,42,0.3)] cursor-pointer min-h-[320px] flex flex-col justify-between p-6 text-white"
            >
              <img
                src={nhatrangCurveBg}
                alt={t('home.fleet_bike_title')}
                loading="lazy"
                className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-b from-slate-950/75 via-slate-900/65 to-slate-950/92" />

              <div className="relative z-10 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="w-8 h-8 rounded-xl bg-cyan-500/25 backdrop-blur-md border border-cyan-300/40 flex items-center justify-center">
                    <Bike className="w-4 h-4 text-cyan-300" />
                  </span>
                  <span className="text-xs font-black uppercase tracking-wider text-white">
                    {t('home.fleet_bike_title')}
                  </span>
                </div>
                <span className="text-[11px] font-black bg-white/95 text-slate-900 px-2.5 py-1 rounded-full shadow-xs">
                  {t('home.fleet_bike_badge')}
                </span>
              </div>

              <div className="relative z-10 my-3 flex items-center justify-center h-32">
                <img
                  src={scooterAirBladeShadow}
                  alt="Xe máy tiết kiệm Nha Trang"
                  loading="lazy"
                  className="max-h-full w-auto object-contain filter drop-shadow-[0_12px_20px_rgba(0,0,0,0.45)] transition-transform duration-300 group-hover:scale-105 group-hover:-translate-y-1"
                />
              </div>

              <div className="relative z-10 space-y-3">
                <p className="text-xs text-slate-200 leading-relaxed font-medium">
                  {t('home.fleet_bike_desc')}
                </p>
                <div className="flex items-center justify-between gap-2 pt-2 border-t border-white/15">
                  <span className="text-xs font-black text-cyan-300 font-mono">
                    {t('home.fleet_bike_price')}
                  </span>
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-white group-hover:text-cyan-300 transition-colors">
                    <span>Xem xe</span>
                    <ArrowRight className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-1" />
                  </span>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* 4B. 4 TIÊU CHUẨN BÀN GIAO — DẢI NỀN TỐI BIỂN ĐÊM + ẢNH MINH HỌA THỰC TẾ */}
      <section className="relative overflow-hidden bg-gradient-to-br from-slate-950 via-sky-950 to-slate-900 py-20 px-4 sm:px-8 text-white">
        <div
          className="absolute inset-0 opacity-15 bg-cover bg-center pointer-events-none mix-blend-luminosity"
          style={{ backgroundImage: `url(${nhatrangCoastalRoad})` }}
        />
        <div className="relative z-10 max-w-[1440px] mx-auto space-y-12">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            className="text-center max-w-2xl mx-auto space-y-2.5"
          >
            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-black text-white tracking-tight text-balance">
              {t('home.std_title')}
            </h2>
          </motion.div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {qualityStandards.map((std, idx) => {
              const stdImages = [nhatrangCoastalRoad, carInteriorClean, carRearTrunk, nhaTrangCoastalBay];
              return (
                <motion.div
                  key={std.step}
                  initial={{ opacity: 0, y: 24 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.15 }}
                  transition={{ duration: 0.46, delay: idx * 0.08, ease: [0.22, 1, 0.36, 1] }}
                  className="flex"
                >
                  <div className="w-full rounded-3xl bg-white/[0.06] backdrop-blur-md border border-white/15 hover:border-cyan-400/60 hover:bg-white/[0.1] shadow-[0_12px_32px_rgba(0,0,0,0.28)] hover:-translate-y-1.5 transition-all duration-300 overflow-hidden flex flex-col group">
                    {/* Ảnh minh họa thực tế phía trên */}
                    <div className="relative aspect-[16/10] overflow-hidden bg-slate-900">
                      <img
                        src={stdImages[idx]}
                        alt={std.title}
                        loading="lazy"
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/20 to-transparent" />
                      <span className="absolute top-3 right-3 w-8 h-8 rounded-xl bg-sky-500/90 text-white font-mono font-black text-xs flex items-center justify-center shadow-lg backdrop-blur-xs">
                        {std.step}
                      </span>
                      <h3 className="absolute bottom-3 left-4 right-4 text-sm sm:text-[15px] font-black text-white tracking-tight leading-snug drop-shadow-sm">
                        {std.title}
                      </h3>
                    </div>

                    <div className="p-5 flex-1">
                      <p className="text-[13px] text-sky-100/85 leading-relaxed font-medium">{std.desc}</p>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 5. LỘ TRÌNH THUÊ XE 4 BƯỚC (EDITORIAL OPEN TIMELINE — THOÁNG, KHÔNG ĐÓNG HỘP VIỀN DÀY) */}
      <section className="max-w-[1440px] mx-auto px-4 sm:px-8 space-y-10">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          className="text-center max-w-2xl mx-auto space-y-2.5"
        >
          <h2 className="text-2xl sm:text-3xl lg:text-4xl font-black text-slate-900 tracking-tight text-balance">
            {t('home.steps_title')}
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 font-medium leading-relaxed text-pretty">
            {t('home.steps_desc')}
          </p>
        </motion.div>

        {/* Thanh tiến trình Timeline kết nối trên Desktop */}
        <div className="hidden lg:block relative max-w-4xl mx-auto px-8 pb-2">
          <div className="absolute top-5 left-14 right-14 h-0.5 bg-gradient-to-r from-sky-200 via-sky-400 to-cyan-300 rounded-full z-0" />
          <div className="relative z-10 grid grid-cols-4 gap-4 text-center">
            {[
              { num: '01', title: t('home.step_1_title') },
              { num: '02', title: t('home.step_2_title') },
              { num: '03', title: t('home.step_3_title') },
              { num: '04', title: t('home.step_4_title') }
            ].map((s) => (
              <div key={s.num} className="flex flex-col items-center gap-1.5 group cursor-default">
                <span className="w-10 h-10 rounded-full bg-white border-2 border-sky-600 text-sky-800 font-mono font-black text-xs flex items-center justify-center shadow-sm group-hover:scale-110 group-hover:bg-sky-700 group-hover:text-white transition-all duration-200">
                  {s.num}
                </span>
                <span className="text-xs font-bold uppercase tracking-wider text-slate-700 truncate max-w-[160px]">
                  {s.title}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* 4 Cột lộ trình mở thanh thoát (chỉ phân tách nền dịu + số bước lớn mờ) */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          {/* Bước 1 */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.15 }}
            transition={{ duration: 0.46, delay: 0, ease: [0.22, 1, 0.36, 1] }}
            className="flex"
          >
            <div className="w-full rounded-3xl bg-gradient-to-b from-sky-50/80 to-white hover:bg-white border border-sky-200/70 hover:shadow-[0_14px_34px_-12px_rgba(2,132,199,0.2)] transition-all duration-300 p-6 flex flex-col justify-between group hover:-translate-y-1 relative overflow-hidden">
              <span className="pointer-events-none select-none absolute -top-3 right-3 text-7xl font-black font-mono text-sky-900/[0.06] leading-none">
                01
              </span>
              <div className="space-y-4 relative z-10">
                <div className="w-11 h-11 rounded-2xl bg-sky-700 text-white flex items-center justify-center shadow-md shadow-sky-800/25 group-hover:scale-105 transition-transform duration-200">
                  <Car className="w-5 h-5 stroke-[2.2]" />
                </div>
                <div className="space-y-2">
                  <h3 className="font-black text-lg text-slate-900 tracking-tight group-hover:text-sky-700 transition-colors">
                    {t('home.step_1_title')}
                  </h3>
                  <p className="text-xs text-slate-600 leading-relaxed font-medium text-pretty">
                    {t('home.step_1_desc')}
                  </p>
                </div>
              </div>

              <div className="pt-4 mt-6 border-t border-sky-100 space-y-2.5 relative z-10">
                <div className="flex items-center gap-1.5 text-xs text-sky-900 font-bold">
                  <CheckCircle2 className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                  <span>50+ dòng xe đời mới sẵn sàng</span>
                </div>
                <button
                  type="button"
                  onClick={() => setCustomerTab('vehicles')}
                  className="inline-flex items-center gap-1.5 text-xs font-black text-sky-700 hover:text-sky-900 cursor-pointer group/link"
                >
                  <span>Xem xe trực tuyến</span>
                  <ArrowRight className="w-3.5 h-3.5 transition-transform duration-200 group-hover/link:translate-x-1" />
                </button>
              </div>
            </div>
          </motion.div>

          {/* Bước 2 */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.15 }}
            transition={{ duration: 0.46, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
            className="flex"
          >
            <div className="w-full rounded-3xl bg-gradient-to-b from-sky-50/80 to-white hover:bg-white border border-sky-200/70 hover:shadow-[0_14px_34px_-12px_rgba(2,132,199,0.2)] transition-all duration-300 p-6 flex flex-col justify-between group hover:-translate-y-1 relative overflow-hidden">
              <span className="pointer-events-none select-none absolute -top-3 right-3 text-7xl font-black font-mono text-sky-900/[0.06] leading-none">
                02
              </span>
              <div className="space-y-4 relative z-10">
                <div className="w-11 h-11 rounded-2xl bg-sky-700 text-white flex items-center justify-center shadow-md shadow-sky-800/25 group-hover:scale-105 transition-transform duration-200">
                  <QrCode className="w-5 h-5 stroke-[2.2]" />
                </div>
                <div className="space-y-2">
                  <h3 className="font-black text-lg text-slate-900 tracking-tight group-hover:text-sky-700 transition-colors">
                    {t('home.step_2_title')}
                  </h3>
                  <p className="text-xs text-slate-600 leading-relaxed font-medium text-pretty">
                    {t('home.step_2_desc')}
                  </p>
                </div>
              </div>

              <div className="pt-4 mt-6 border-t border-sky-100 space-y-1.5 relative z-10">
                <div className="flex items-center gap-1.5 text-xs text-slate-700 font-bold">
                  <CheckCircle2 className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                  <span>Mã VietQR tự động khớp lệnh</span>
                </div>
                <div className="flex items-center gap-1.5 text-xs text-sky-800 font-semibold">
                  <ShieldCheck className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                  <span>Khóa lịch xe tức thì trong 10 phút</span>
                </div>
              </div>
            </div>
          </motion.div>

          {/* Bước 3 */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.15 }}
            transition={{ duration: 0.46, delay: 0.16, ease: [0.22, 1, 0.36, 1] }}
            className="flex"
          >
            <div className="w-full rounded-3xl bg-gradient-to-b from-sky-50/80 to-white hover:bg-white border border-sky-200/70 hover:shadow-[0_14px_34px_-12px_rgba(2,132,199,0.2)] transition-all duration-300 p-6 flex flex-col justify-between group hover:-translate-y-1 relative overflow-hidden">
              <span className="pointer-events-none select-none absolute -top-3 right-3 text-7xl font-black font-mono text-sky-900/[0.06] leading-none">
                03
              </span>
              <div className="space-y-4 relative z-10">
                <div className="w-11 h-11 rounded-2xl bg-sky-700 text-white flex items-center justify-center shadow-md shadow-sky-800/25 group-hover:scale-105 transition-transform duration-200">
                  <Key className="w-5 h-5 stroke-[2.2]" />
                </div>
                <div className="space-y-2">
                  <h3 className="font-black text-lg text-slate-900 tracking-tight group-hover:text-sky-700 transition-colors">
                    {t('home.step_3_title')}
                  </h3>
                  <p className="text-xs text-slate-600 leading-relaxed font-medium text-pretty">
                    {t('home.step_3_desc')}
                  </p>
                </div>
              </div>

              <div className="pt-4 mt-6 border-t border-sky-100 space-y-1.5 relative z-10">
                <div className="flex items-center gap-1.5 text-xs text-slate-700 font-bold">
                  <CheckCircle2 className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                  <span>Giao tận nơi hoặc 25 Lê Lợi</span>
                </div>
                <div className="flex items-center gap-1.5 text-xs text-sky-800 font-semibold">
                  <ShieldCheck className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                  <span>Không giữ bản gốc CCCD/GPLX</span>
                </div>
              </div>
            </div>
          </motion.div>

          {/* Bước 4 */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.15 }}
            transition={{ duration: 0.46, delay: 0.24, ease: [0.22, 1, 0.36, 1] }}
            className="flex"
          >
            <div className="w-full rounded-3xl bg-gradient-to-b from-sky-50/80 to-white hover:bg-white border border-sky-200/70 hover:shadow-[0_14px_34px_-12px_rgba(2,132,199,0.2)] transition-all duration-300 p-6 flex flex-col justify-between group hover:-translate-y-1 relative overflow-hidden">
              <span className="pointer-events-none select-none absolute -top-3 right-3 text-7xl font-black font-mono text-sky-900/[0.06] leading-none">
                04
              </span>
              <div className="space-y-4 relative z-10">
                <div className="w-11 h-11 rounded-2xl bg-sky-700 text-white flex items-center justify-center shadow-md shadow-sky-800/25 group-hover:scale-105 transition-transform duration-200">
                  <Sparkles className="w-5 h-5 stroke-[2.2]" />
                </div>
                <div className="space-y-2">
                  <h3 className="font-black text-lg text-slate-900 tracking-tight group-hover:text-sky-700 transition-colors">
                    {t('home.step_4_title')}
                  </h3>
                  <p className="text-xs text-slate-600 leading-relaxed font-medium text-pretty">
                    {t('home.step_4_desc')}
                  </p>
                </div>
              </div>

              <div className="pt-4 mt-6 border-t border-sky-100 space-y-1.5 relative z-10">
                <div className="flex items-center gap-1.5 text-xs text-slate-700 font-bold">
                  <CheckCircle2 className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                  <span>Nghiệm thu nhanh gọn tại chỗ</span>
                </div>
                <div className="flex items-center gap-1.5 text-xs text-sky-800 font-semibold">
                  <ShieldCheck className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                  <span>Hoàn 100% tiền cọc tức thì</span>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* 5B. GỢI Ý CUNG ĐƯỜNG TỰ LÁI NHA TRANG (COASTAL ROUTES) */}
      <section className="max-w-[1440px] mx-auto px-4 sm:px-8 space-y-8">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-4 border-b border-slate-200/90"
        >
          <div className="space-y-1.5">
            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-black text-slate-900 tracking-tight">
              Gợi ý cung đường tự lái Nha Trang
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 font-medium max-w-2xl">
              Những tuyến ven biển đẹp nhất Khánh Hòa kèm gợi ý dòng xe vận hành phù hợp cho chuyến đi của bạn.
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-sky-800 bg-sky-50 px-3.5 py-2 rounded-full border border-sky-200/80 shrink-0 self-start sm:self-auto">
            <Compass className="w-4 h-4 text-sky-600" />
            <span>Xuất phát từ trung tâm Nha Trang</span>
          </span>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {coastalRoutes.map((route, idx) => (
            <motion.article
              key={route.id}
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.15 }}
              transition={{ duration: 0.46, delay: idx * 0.08, ease: [0.22, 1, 0.36, 1] }}
              onClick={() => {
                setCustomerSearchCriteria({ ...customerSearchCriteria, vehicleType: route.vehicleType });
                setCustomerTab('vehicles');
              }}
              className="group relative rounded-2xl overflow-hidden bg-slate-900 shadow-[0_12px_32px_-12px_rgba(15,23,42,0.28)] cursor-pointer flex flex-col justify-between min-h-[300px]"
            >
              <img
                src={route.image}
                alt={route.title}
                loading="lazy"
                className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/92 via-slate-950/45 to-slate-950/20" />

              <div className="relative z-10 p-5 flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 backdrop-blur-md border border-white/25 text-white text-[11px] font-bold">
                  <MapPin className="w-3 h-3 text-cyan-300" />
                  <span>{route.distance}</span>
                </span>
              </div>

              <div className="relative z-10 p-5 pt-0 space-y-2.5 text-white">
                <h3 className="text-lg font-black tracking-tight leading-snug group-hover:text-cyan-300 transition-colors">
                  {route.title}
                </h3>
                <p className="text-xs text-slate-200/90 leading-relaxed font-medium">
                  {route.desc}
                </p>
                <div className="pt-3 border-t border-white/15 flex items-center justify-between gap-2 text-xs">
                  <span className="font-bold text-cyan-300">{route.suggestedVehicle}</span>
                  <span className="inline-flex items-center gap-1 font-bold text-white shrink-0">
                    <span>Chọn xe</span>
                    <ArrowRight className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-1" />
                  </span>
                </div>
              </div>
            </motion.article>
          ))}
        </div>
      </section>

      {/* 6. FAQ ACCORDION */}
      <section className="max-w-4xl mx-auto px-4 sm:px-8 space-y-8">
        <div className="text-center max-w-xl mx-auto space-y-2">
          <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
            {t('home.faq_title')}
          </h2>
          <p className="text-sm text-slate-600">
            {t('home.faq_desc', 'Giải đáp nhanh các thông tin quan trọng về thủ tục nhận xe và chính sách thuê')}
          </p>
        </div>

        <div className="space-y-3">
          {faqs.map((faq, idx) => {
            const isOpen = openFaqIndex === idx;
            return (
              <div
                key={idx}
                className="bg-white rounded-2xl border border-slate-200/90 hover:border-sky-300 overflow-hidden transition-colors shadow-[0_4px_16px_-6px_rgba(15,23,42,0.06)]"
              >
                <button
                  type="button"
                  onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                  aria-expanded={isOpen}
                  className="w-full p-4 sm:p-5 text-left flex items-center justify-between gap-4 font-bold text-sm text-slate-900 hover:text-sky-700 cursor-pointer min-h-[44px]"
                >
                  <span className="flex items-center gap-3">
                    <span className="w-7 h-7 rounded-full bg-sky-700 text-white text-xs flex items-center justify-center shrink-0 font-bold font-mono shadow-xs">
                      {idx + 1}
                    </span>
                    <span>{faq.q}</span>
                  </span>
                  <ChevronDown
                    className={`w-4 h-4 text-slate-500 shrink-0 transition-transform duration-300 ease-out ${
                      isOpen ? 'rotate-180 text-sky-600' : ''
                    }`}
                  />
                </button>
                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      key={`faq-answer-${idx}`}
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                      className="overflow-hidden"
                    >
                      <div className="px-6 pb-5 text-xs text-slate-700 leading-relaxed border-t border-sky-100 bg-sky-50/30 pt-4 font-medium max-w-lg">
                        {faq.a}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>

        {/* Support Banner (Đồng màu xanh biển Nha Trang) */}
        <div className="p-7 sm:p-9 rounded-3xl bg-gradient-to-r from-sky-900 via-sky-800 to-cyan-800 text-white flex flex-col sm:flex-row items-center justify-between gap-6 shadow-[0_18px_40px_-14px_rgba(2,132,199,0.45)]">
          <div className="space-y-1.5 text-center sm:text-left">
            <h3 className="font-black text-xl sm:text-2xl">{t('home.support_title')}</h3>
            <p className="text-xs sm:text-sm text-sky-100 font-medium max-w-xl">{t('home.support_desc')}</p>
          </div>
          <a
            href={`tel:${settings.hotline.replace(/\s+/g, '')}`}
            className="px-6 py-3.5 min-h-[44px] bg-white text-slate-900 hover:bg-sky-50 font-black text-xs rounded-2xl flex items-center gap-2 shrink-0 transition-all shadow-md cursor-pointer"
          >
            <PhoneCall className="w-4 h-4 text-sky-600" />
            <span>{t('home.btn_call_now')} {settings.hotline}</span>
          </a>
        </div>
      </section>
      </div>

      {/* Modal chi tiết & đặt giữ xe cho đúng chiếc xe được chọn tại Trang chủ */}
      <VehicleDetailModal
        vehicle={selectedVehicleForModal}
        durationTab="day"
        isOpen={Boolean(selectedVehicleForModal)}
        onClose={() => setSelectedVehicleForModal(null)}
        onBookNow={handleBookNowFromModal}
      />
    </div>
  );
};
