import React from 'react';
import { motion } from 'motion/react';
import { Home, Car, FileText, Search, PhoneCall, ClipboardList } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { CustomerTab } from '../../types';

/**
 * Thanh điều hướng đáy cố định dành riêng cho Mobile (< 640px).
 * Tối ưu thao tác một tay với 5 mục cốt lõi (6 mục khi khách đã đăng nhập) và hỗ trợ safe-area.
 */
export const MobileBottomNav: React.FC = () => {
  const { customerTab, setCustomerTab, isLoggedIn, currentUser, t } = useApp();
  const isCustomerLoggedIn = isLoggedIn && currentUser.role === 'customer';

  const items: Array<{
    id: CustomerTab;
    label: string;
    ariaLabel: string;
    icon: typeof Home;
  }> = [
    { id: 'home', label: t('nav.home', 'Trang chủ'), ariaLabel: t('nav.home', 'Trang chủ'), icon: Home },
    { id: 'vehicles', label: t('nav.vehicles', 'Xe cho thuê'), ariaLabel: t('nav.vehicles', 'Xe cho thuê'), icon: Car },
    { id: 'regulations', label: t('nav.regulations_short', 'Quy định'), ariaLabel: t('nav.regulations', 'Quy định thuê xe'), icon: FileText },
    { id: 'lookup', label: t('nav.lookup_short', 'Tra cứu'), ariaLabel: t('nav.lookup', 'Tra cứu đặt xe'), icon: Search },
    { id: 'contact', label: t('nav.contact', 'Liên hệ'), ariaLabel: t('nav.contact', 'Liên hệ'), icon: PhoneCall },
    ...(isCustomerLoggedIn
      ? [
          {
            id: 'my_bookings' as CustomerTab,
            label: t('nav.booking_history_short', 'Lịch sử'),
            ariaLabel: t('nav.booking_history', 'Lịch sử đặt xe'),
            icon: ClipboardList
          }
        ]
      : [])
  ];

  const handleTap = (tab: CustomerTab) => {
    setCustomerTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <nav
      aria-label="Điều hướng nhanh trên di động"
      className="mobile-bottom-nav sm:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur-xl border-t border-slate-200/90 shadow-[0_-8px_24px_rgba(15,23,42,0.08)] print:hidden pb-[env(safe-area-inset-bottom)]"
    >
      <div className={`grid ${isCustomerLoggedIn ? 'grid-cols-6' : 'grid-cols-5'} h-16 px-1`}>
        {items.map((item) => {
          const Icon = item.icon;
          const isActive =
            customerTab === item.id ||
            (item.id === 'vehicles' && customerTab === 'vehicle_detail');

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleTap(item.id)}
              aria-label={item.ariaLabel}
              aria-current={isActive ? 'page' : undefined}
              className={`relative flex flex-col items-center justify-center gap-0.5 min-h-[48px] rounded-2xl transition-colors cursor-pointer select-none ${
                isActive ? 'text-sky-700 font-black' : 'text-slate-600 font-semibold hover:text-slate-900'
              }`}
            >
              {isActive && (
                <motion.span
                  layoutId="mobile-bottom-nav-pill"
                  transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                  className="absolute inset-x-0.5 inset-y-1.5 rounded-xl bg-sky-50 border border-sky-200/80"
                />
              )}
              <Icon className={`w-5 h-5 relative z-10 ${isActive ? 'stroke-[2.4]' : 'stroke-[2]'}`} />
              <span
                className={`${
                  isCustomerLoggedIn ? 'text-[10px]' : 'text-[10.5px]'
                } leading-tight py-0.5 relative z-10 truncate max-w-full px-0.5`}
              >
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
