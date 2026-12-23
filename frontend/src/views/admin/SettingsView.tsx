import React, { useState, useEffect, useCallback } from 'react';
import { useApp } from '../../context/AppContext';
import { PickupPolicy } from '../../types';
import { fetchPickupPolicyApi, updatePickupPolicyApi } from '../../services/api';
import {
  Settings,
  Store,
  DollarSign,
  Wrench,
  ShieldCheck,
  History,
  Save,
  RotateCcw,
  Check,
  UserCheck,
  Clock,
  Loader2,
  AlertCircle
} from 'lucide-react';
import { formatDateTime } from '../../utils/formatters';

export const SettingsView: React.FC = () => {
  const { settings, updateSettings, users, activityLogs, resetToSampleData, showToast, currentUser } = useApp();

  const [activeSubTab, setActiveSubTab] = useState<'store' | 'pickup_policy' | 'pricing' | 'maintenance' | 'roles' | 'logs'>('store');

  // Pickup policy states (live from GET /api/pickup-policy & PUT /api/pickup-policy)
  const [pickupPolicy, setPickupPolicy] = useState<PickupPolicy | null>(null);
  const [policyLoading, setPolicyLoading] = useState(false);
  const [policySaving, setPolicySaving] = useState(false);
  const [policyError, setPolicyError] = useState('');

  const loadPickupPolicy = useCallback(async () => {
    setPolicyLoading(true);
    setPolicyError('');
    try {
      const data = await fetchPickupPolicyApi();
      setPickupPolicy(data);
    } catch (err: unknown) {
      setPolicyError(
        err instanceof Error && err.message ? err.message : 'Không thể tải chính sách đặt và nhận xe.'
      );
    } finally {
      setPolicyLoading(false);
    }
  }, []);

  useEffect(() => {
    if (activeSubTab === 'pickup_policy') {
      void loadPickupPolicy();
    }
  }, [activeSubTab, loadPickupPolicy]);

  const handleSavePickupPolicy = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pickupPolicy || policySaving) return;

    const {
      warningMinutes,
      noShowMinutes,
      fullHours,
      partialHours,
      fullPercent,
      partialPercent,
      latePercent
    } = pickupPolicy;

    if (warningMinutes < 1 || warningMinutes > 1440 || noShowMinutes < 1 || noShowMinutes > 1440) {
      setPolicyError('Ngưỡng phút cảnh báo và không đến phải nằm trong khoảng 1 đến 1440 phút.');
      return;
    }
    if (noShowMinutes <= warningMinutes) {
      setPolicyError('Ngưỡng đánh dấu không đến phải lớn hơn ngưỡng cảnh báo trễ.');
      return;
    }
    if (fullHours < 1 || fullHours > 720 || partialHours < 1 || partialHours > 720) {
      setPolicyError('Mốc giờ hoàn cọc phải nằm trong khoảng 1 đến 720 giờ.');
      return;
    }
    if (fullHours <= partialHours) {
      setPolicyError('Mốc giờ hoàn toàn bộ phải lớn hơn mốc giờ hoàn một phần.');
      return;
    }
    if (
      fullPercent < 0 || fullPercent > 100 ||
      partialPercent < 0 || partialPercent > 100 ||
      latePercent < 0 || latePercent > 100
    ) {
      setPolicyError('Tỷ lệ hoàn cọc phải nằm trong khoảng 0% đến 100%.');
      return;
    }
    if (!(fullPercent >= partialPercent && partialPercent >= latePercent)) {
      setPolicyError('Tỷ lệ hoàn cọc phải giảm dần: Hoàn toàn bộ >= Hoàn một phần >= Hủy muộn/Không đến.');
      return;
    }

    setPolicySaving(true);
    setPolicyError('');
    try {
      const updated = await updatePickupPolicyApi(pickupPolicy);
      setPickupPolicy(updated);
      showToast(`Đã lưu chính sách đặt & nhận xe (phiên bản v${updated.version}).`, 'success');
    } catch (err: unknown) {
      const msg =
        err instanceof Error && err.message
          ? err.message
          : 'Không thể lưu chính sách đặt và nhận xe.';
      setPolicyError(msg);
      showToast(msg, 'error');
    } finally {
      setPolicySaving(false);
    }
  };

  // Form states
  const [storeName, setStoreName] = useState(settings.storeName);
  const [address, setAddress] = useState(settings.address);
  const [hotline, setHotline] = useState(settings.hotline);
  const [email, setEmail] = useState(settings.email);
  const [city, setCity] = useState(settings.city);
  const [bankName, setBankName] = useState(settings.bankName);
  const [bankAccount, setBankAccount] = useState(settings.bankAccount);
  const [bankAccountName, setBankAccountName] = useState(settings.bankAccountName);

  const [bufferHours, setBufferHours] = useState(settings.bufferHours);
  const [hourlyOverdueRateCar, setHourlyOverdueRateCar] = useState(settings.hourlyOverdueRateCar);
  const [hourlyOverdueRateBike, setHourlyOverdueRateBike] = useState(settings.hourlyOverdueRateBike);

  const [maintenanceKmThreshold, setMaintenanceKmThreshold] = useState(settings.maintenanceKmThreshold);
  const [maintenanceDaysThreshold, setMaintenanceDaysThreshold] = useState(settings.maintenanceDaysThreshold);

  const handleSaveStore = (e: React.FormEvent) => {
    e.preventDefault();
    updateSettings({
      storeName,
      address,
      hotline,
      email,
      city,
      bankName,
      bankAccount,
      bankAccountName
    });
  };

  const handleSavePricing = (e: React.FormEvent) => {
    e.preventDefault();
    updateSettings({
      bufferHours,
      hourlyOverdueRateCar,
      hourlyOverdueRateBike
    });
  };

  const handleSaveMaintenance = (e: React.FormEvent) => {
    e.preventDefault();
    updateSettings({
      maintenanceKmThreshold,
      maintenanceDaysThreshold
    });
  };

  return (
    <div className="space-y-5">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight">Cài đặt hệ thống</h2>
          <p className="text-sm text-slate-500">
            Cấu hình thông tin cửa hàng, quy tắc phụ phí, ngưỡng bảo dưỡng và phân quyền
          </p>
        </div>

        <button
          onClick={resetToSampleData}
          className="inline-flex items-center justify-center gap-1.5 px-3 py-2 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold rounded-xl shadow-2xs text-xs cursor-pointer active:scale-95 transition-all"
        >
          <RotateCcw className="w-3.5 h-3.5 text-sky-600" />
          <span>Đồng bộ lại từ Database</span>
        </button>
      </div>

      {/* Navigation Subtabs */}
      <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg w-fit text-xs font-bold">
        <button
          onClick={() => setActiveSubTab('store')}
          className={`px-3 py-1.5 rounded-md transition-all cursor-pointer ${
            activeSubTab === 'store' ? 'bg-white text-blue-700 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          Thông tin cửa hàng
        </button>
        <button
          onClick={() => setActiveSubTab('pickup_policy')}
          className={`px-3 py-1.5 rounded-md transition-all cursor-pointer ${
            activeSubTab === 'pickup_policy' ? 'bg-white text-blue-700 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          Chính sách đặt &amp; nhận xe
        </button>
        <button
          onClick={() => setActiveSubTab('pricing')}
          className={`px-3 py-1.5 rounded-md transition-all ${
            activeSubTab === 'pricing' ? 'bg-white text-blue-700 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          Bảng giá & Phụ phí
        </button>
        <button
          onClick={() => setActiveSubTab('maintenance')}
          className={`px-3 py-1.5 rounded-md transition-all ${
            activeSubTab === 'maintenance' ? 'bg-white text-blue-700 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          Ngưỡng nhắc bảo trì
        </button>
        <button
          onClick={() => setActiveSubTab('roles')}
          className={`px-3 py-1.5 rounded-md transition-all ${
            activeSubTab === 'roles' ? 'bg-white text-blue-700 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          Tài khoản & Phân quyền
        </button>
        <button
          onClick={() => setActiveSubTab('logs')}
          className={`px-3 py-1.5 rounded-md transition-all ${
            activeSubTab === 'logs' ? 'bg-white text-blue-700 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          Nhật ký thao tác ({activityLogs.length})
        </button>
      </div>

      {/* Subtab: Pickup & Cancellation Policy */}
      {activeSubTab === 'pickup_policy' && (
        <form
          onSubmit={handleSavePickupPolicy}
          className="bg-white p-6 rounded-xl border border-slate-200 shadow-2xs space-y-5 max-w-2xl"
        >
          <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-100">
            <div>
              <h3 className="font-extrabold text-sm text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                <Clock className="w-4 h-4 text-sky-600" />
                <span>Chính sách đặt cọc, nhận xe trễ &amp; hoàn cọc</span>
              </h3>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Cấu hình áp dụng cho các đơn đặt giữ chỗ mới. Tiền cọc đảm bảo khi nhận xe luôn tách riêng.
              </p>
            </div>
            {pickupPolicy && (
              <span className="text-[11px] font-mono font-bold px-2 py-0.5 rounded bg-sky-50 text-sky-800 border border-sky-200 shrink-0">
                v{pickupPolicy.version}
              </span>
            )}
          </div>

          {policyLoading ? (
            <div className="py-6 flex items-center justify-center gap-2 text-xs text-slate-500">
              <Loader2 className="w-4 h-4 animate-spin text-sky-600" />
              <span>Đang tải chính sách từ máy chủ...</span>
            </div>
          ) : pickupPolicy ? (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div>
                  <label htmlFor="policy-warning-min" className="block font-bold text-slate-700 mb-1">
                    Cảnh báo nhận xe trễ (phút, 1–1440)
                  </label>
                  <input
                    id="policy-warning-min"
                    type="number"
                    min={1}
                    max={1440}
                    required
                    value={pickupPolicy.warningMinutes}
                    onChange={(e) =>
                      setPickupPolicy({ ...pickupPolicy, warningMinutes: Number(e.target.value) })
                    }
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs font-mono"
                  />
                </div>
                <div>
                  <label htmlFor="policy-noshow-min" className="block font-bold text-slate-700 mb-1">
                    Ngưỡng đánh dấu không đến (phút, &gt; cảnh báo)
                  </label>
                  <input
                    id="policy-noshow-min"
                    type="number"
                    min={2}
                    max={1440}
                    required
                    value={pickupPolicy.noShowMinutes}
                    onChange={(e) =>
                      setPickupPolicy({ ...pickupPolicy, noShowMinutes: Number(e.target.value) })
                    }
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs font-mono"
                  />
                </div>
                <div>
                  <label htmlFor="policy-full-hours" className="block font-bold text-slate-700 mb-1">
                    Hủy trước mốc hoàn cao nhất (giờ, 1–720)
                  </label>
                  <input
                    id="policy-full-hours"
                    type="number"
                    min={2}
                    max={720}
                    required
                    value={pickupPolicy.fullHours}
                    onChange={(e) =>
                      setPickupPolicy({ ...pickupPolicy, fullHours: Number(e.target.value) })
                    }
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs font-mono"
                  />
                </div>
                <div>
                  <label htmlFor="policy-partial-hours" className="block font-bold text-slate-700 mb-1">
                    Hủy trước mốc hoàn một phần (giờ, &lt; mốc trên)
                  </label>
                  <input
                    id="policy-partial-hours"
                    type="number"
                    min={1}
                    max={719}
                    required
                    value={pickupPolicy.partialHours}
                    onChange={(e) =>
                      setPickupPolicy({ ...pickupPolicy, partialHours: Number(e.target.value) })
                    }
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs pt-2 border-t border-slate-100">
                <div>
                  <label htmlFor="policy-full-pct" className="block font-bold text-slate-700 mb-1">
                    Hoàn trước &ge; {pickupPolicy.fullHours}h (%)
                  </label>
                  <input
                    id="policy-full-pct"
                    type="number"
                    min={0}
                    max={100}
                    required
                    value={pickupPolicy.fullPercent}
                    onChange={(e) =>
                      setPickupPolicy({ ...pickupPolicy, fullPercent: Number(e.target.value) })
                    }
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs font-mono"
                  />
                </div>
                <div>
                  <label htmlFor="policy-partial-pct" className="block font-bold text-slate-700 mb-1">
                    Hoàn {pickupPolicy.partialHours}–{pickupPolicy.fullHours}h (%)
                  </label>
                  <input
                    id="policy-partial-pct"
                    type="number"
                    min={0}
                    max={100}
                    required
                    value={pickupPolicy.partialPercent}
                    onChange={(e) =>
                      setPickupPolicy({ ...pickupPolicy, partialPercent: Number(e.target.value) })
                    }
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs font-mono"
                  />
                </div>
                <div>
                  <label htmlFor="policy-late-pct" className="block font-bold text-slate-700 mb-1">
                    Hủy muộn / Không đến (%)
                  </label>
                  <input
                    id="policy-late-pct"
                    type="number"
                    min={0}
                    max={100}
                    required
                    value={pickupPolicy.latePercent}
                    onChange={(e) =>
                      setPickupPolicy({ ...pickupPolicy, latePercent: Number(e.target.value) })
                    }
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs font-mono"
                  />
                </div>
              </div>

              {policyError && (
                <div role="alert" className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-700 font-semibold flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{policyError}</span>
                </div>
              )}

              <div className="flex items-center justify-between gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => void loadPickupPolicy()}
                  className="px-3 py-2 text-xs font-bold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
                >
                  Tải lại
                </button>
                <button
                  type="submit"
                  disabled={policySaving || currentUser.role !== 'admin'}
                  title={currentUser.role !== 'admin' ? 'Chỉ tài khoản Quản trị viên (Admin) được lưu chính sách' : undefined}
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs font-bold rounded-xl shadow-xs cursor-pointer"
                >
                  {policySaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                  <span>{policySaving ? 'Đang lưu...' : 'Lưu chính sách'}</span>
                </button>
              </div>
            </>
          ) : (
            <div className="p-4 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-700 space-y-2">
              <p className="font-semibold">{policyError || 'Không thể tải chính sách.'}</p>
              <button
                type="button"
                onClick={() => void loadPickupPolicy()}
                className="px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-slate-700 font-bold cursor-pointer"
              >
                Thử lại
              </button>
            </div>
          )}
        </form>
      )}

      {/* Subtab 1: Store Information */}
      {activeSubTab === 'store' && (
        <form onSubmit={handleSaveStore} className="bg-white p-6 rounded-xl border border-slate-200 shadow-2xs space-y-4 max-w-2xl">
          <h3 className="font-extrabold text-sm text-slate-900 uppercase tracking-wider pb-2 border-b border-slate-100">
            Hồ sơ cửa hàng dịch vụ cho thuê
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div className="sm:col-span-2">
              <label className="block font-bold text-slate-700 mb-1">Tên cửa hàng *</label>
              <input
                type="text"
                required
                value={storeName}
                onChange={(e) => setStoreName(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block font-bold text-slate-700 mb-1">Địa chỉ văn phòng / bãi giữ xe *</label>
              <input
                type="text"
                required
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Hotline liên hệ *</label>
              <input
                type="text"
                required
                value={hotline}
                onChange={(e) => setHotline(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Thành phố du lịch</label>
              <input
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs"
              />
            </div>
          </div>

          <h4 className="font-bold text-xs text-slate-900 uppercase tracking-wider pt-3 pb-1 border-b border-slate-100">
            Tài khoản ngân hàng nhận tiền cọc & thanh toán
          </h4>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div>
              <label className="block font-bold text-slate-700 mb-1">Ngân hàng</label>
              <input
                type="text"
                value={bankName}
                onChange={(e) => setBankName(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Số tài khoản</label>
              <input
                type="text"
                value={bankAccount}
                onChange={(e) => setBankAccount(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs font-mono font-bold"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Tên chủ tài khoản</label>
              <input
                type="text"
                value={bankAccountName}
                onChange={(e) => setBankAccountName(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs uppercase"
              />
            </div>
          </div>

          <div className="pt-3 flex justify-end">
            <button
              type="submit"
              className="px-4 py-2 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-sm flex items-center gap-1.5"
            >
              <Save className="w-3.5 h-3.5" />
              <span>Lưu thông tin cửa hàng</span>
            </button>
          </div>
        </form>
      )}

      {/* Subtab 2: Pricing & Policies */}
      {activeSubTab === 'pricing' && (
        <form onSubmit={handleSavePricing} className="bg-white p-6 rounded-xl border border-slate-200 shadow-2xs space-y-4 max-w-2xl">
          <h3 className="font-extrabold text-sm text-slate-900 uppercase tracking-wider pb-2 border-b border-slate-100">
            Quy định cước phí & Giờ đệm
          </h3>

          <div className="space-y-3 text-xs">
            <div>
              <label className="block font-bold text-slate-700 mb-1">
                Thời gian kiểm tra & vệ sinh giữa hai lượt thuê (Giờ đệm):
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min="0"
                  max="12"
                  value={bufferHours}
                  onChange={(e) => setBufferHours(Number(e.target.value))}
                  className="w-24 px-3 py-2 border border-slate-200 rounded-lg text-xs font-mono"
                />
                <span className="text-slate-500 font-medium">giờ (giúp xe được rửa và kiểm tra trước lượt kế tiếp)</span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Phí trễ hạn xe ô tô (/giờ):
                </label>
                <input
                  type="number"
                  step="10000"
                  value={hourlyOverdueRateCar}
                  onChange={(e) => setHourlyOverdueRateCar(Number(e.target.value))}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs font-mono font-bold text-blue-700"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Phí trễ hạn xe máy (/giờ):
                </label>
                <input
                  type="number"
                  step="5000"
                  value={hourlyOverdueRateBike}
                  onChange={(e) => setHourlyOverdueRateBike(Number(e.target.value))}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs font-mono font-bold text-blue-700"
                />
              </div>
            </div>
          </div>

          <div className="pt-3 flex justify-end">
            <button
              type="submit"
              className="px-4 py-2 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-sm flex items-center gap-1.5"
            >
              <Save className="w-3.5 h-3.5" />
              <span>Cập nhật bảng giá & quy định</span>
            </button>
          </div>
        </form>
      )}

      {/* Subtab 3: Maintenance Thresholds */}
      {activeSubTab === 'maintenance' && (
        <form onSubmit={handleSaveMaintenance} className="bg-white p-6 rounded-xl border border-slate-200 shadow-2xs space-y-4 max-w-2xl">
          <h3 className="font-extrabold text-sm text-slate-900 uppercase tracking-wider pb-2 border-b border-slate-100">
            Ngưỡng nhắc bảo trì kỹ thuật
          </h3>

          <div className="space-y-3 text-xs">
            <div>
              <label className="block font-bold text-slate-700 mb-1">
                Ngưỡng km nhắc thay dầu / bảo dưỡng định kỳ:
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  step="500"
                  value={maintenanceKmThreshold}
                  onChange={(e) => setMaintenanceKmThreshold(Number(e.target.value))}
                  className="w-32 px-3 py-2 border border-slate-200 rounded-lg text-xs font-mono"
                />
                <span className="text-slate-500 font-medium">km (kể từ lần bảo dưỡng gần nhất)</span>
              </div>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">
                Ngưỡng số ngày nhắc bảo dưỡng định kỳ:
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  step="10"
                  value={maintenanceDaysThreshold}
                  onChange={(e) => setMaintenanceDaysThreshold(Number(e.target.value))}
                  className="w-32 px-3 py-2 border border-slate-200 rounded-lg text-xs font-mono"
                />
                <span className="text-slate-500 font-medium">ngày (điều kiện ngày hoặc km đạt trước)</span>
              </div>
            </div>
          </div>

          <div className="pt-3 flex justify-end">
            <button
              type="submit"
              className="px-4 py-2 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-sm flex items-center gap-1.5"
            >
              <Save className="w-3.5 h-3.5" />
              <span>Lưu cấu hình bảo trì</span>
            </button>
          </div>
        </form>
      )}

      {/* Subtab 4: Accounts and Role Matrix */}
      {activeSubTab === 'roles' && (
        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-2xs space-y-4">
          <h3 className="font-extrabold text-sm text-slate-900 uppercase tracking-wider pb-2 border-b border-slate-100">
            Danh sách tài khoản & Bảng phân quyền nghiệp vụ
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            {users.length === 0 ? (
              <p className="text-slate-400 italic col-span-3 py-4 text-center">Chưa tải được danh sách tài khoản từ máy chủ.</p>
            ) : (
              users.map((u) => (
                <div key={u.id} className="p-4 rounded-xl border border-slate-200 bg-slate-50 space-y-2">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-full bg-blue-600 text-white font-bold flex items-center justify-center text-xs">
                      {u.name.charAt(0)}
                    </div>
                    <div>
                      <h4 className="font-bold text-slate-900">{u.name}</h4>
                      <span className="text-[11px] font-semibold text-blue-700">{u.roleTitle}</span>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-slate-200/80 space-y-1 text-slate-600 text-[11px]">
                    <p>• Tên đăng nhập: <strong className="font-mono">{u.username}</strong></p>
                    <p>• Số điện thoại: <strong>{u.phone}</strong></p>
                    <p>
                      • Quyền hạn:{' '}
                      {u.role === 'admin'
                        ? 'Toàn quyền (Quản trị, xem tài chính, xóa sửa, xem CCCD)'
                        : u.role === 'staff'
                        ? 'Tạo hợp đồng, giao nhận xe, quyết toán, xem CCCD'
                        : u.role === 'customer'
                        ? 'Đặt xe trực tuyến và tra cứu lịch sử thuê cá nhân'
                        : 'Bảo trì, sửa chữa, xem hiện trạng kỹ thuật xe'}
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Subtab 5: Activity Logs */}
      {activeSubTab === 'logs' && (
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-2xs">
          <div className="p-4 border-b border-slate-200 flex items-center justify-between">
            <h3 className="font-extrabold text-sm text-slate-900">
              Nhật ký hoạt động hệ thống (Audit Trail)
            </h3>
            <span className="text-xs text-slate-500 font-medium">Ghi lại toàn bộ hành động người dùng</span>
          </div>

          <div className="divide-y divide-slate-100 text-xs max-h-96 overflow-y-auto">
            {activityLogs.map((log) => (
              <div key={log.id} className="p-3.5 hover:bg-slate-50 flex items-center justify-between gap-4">
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-slate-900">{log.action}</span>
                    <span className="font-semibold text-blue-600">bởi {log.actor}</span>
                  </div>
                  <p className="text-slate-600 text-xs">{log.details}</p>
                </div>
                <span className="font-mono text-slate-400 text-[11px] shrink-0">
                  {formatDateTime(log.timestamp)}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
