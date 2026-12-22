import React, { useState, useEffect, useRef } from 'react';
import { motion } from 'motion/react';
import { useApp } from '../../context/AppContext';
import { CustomerTab } from '../../types';
import { LANGUAGE_OPTIONS } from '../../i18n/translations';
import logoIcon from '../../assets/images/logo_icon.png';
import { CustomerProfileModal } from './CustomerProfileModal';
import {
  Car,
  Phone,
  Clock,
  MapPin,
  Menu,
  X,
  User,
  UserCircle2,
  Globe,
  ChevronDown,
  ChevronUp,
  Check,
  LogOut,
  ShieldCheck
} from 'lucide-react';

export const CustomerHeader: React.FC<{ footerVisible: boolean }> = ({ footerVisible }) => {
  const {
    customerTab,
    setCustomerTab,
    settings,
    isLoggedIn,
    currentUser,
    openCustomerAuthModal,
    logout,
    setAppMode,
    currentLanguage,
    setLanguage,
    t
  } = useApp();

  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const [showScrollTop, setShowScrollTop] = useState(false);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [isLangDropdownOpen, setIsLangDropdownOpen] = useState(false);
  const [isUserDropdownOpen, setIsUserDropdownOpen] = useState(false);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const headerRef = useRef<HTMLElement>(null);
  React.useLayoutEffect(() => {
    const header = headerRef.current;
    const portal = header?.parentElement;
    if (!header || !portal) return;

    const updateHeight = () => {
      portal.style.setProperty('--customer-header-height', `${header.offsetHeight}px`);
    };
    updateHeight();
    const observer = new ResizeObserver(updateHeight);
    observer.observe(header);
    return () => {
      observer.disconnect();
      portal.style.removeProperty('--customer-header-height');
    };
  }, []);

  const langDropdownRef = useRef<HTMLDivElement>(null);
  const userDropdownRef = useRef<HTMLDivElement>(null);

  // Theo dõi vị trí cuộn trang: chuyển màu header và tính tiến độ cuộn trang cho nút Lên đầu trang
  useEffect(() => {
    const handleScroll = () => {
      const scrollY = window.scrollY || document.documentElement.scrollTop;
      setIsScrolled(scrollY > 20);
      setShowScrollTop(scrollY > 280);

      const winHeight = document.documentElement.scrollHeight - window.innerHeight;
      if (winHeight > 0) {
        const progress = Math.min(100, Math.max(0, (scrollY / winHeight) * 100));
        setScrollProgress(progress);
      }
    };
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const scrollToTop = () => {
    window.scrollTo({
      top: 0,
      behavior: 'smooth'
    });
  };

  // Đóng dropdown ngôn ngữ & tài khoản khi click ra ngoài
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (langDropdownRef.current && !langDropdownRef.current.contains(event.target as Node)) {
        setIsLangDropdownOpen(false);
      }
      if (userDropdownRef.current && !userDropdownRef.current.contains(event.target as Node)) {
        setIsUserDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Đóng dropdown & modal thông tin cá nhân khi đăng xuất hoặc hết phiên
  useEffect(() => {
    if (!isLoggedIn) {
      setIsProfileModalOpen(false);
      setIsUserDropdownOpen(false);
    }
  }, [isLoggedIn]);

  const activeLang = LANGUAGE_OPTIONS.find((l) => l.code === currentLanguage) || LANGUAGE_OPTIONS[0];

  const isCustomerLoggedIn = isLoggedIn && currentUser.role === 'customer';
  const isStaffAdminLoggedIn =
    isLoggedIn &&
    (currentUser.role === 'admin' ||
      currentUser.role === 'staff' ||
      currentUser.role === 'technician');

  const handleEnterAdminPortal = () => {
    setIsUserDropdownOpen(false);
    setIsLangDropdownOpen(false);
    setIsMobileMenuOpen(false);
    setAppMode('admin');
  };

  // Menu điều hướng tinh gọn đa ngôn ngữ (Đã đưa 'Xe cho thuê' thành nút CTA chính bên phải)
  const navLinks: Array<{ id: CustomerTab; label: string }> = [
    { id: 'home', label: t('nav.home') },
    { id: 'regulations', label: t('nav.regulations') },
    { id: 'guide', label: t('nav.guide') },
    { id: 'lookup', label: t('nav.lookup') },
    { id: 'contact', label: t('nav.contact') },
    ...(isCustomerLoggedIn
      ? [{ id: 'my_bookings' as CustomerTab, label: t('nav.booking_history', 'Lịch sử đặt xe') }]
      : [])
  ];

  const handleSelectTab = (tab: CustomerTab) => {
    setCustomerTab(tab);
    setIsMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <>
      <header
        ref={headerRef}
        className={`fixed top-0 left-0 right-0 z-50 transition-[transform,opacity,background-color,box-shadow,visibility] duration-[380ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
        footerVisible && isScrolled && !isMobileMenuOpen ? 'max-sm:-translate-y-full max-sm:invisible' : ''
      } ${
        isScrolled
          ? 'bg-white/80 backdrop-blur-xl border-b border-slate-200/70 shadow-[0_8px_30px_rgba(0,0,0,0.06)]'
          : 'bg-transparent border-b border-white/20'
      }`}
    >
      {/* Thanh thông tin trên cùng (Ẩn trên mobile nhỏ để navbar gọn gàng, hiển thị từ tablet sm:block) */}
      <div
        className={`hidden sm:block relative z-30 text-xs py-1.5 px-4 sm:px-8 transition-colors duration-300 ${
          isScrolled
            ? 'bg-white/70 backdrop-blur-md border-b border-slate-100/80 text-slate-600'
            : 'bg-transparent border-b border-white/10 text-slate-800'
        }`}
      >
        <div className="max-w-[1520px] mx-auto flex items-center justify-between gap-2">
          <div className="flex items-center gap-3 lg:gap-4 min-w-0">
            <span className="flex items-center gap-1.5 text-slate-800 font-semibold min-w-0">
              <MapPin className="w-3.5 h-3.5 text-sky-600 shrink-0" />
              <span className="truncate max-w-[155px] md:max-w-[230px] lg:max-w-none">
                {settings.address || '25 Lê Lợi, TP. Nha Trang'}
              </span>
            </span>
            <span className="hidden lg:flex items-center gap-1.5 text-slate-700 font-medium text-xs shrink-0 whitespace-nowrap">
              <Clock className="w-3.5 h-3.5 text-sky-600 shrink-0" />
              <span>{t('nav.open_hours')}</span>
            </span>
          </div>

          {/* Cụm công cụ bên phải dòng trên: Ngôn ngữ, Quản trị (nếu có) & Tài khoản */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {/* 1. Nút chọn ngôn ngữ (Được đưa lên dòng trên) */}
            <div className="relative z-50" ref={langDropdownRef}>
              <button
                onClick={() => setIsLangDropdownOpen(!isLangDropdownOpen)}
                className={`px-2.5 py-1 text-xs font-bold rounded-full transition-all flex items-center gap-1.5 cursor-pointer ${
                  isScrolled
                    ? 'text-slate-700 hover:text-sky-700 bg-slate-100/90 hover:bg-sky-50 border border-slate-200/80 shadow-2xs'
                    : 'bg-white/50 hover:bg-white/80 backdrop-blur-xl border border-white/70 shadow-2xs text-slate-800 hover:text-sky-700'
                }`}
                title={t('action.language')}
                aria-label={t('action.language')}
              >
                <span className="text-sm leading-none drop-shadow-2xs">{activeLang.flag}</span>
                <span className="font-bold">{activeLang.name}</span>
                <ChevronDown
                  className={`w-3 h-3 text-slate-500 transition-transform duration-200 ${
                    isLangDropdownOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {/* Menu thả xuống của Language Switcher */}
              {isLangDropdownOpen && (
                <div className="absolute right-0 mt-1.5 w-44 rounded-2xl bg-white/98 backdrop-blur-2xl border border-slate-200/90 shadow-[0_12px_40px_rgba(0,0,0,0.18)] p-1.5 z-50 animate-in fade-in slide-in-from-top-2 duration-150">
                  <div className="px-2.5 py-1 text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                    <Globe className="w-3 h-3" />
                    <span>{t('action.language')}</span>
                  </div>
                  {LANGUAGE_OPTIONS.map((lang) => {
                    const isSelected = lang.code === currentLanguage;
                    return (
                      <button
                        key={lang.code}
                        onClick={() => {
                          setLanguage(lang.code);
                          setIsLangDropdownOpen(false);
                        }}
                        className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                          isSelected
                            ? 'bg-sky-50 text-sky-800 font-extrabold'
                            : 'text-slate-700 hover:bg-slate-100/80 hover:text-sky-700'
                        }`}
                      >
                        <span className="flex items-center gap-2">
                          <span className="text-base leading-none">{lang.flag}</span>
                          <span>{lang.name}</span>
                        </span>
                        {isSelected && <Check className="w-3.5 h-3.5 text-sky-600" />}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* 2. Nút độc lập Vào trang Quản trị ngay cạnh trái nút tài khoản (chỉ hiện cho admin/staff/technician đã đăng nhập) */}
            {isStaffAdminLoggedIn && (
              <button
                type="button"
                onClick={handleEnterAdminPortal}
                className={`px-2.5 sm:px-3 py-1 text-xs font-bold rounded-full transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 ${
                  isScrolled
                    ? 'text-sky-800 bg-sky-50 hover:bg-sky-100 border border-sky-200/90 shadow-2xs'
                    : 'bg-white/75 hover:bg-white backdrop-blur-xl border border-sky-200/80 shadow-2xs text-sky-900'
                }`}
              >
                <ShieldCheck className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                <span>Vào trang Quản trị</span>
              </button>
            )}

            {/* 3. Tài khoản / Đăng nhập - Đăng ký */}
            {!isLoggedIn ? (
              <button
                type="button"
                onClick={() => openCustomerAuthModal('login')}
                className={`px-3 py-1 text-xs font-bold rounded-full transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 ${
                  isScrolled
                    ? 'text-slate-700 hover:text-sky-700 bg-slate-100/90 hover:bg-sky-50 border border-slate-200/80 shadow-2xs'
                    : 'bg-white/50 hover:bg-white/80 backdrop-blur-xl border border-white/70 shadow-2xs text-slate-800 hover:text-sky-700'
                }`}
              >
                <User className="w-3.5 h-3.5 text-sky-700 shrink-0" />
                <span>Đăng nhập / Đăng ký</span>
              </button>
            ) : (
              <div className="relative z-50 shrink-0" ref={userDropdownRef}>
                <button
                  type="button"
                  onClick={() => setIsUserDropdownOpen((prev) => !prev)}
                  className={`px-2.5 sm:px-3 py-1 text-xs font-bold rounded-full transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                    isScrolled
                      ? 'text-sky-900 bg-sky-50 hover:bg-sky-100 border border-sky-200 shadow-2xs'
                      : 'bg-white/70 hover:bg-white backdrop-blur-xl border border-white/80 shadow-2xs text-sky-900'
                  }`}
                >
                  <User className="w-3.5 h-3.5 text-sky-700 shrink-0" />
                  <span className="max-w-[92px] md:max-w-[130px] lg:max-w-[140px] truncate">{currentUser.name}</span>
                  <ChevronDown
                    className={`w-3 h-3 text-slate-500 transition-transform duration-200 shrink-0 ${
                      isUserDropdownOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>

                {isUserDropdownOpen && (
                  <div className="absolute right-0 mt-1.5 w-56 rounded-2xl bg-white/98 backdrop-blur-2xl border border-slate-200/90 shadow-[0_12px_40px_rgba(0,0,0,0.18)] p-1.5 z-50 animate-in fade-in slide-in-from-top-2 duration-150">
                    <div className="px-3 py-2 border-b border-slate-100 mb-1">
                      <p className="text-xs font-black text-slate-900 truncate">{currentUser.name}</p>
                      <p className="text-[11px] text-slate-500 font-medium truncate">
                        {currentUser.phone || currentUser.roleTitle}
                      </p>
                    </div>

                    {currentUser.role === 'customer' && (
                      <button
                        type="button"
                        onClick={() => {
                          setIsUserDropdownOpen(false);
                          setIsProfileModalOpen(true);
                        }}
                        className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-bold text-slate-700 hover:bg-sky-50 hover:text-sky-800 transition-colors cursor-pointer"
                      >
                        <UserCircle2 className="w-3.5 h-3.5 text-sky-600" />
                        <span>{t('profile.menu_button', 'Thông tin cá nhân')}</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => {
                        setIsUserDropdownOpen(false);
                        logout();
                      }}
                      className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-bold text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      <span>Đăng xuất</span>
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Thanh Menu chính (Taskbar) */}
      <div className="relative z-10 max-w-[1520px] mx-auto px-4 sm:px-8 lg:px-8 xl:px-12 h-16 flex items-center justify-between gap-3 xl:gap-4">
        <div
          onClick={() => handleSelectTab('home')}
          className="flex items-center gap-2 sm:gap-2.5 cursor-pointer group select-none min-w-0 sm:shrink-0"
        >
          <img
            src={logoIcon}
            alt="Nha Trang Car"
            className="w-9 h-9 sm:w-10 sm:h-10 object-contain drop-shadow-sm transition-transform duration-300 group-hover:scale-105 shrink-0"
          />
          <div className="min-w-0">
            <span className="font-extrabold text-lg sm:text-xl tracking-tight text-slate-900 group-hover:text-sky-700 transition-colors block leading-tight truncate">
              Nha Trang Car
            </span>
            <p className="text-[11px] sm:text-xs text-slate-700 font-medium truncate">{t('nav.tagline')}</p>
          </div>
        </div>

        {/* Menu Desktop (dùng drawer đến trước xl khi khách đã đăng nhập để tránh chồng nút đặt xe ở 1024px) */}
        <nav
          className={`hidden ${
            isCustomerLoggedIn ? 'xl:flex' : 'lg:flex'
          } items-center gap-5 xl:gap-6 text-sm font-bold min-w-0`}
        >
          {navLinks.map((link) => {
            const isActive = customerTab === link.id;
            return (
              <button
                key={link.id}
                onClick={() => handleSelectTab(link.id)}
                className={`py-1 transition-colors relative cursor-pointer whitespace-nowrap ${
                  isActive
                    ? 'text-sky-800 font-black'
                    : isScrolled
                    ? 'text-slate-600 hover:text-slate-900'
                    : 'text-slate-800 hover:text-sky-700'
                }`}
              >
                {link.label}
                {isActive && (
                  <motion.span
                    layoutId="customer-nav-underline"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    className="absolute -bottom-2 inset-x-0 h-0.5 bg-sky-600 rounded-full"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Nút hành động chính: Xem xe & Đặt cọc (Độc lập, nổi bật và thoáng đãng) */}
        <div className="hidden sm:flex items-center shrink-0">
          <button
            onClick={() => handleSelectTab('vehicles')}
            className={`btn-sheen px-5 py-2.5 text-xs font-black text-white rounded-full shadow-md transition-all flex items-center gap-2 border hover:scale-105 active:scale-95 cursor-pointer min-h-[44px] ${
              customerTab === 'vehicles'
                ? 'bg-sky-800 border-sky-600 shadow-sky-900/40 ring-2 ring-sky-500/50'
                : 'bg-sky-700 hover:bg-sky-800 border-sky-600 shadow-[0_4px_16px_rgba(3,105,161,0.3)]'
            }`}
          >
            <Car className="w-4 h-4" />
            <span>{t('action.view_book')}</span>
          </button>
        </div>

        {/* Cụm nút bên phải trên Mobile/Tablet: Nút khiên Quản trị (< sm) + Toggle Drawer */}
        <div
          className={`${
            isCustomerLoggedIn ? 'xl:hidden' : 'lg:hidden'
          } flex items-center gap-1 shrink-0`}
        >
          {isStaffAdminLoggedIn && (
            <button
              type="button"
              onClick={handleEnterAdminPortal}
              aria-label="Vào trang Quản trị"
              title="Vào trang Quản trị"
              className="sm:hidden p-2 text-sky-700 hover:text-sky-900 bg-sky-50/90 hover:bg-sky-100 border border-sky-200/80 rounded-xl transition-colors cursor-pointer"
            >
              <ShieldCheck className="w-5 h-5" />
            </button>
          )}
          <button
            type="button"
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            className="p-2 text-slate-700 hover:text-slate-900 rounded-xl hover:bg-white/50 cursor-pointer"
            aria-label="Toggle menu"
          >
            {isMobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
      </div>

      {/* Drawer Mobile / Tablet */}
      {isMobileMenuOpen && (
        <div
          className={`${
            isCustomerLoggedIn ? 'xl:hidden' : 'lg:hidden'
          } border-t border-slate-200/60 bg-white/95 backdrop-blur-2xl px-4 py-4 flex flex-col gap-3 shadow-lg`}
        >
          {/* Chỉ hiển thị danh sách mục điều hướng từ màn hình tablet (sm trở lên); bản mobile (< 640px) dùng thanh điều hướng đáy MobileBottomNav */}
          <nav className="hidden sm:flex flex-col space-y-2">
            {navLinks.map((link) => {
              const isActive = customerTab === link.id;
              return (
                <button
                  key={link.id}
                  onClick={() => handleSelectTab(link.id)}
                  className={`text-left px-3 py-2 rounded-xl text-sm font-semibold transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-sky-50 text-sky-700 font-bold'
                      : 'text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {link.label}
                </button>
              );
            })}
          </nav>

          {/* Bộ chọn ngôn ngữ trên Mobile */}
          <div className="sm:pt-2 sm:border-t sm:border-slate-200/70">
            <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-2 px-1 flex items-center gap-1.5">
              <Globe className="w-3.5 h-3.5 text-sky-600" />
              <span>{t('action.language')}</span>
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {LANGUAGE_OPTIONS.map((lang) => {
                const isSelected = lang.code === currentLanguage;
                return (
                  <button
                    key={lang.code}
                    onClick={() => {
                      setLanguage(lang.code);
                    }}
                    className={`flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-gradient-to-r from-sky-600 to-cyan-600 text-white shadow-xs'
                        : 'bg-slate-100/90 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    <span className="text-base leading-none">{lang.flag}</span>
                    <span className="truncate">{lang.name}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Mobile Action Buttons */}
          <div className="pt-3 border-t border-slate-200/70 flex flex-col gap-2">
            <button
              onClick={() => handleSelectTab('vehicles')}
              className="w-full py-2.5 px-4 text-center text-sm font-bold text-white bg-gradient-to-r from-sky-600 to-cyan-600 hover:from-sky-700 hover:to-cyan-700 rounded-xl shadow-md transition-colors flex items-center justify-center gap-2"
            >
              <Car className="w-4 h-4" />
              <span>{t('action.view_book')}</span>
            </button>

            {!isLoggedIn ? (
              <button
                type="button"
                onClick={() => {
                  setIsMobileMenuOpen(false);
                  openCustomerAuthModal('login');
                }}
                className="w-full flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl bg-slate-100 hover:bg-sky-50 text-slate-800 hover:text-sky-700 font-bold text-sm border border-slate-200 transition-colors cursor-pointer"
              >
                <User className="w-4 h-4 text-sky-600" />
                <span>Đăng nhập / Đăng ký</span>
              </button>
            ) : (
              <div className="p-3 rounded-xl bg-sky-50/70 border border-sky-200 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-xs font-black text-slate-900 truncate">{currentUser.name}</p>
                    <p className="text-[11px] text-slate-500 truncate">
                      {currentUser.phone || currentUser.roleTitle}
                    </p>
                  </div>
                </div>

                <div className="flex flex-col gap-2">
                  {currentUser.role === 'customer' && (
                    <button
                      type="button"
                      onClick={() => {
                        setIsMobileMenuOpen(false);
                        setIsProfileModalOpen(true);
                      }}
                      className="w-full py-2 px-3 rounded-lg bg-white hover:bg-sky-50 text-sky-800 border border-sky-200 font-bold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <UserCircle2 className="w-3.5 h-3.5 text-sky-600" />
                      <span>{t('profile.menu_button', 'Thông tin cá nhân')}</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setIsMobileMenuOpen(false);
                      logout();
                    }}
                    className="w-full py-2 px-3 rounded-lg bg-rose-50 text-rose-600 border border-rose-200 font-bold text-xs flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>Đăng xuất</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
      {/* Thanh tiến độ đọc trang mỏng xanh biển (Scroll Progress Bar) */}
      <div
        aria-hidden="true"
        className={`h-[2.5px] w-full bg-transparent overflow-hidden transition-opacity duration-300 ${
          scrollProgress > 0.5 ? 'opacity-100' : 'opacity-0'
        }`}
      >
        <div
          className="h-full bg-gradient-to-r from-sky-500 via-cyan-400 to-teal-400 transition-[width] duration-100 ease-out shadow-[0_0_8px_rgba(14,165,233,0.55)]"
          style={{ width: `${scrollProgress}%` }}
        />
      </div>
      </header>


      {/* 2. CỤM TIỆN ÍCH NỔI GÓC PHẢI MÀN HÌNH (SCROLL TO TOP & HOTLINE) */}
      <aside aria-label="Floating Actions" className="fixed bottom-20 right-3 sm:bottom-6 sm:right-6 z-40 select-none flex flex-col items-end gap-2.5 sm:gap-3 pointer-events-none">
        
        {/* Nút Cuộn Lên Đầu Trang (Tự động hiển thị khi lướt xuống > 280px) */}
        <button
          type="button"
          onClick={scrollToTop}
          aria-label={t('nav.scroll_to_top')}
          className={`pointer-events-auto group relative w-11 h-11 rounded-full bg-white/95 hover:bg-white text-sky-600 hover:text-cyan-600 backdrop-blur-2xl border border-sky-300/60 hover:border-cyan-400 shadow-[0_8px_25px_rgba(2,132,199,0.22)] hover:shadow-[0_12px_32px_rgba(6,182,212,0.45)] flex items-center justify-center transition-all duration-300 ease-out hover:scale-110 active:scale-95 cursor-pointer ${
            showScrollTop
              ? 'opacity-100 translate-y-0 scale-100'
              : 'opacity-0 translate-y-4 scale-75 pointer-events-none'
          }`}
          title={t('nav.scroll_to_top')}
        >
          {/* Vòng tròn viền tiến độ cuộn trang (Scroll Progress Ring) */}
          <svg className="absolute inset-0 w-full h-full -rotate-90 pointer-events-none p-0.5" viewBox="0 0 40 40">
            <circle
              cx="20"
              cy="20"
              r="17"
              fill="none"
              stroke="#e0f2fe"
              strokeWidth="2.5"
            />
            <circle
              cx="20"
              cy="20"
              r="17"
              fill="none"
              stroke="url(#scrollTopGrad)"
              strokeWidth="2.5"
              strokeDasharray="106.8"
              strokeDashoffset={106.8 - (106.8 * scrollProgress) / 100}
              strokeLinecap="round"
              className="transition-[stroke-dashoffset] duration-150"
            />
            <defs>
              <linearGradient id="scrollTopGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#0284c7" />
                <stop offset="100%" stopColor="#06b6d4" />
              </linearGradient>
            </defs>
          </svg>

          {/* Mũi tên chỉ lên trên với hiệu ứng hover đẩy lên nhẹ */}
          <ChevronUp className="w-5 h-5 transition-transform duration-300 group-hover:-translate-y-0.5 relative z-10" />

          {/* Tooltip hiển thị bên trái khi rê chuột */}
          <span className="absolute right-full mr-3 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 transition-all duration-300 pointer-events-none whitespace-nowrap bg-slate-900/90 text-white text-[11px] font-bold py-1 px-2.5 rounded-lg shadow-lg border border-slate-700/60 backdrop-blur-md">
            {t('nav.scroll_to_top')}
          </span>
        </button>

        {/* Nút Hotline nổi (2 vòng sóng lan tỏa mềm mại + rê chuột trượt mở số điện thoại) */}
        <div className="pointer-events-auto">
          <a
            href={`tel:${settings.hotline.replace(/\s+/g, '')}`}
            className="group relative flex items-center bg-white/95 hover:bg-white backdrop-blur-2xl border border-sky-300 hover:border-sky-500 rounded-full p-2 shadow-[0_8px_24px_rgba(2,132,199,0.2)] hover:shadow-[0_12px_32px_rgba(2,132,199,0.35)] transition-all duration-300 ease-out hover:scale-105 active:scale-95 cursor-pointer"
            title={`${t('nav.hotline_call_now')}: ${settings.hotline}`}
          >
            {/* 2 vòng sóng xanh biển lan tỏa nhẹ nhàng, lệch nhịp */}
            <span className="hotline-ripple absolute left-2 w-11 h-11 rounded-full bg-sky-400/35 pointer-events-none" />
            <span className="hotline-ripple-delay absolute left-2 w-11 h-11 rounded-full bg-cyan-400/30 pointer-events-none" />

            {/* Icon điện thoại tròn màu xanh biển Nha Trang */}
            <div className="relative z-10 w-11 h-11 rounded-full bg-gradient-to-br from-sky-500 to-sky-700 group-hover:from-sky-600 group-hover:to-cyan-600 text-white flex items-center justify-center shadow-md shadow-sky-600/30 shrink-0 transition-transform duration-300 group-hover:rotate-12">
              <Phone className="w-5 h-5" />
            </div>

            {/* Ô số điện thoại: Trượt mở mượt mà khi rê chuột vào */}
            <div className="max-w-0 overflow-hidden opacity-0 group-hover:max-w-[210px] group-hover:opacity-100 group-hover:pl-3 group-hover:pr-3.5 transition-all duration-300 ease-out whitespace-nowrap">
              <p className="text-[11px] font-bold text-sky-700 uppercase tracking-wider leading-none mb-0.5">
                {t('nav.hotline_floating')}
              </p>
              <p className="text-sm font-black text-slate-900 font-mono tracking-tight leading-tight">
                {settings.hotline}
              </p>
            </div>
          </a>
        </div>
      </aside>

      {/* Hộp thoại Thông tin cá nhân khách hàng */}
      <CustomerProfileModal
        isOpen={isProfileModalOpen}
        onClose={() => setIsProfileModalOpen(false)}
      />
    </>
  );
};
