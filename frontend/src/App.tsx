/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { MotionConfig, AnimatePresence, motion } from 'motion/react';
import { AppProvider, useApp } from './context/AppContext';
import { Sidebar } from './components/layout/Sidebar';
import { Header } from './components/layout/Header';
import { TrialBanner } from './components/common/TrialBanner';
import { ToastContainer } from './components/common/ToastContainer';

// Customer Portal Components & Views
import { CustomerHeader } from './components/customer/CustomerHeader';
import { CustomerFooter } from './components/customer/CustomerFooter';
import { MobileBottomNav } from './components/customer/MobileBottomNav';
import { AdminLoginModal } from './components/customer/AdminLoginModal';
import { CustomerAuthModal } from './components/customer/CustomerAuthModal';
import { BookingCheckoutModal } from './components/customer/BookingCheckoutModal';

import { HomeCustomerView } from './views/customer/HomeCustomerView';
import { AboutCustomerView } from './views/customer/AboutCustomerView';
import { VehiclesCustomerView } from './views/customer/VehiclesCustomerView';
import { VehicleDetailCustomerView } from './views/customer/VehicleDetailCustomerView';
import { GuideCustomerView } from './views/customer/GuideCustomerView';
import { LookupBookingCustomerView } from './views/customer/LookupBookingCustomerView';
import { ContactCustomerView } from './views/customer/ContactCustomerView';
import { RegulationsCustomerView } from './views/customer/RegulationsCustomerView';

// Internal Admin Portal Views
import { LoginView } from './views/admin/LoginView';
import { DashboardView } from './views/admin/DashboardView';
import { FleetView } from './views/admin/FleetView';
import { ScheduleView } from './views/admin/ScheduleView';
import { ContractsView } from './views/admin/ContractsView';
import { CustomersView } from './views/admin/CustomersView';
import { MaintenanceView } from './views/admin/MaintenanceView';
import { FinanceReportView } from './views/admin/FinanceReportView';
import { SettingsView } from './views/admin/SettingsView';

// Internal Admin Modals
import { CreateContractWizard } from './views/admin/CreateContractWizard';
import { AddVehicleModal } from './views/admin/AddVehicleModal';
import { HandoverReturnModal } from './views/admin/HandoverReturnModal';
import { SettlementModal } from './views/admin/SettlementModal';
import { PrintContractModal } from './views/admin/PrintContractModal';

const MainLayout: React.FC = () => {
  const { appMode, customerTab, isLoggedIn, currentUser, activeTab } = useApp();
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);

  const footerRef = React.useRef<HTMLDivElement>(null);
  const [footerVisible, setFooterVisible] = useState(false);
  const [isVehiclesStickyFilterActive, setIsVehiclesStickyFilterActive] = useState(false);
  const isCustomerPortal = appMode === 'customer' || (isLoggedIn && currentUser.role === 'customer');
  const shouldHideHeaderAtFooter =
    footerVisible && !(customerTab === 'vehicles' && isVehiclesStickyFilterActive);

  React.useEffect(() => {
    const footer = footerRef.current;
    if (!footer) return;
    const observer = new IntersectionObserver(([entry]) => setFooterVisible(entry.isIntersecting));
    observer.observe(footer);
    return () => observer.disconnect();
  }, [isCustomerPortal]);

  // 1. Customer Website Portal (also enforce customer role never enters admin view)
  if (isCustomerPortal) {
    return (
      <div className="relative min-h-screen bg-slate-50/80 text-slate-900 flex flex-col font-sans overflow-x-hidden selection:bg-sky-500 selection:text-white">
        {/* Subtle Ambient Liquid Glass Background Glows */}
        <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden">
          <div className="absolute -top-40 -left-40 w-[550px] h-[550px] rounded-full bg-sky-200/25 blur-3xl" />
          <div className="absolute top-1/4 -right-40 w-[600px] h-[600px] rounded-full bg-cyan-200/20 blur-3xl" />
          <div className="absolute top-2/3 -left-20 w-[500px] h-[500px] rounded-full bg-cyan-100/30 blur-3xl" />
          <div className="absolute -bottom-40 right-1/4 w-[600px] h-[600px] rounded-full bg-sky-200/20 blur-3xl" />
        </div>

        <CustomerHeader footerVisible={shouldHideHeaderAtFooter} />

        <main className={`flex-1 relative z-10 ${customerTab !== 'home' ? 'pt-24' : ''}`}>
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={customerTab}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            >
              {customerTab === 'home' && <HomeCustomerView />}
              {customerTab === 'about' && <AboutCustomerView />}
              {customerTab === 'vehicles' && (
                <VehiclesCustomerView
                  footerVisible={footerVisible}
                  onStickyFilterActiveChange={setIsVehiclesStickyFilterActive}
                />
              )}
              {customerTab === 'vehicle_detail' && <VehicleDetailCustomerView />}
              {customerTab === 'guide' && <GuideCustomerView />}
              {customerTab === 'regulations' && <RegulationsCustomerView />}
              {customerTab === 'lookup' && <LookupBookingCustomerView />}
              {customerTab === 'contact' && <ContactCustomerView />}
            </motion.div>
          </AnimatePresence>
        </main>

        <div ref={footerRef} className="relative z-[5] pb-16 sm:pb-0">
          <CustomerFooter />
        </div>

        {/* Mobile Bottom Tab Bar (< 640px) */}
        <MobileBottomNav />

        {/* Customer Modals */}
        <CustomerAuthModal />
        <AdminLoginModal />
        <BookingCheckoutModal />

        {/* Toast Notifications */}
        <ToastContainer />
      </div>
    );
  }

  // 2. Internal Staff / Admin Portal Login Gate
  if (!isLoggedIn) {
    return (
      <>
        <LoginView />
        <ToastContainer />
      </>
    );
  }

  // 3. Internal Staff / Admin Portal Main Dashboard
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col font-sans">
      <div className="flex-1 flex overflow-hidden">
        {/* Navigation Sidebar */}
        <Sidebar
          isMobileOpen={isMobileSidebarOpen}
          onCloseMobile={() => setIsMobileSidebarOpen(false)}
        />

        {/* Content Viewport */}
        <div className="flex-1 lg:pl-64 flex flex-col min-w-0 min-h-screen">
          <Header onOpenMobileSidebar={() => setIsMobileSidebarOpen(true)} />

          <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto overflow-y-auto">
            {activeTab === 'dashboard' && <DashboardView />}
            {activeTab === 'fleet' && <FleetView />}
            {activeTab === 'schedule' && <ScheduleView />}
            {activeTab === 'contracts' && <ContractsView />}
            {activeTab === 'customers' && <CustomersView />}
            {activeTab === 'maintenance' && <MaintenanceView />}
            {activeTab === 'finance' && <FinanceReportView />}
            {activeTab === 'settings' && <SettingsView />}
          </main>
        </div>
      </div>

      {/* Internal Management Modals */}
      <CreateContractWizard />
      <AddVehicleModal />
      <HandoverReturnModal />
      <SettlementModal />
      <PrintContractModal />

      {/* Toast notifications */}
      <ToastContainer />
    </div>
  );
};

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <AppProvider>
        <MainLayout />
      </AppProvider>
    </MotionConfig>
  );
}
