import React, { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import { useApp } from '../../context/AppContext';
import { Vehicle, Customer, SurchargeItem } from '../../types';
import {
  X,
  Check,
  Calendar,
  Clock,
  Car,
  Trash2,
  ArrowRight,
  ArrowLeft,
  ShieldCheck,
  Search,
  Loader2,
  RefreshCw,
  AlertCircle,
  Upload,
  Image as ImageIcon,
  Info,
  MapPin
} from 'lucide-react';
import {
  formatVND,
  formatDateTime,
  calculateBillableUnits,
  getVehicleMonthlyPrice,
  getPricingUnitLabel,
  getPricingTypeLabel
} from '../../utils/formatters';
import {
  CustomerOption,
  fetchCustomerOptionsApi,
  fetchCustomerByIdApi
} from '../../services/api';
import {
  WizardFieldKey,
  WizardFieldErrors,
  WizardLocationType,
  DEFAULT_SURCHARGE_AMOUNT_INPUT,
  parseLocalDateTime,
  formatVndDigitsInput,
  parseVndMoneyInput,
  parseStrictNonNegativeInt,
  formatWizardLocationString,
  locationRequiresAddress,
  matchesCustomerOption,
  normalizeSearchName,
  validateStep1Fields,
  validateStep2Fields,
  validateSurchargeDraftFields,
  validateStep4Fields,
  getFirstErrorField
} from './createContractValidation';

const LOCATION_TYPE_OPTIONS: Array<{ value: WizardLocationType; label: string }> = [
  { value: 'store', label: 'Tại cửa hàng' },
  { value: 'airport', label: 'Sân bay Cam Ranh' },
  { value: 'hotel', label: 'Khách sạn / Nơi lưu trú' },
  { value: 'other', label: 'Địa chỉ khác' }
];

type WizardPricingType = 'daily' | 'monthly';

type DocumentSlotKey = 'idFront' | 'idBack' | 'licenseFront' | 'licenseBack';

interface DocumentPreviewItem {
  url: string;
  fileName: string;
}

const DOCUMENT_GROUPS: Array<{
  title: string;
  slots: Array<{ key: DocumentSlotKey; inputId: string; sideLabel: string }>;
}> = [
  {
    title: 'CCCD / Hộ chiếu',
    slots: [
      { key: 'idFront', inputId: 'wizard-doc-id-front', sideLabel: 'Mặt trước' },
      { key: 'idBack', inputId: 'wizard-doc-id-back', sideLabel: 'Mặt sau' }
    ]
  },
  {
    title: 'Giấy phép lái xe',
    slots: [
      { key: 'licenseFront', inputId: 'wizard-doc-license-front', sideLabel: 'Mặt trước' },
      { key: 'licenseBack', inputId: 'wizard-doc-license-back', sideLabel: 'Mặt sau' }
    ]
  }
];

const isValidDocumentImageFile = (file: File): boolean => {
  if (file.type) {
    return file.type === 'image/jpeg' || file.type === 'image/png';
  }
  return /\.(jpe?g|png)$/i.test(file.name);
};

const TIME_SLOTS_24H: string[] = Array.from({ length: 48 }, (_, idx) => {
  const hour = String(Math.floor(idx / 2)).padStart(2, '0');
  const minute = idx % 2 === 0 ? '00' : '30';
  return `${hour}:${minute}`;
});

const DAILY_QUICK_OPTIONS = [1, 2, 3, 5, 7];
const MONTHLY_QUICK_OPTIONS = [1, 2, 3, 6];

const formatLocalDateInput = (d: Date): string => {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

const formatLocalTimeSlot = (d: Date): string => {
  const pad = (n: number) => String(n).padStart(2, '0');
  const minute = d.getMinutes() >= 30 ? '30' : '00';
  return `${pad(d.getHours())}:${minute}`;
};

const addDaysToDateInput = (dateStr: string, daysToAdd: number): string => {
  const parsed = parseLocalDateTime(dateStr, '12:00');
  if (!parsed) return dateStr;
  parsed.setDate(parsed.getDate() + daysToAdd);
  return formatLocalDateInput(parsed);
};

export const CreateContractWizard: React.FC = () => {
  const {
    isCreateContractOpen,
    setIsCreateContractOpen,
    vehicles,
    settings,
    addCustomerAsync,
    createContract,
    checkVehicleAvailability
  } = useApp();

  const getDefaultDateTimeParts = () => {
    const start = new Date();
    start.setHours(start.getHours() + 1, 0, 0, 0);
    const end = new Date(start);
    end.setDate(end.getDate() + 2);
    return {
      pickupDate: formatLocalDateInput(start),
      pickupTime: formatLocalTimeSlot(start),
      returnDate: formatLocalDateInput(end),
      returnTime: formatLocalTimeSlot(end)
    };
  };

  const [step, setStep] = useState<number>(1);

  // Step 1: Vehicle & Duration (chỉ Theo ngày / Theo tháng, tách ngày & giờ 24h HH:mm)
  const [selectedVehicleId, setSelectedVehicleId] = useState<string>('');
  const [pricingType, setPricingType] = useState<WizardPricingType>('daily');
  const [pickupDate, setPickupDate] = useState<string>(() => getDefaultDateTimeParts().pickupDate);
  const [pickupTime, setPickupTime] = useState<string>(() => getDefaultDateTimeParts().pickupTime);
  const [returnDate, setReturnDate] = useState<string>(() => getDefaultDateTimeParts().returnDate);
  const [returnTime, setReturnTime] = useState<string>(() => getDefaultDateTimeParts().returnTime);
  const [pickupLocationType, setPickupLocationType] = useState<WizardLocationType>('store');
  const [pickupAddress, setPickupAddress] = useState<string>('');
  const [sameReturnLocation, setSameReturnLocation] = useState<boolean>(true);
  const [returnLocationType, setReturnLocationType] = useState<WizardLocationType>('store');
  const [returnAddress, setReturnAddress] = useState<string>('');
  const [deliveryFeeInput, setDeliveryFeeInput] = useState<string>('0');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  // Step 2: Customer (Combobox tìm kiếm khách từ DB qua /api/customers/options & /api/customers/{id})
  const [isNewCustomer, setIsNewCustomer] = useState<boolean>(false);
  const [selectedCustomerId, setSelectedCustomerId] = useState<string>('');
  const [selectedCustomerOption, setSelectedCustomerOption] = useState<CustomerOption | null>(null);
  const [selectedCustomerDetail, setSelectedCustomerDetail] = useState<Customer | null>(null);
  const [customerDetailState, setCustomerDetailState] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [customerDetailError, setCustomerDetailError] = useState<string>('');

  const [customerSearchResults, setCustomerSearchResults] = useState<CustomerOption[]>([]);
  const [customerOptionsState, setCustomerOptionsState] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [customerOptionsError, setCustomerOptionsError] = useState<string>('');
  const [customerNotFoundMessage, setCustomerNotFoundMessage] = useState<string>('');
  const [customerSearchInput, setCustomerSearchInput] = useState<string>('');
  const [isCustomerDropdownOpen, setIsCustomerDropdownOpen] = useState<boolean>(false);
  const [highlightedOptionIndex, setHighlightedOptionIndex] = useState<number>(0);

  const comboboxContainerRef = useRef<HTMLDivElement | null>(null);
  const optionItemRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const optionsAbortRef = useRef<AbortController | null>(null);
  const optionsReqSeqRef = useRef<number>(0);
  const detailAbortRef = useRef<AbortController | null>(null);
  const detailReqSeqRef = useRef<number>(0);

  const [custName, setCustName] = useState<string>('');
  const [custPhone, setCustPhone] = useState<string>('');
  const [custIdNumber, setCustIdNumber] = useState<string>('');
  const [custLicense, setCustLicense] = useState<string>('');
  const [custAddress, setCustAddress] = useState<string>('');

  // Step 3: Xem tạm ảnh hai mặt giấy tờ (chỉ dùng object URL tại máy, không upload, không lưu)
  const [docPreviews, setDocPreviews] = useState<Partial<Record<DocumentSlotKey, DocumentPreviewItem>>>({});
  const [docErrors, setDocErrors] = useState<Partial<Record<DocumentSlotKey, string>>>({});
  const docPreviewsRef = useRef<Partial<Record<DocumentSlotKey, DocumentPreviewItem>>>({});
  const docInputRefs = useRef<Partial<Record<DocumentSlotKey, HTMLInputElement | null>>>({});
  const prevCustomerIdentityRef = useRef<string>('existing:');
  const [documentNotes, setDocumentNotes] = useState<string>('');

  // Step 4: Pricing & Deposit (giữ dạng chuỗi để phát hiện rõ ô rỗng / số không hợp lệ, không nhảy con trỏ khi gõ)
  const [depositInput, setDepositInput] = useState<string>('');
  const [depositAutoVehicleType, setDepositAutoVehicleType] = useState<'car' | 'motorbike' | null>(null);
  const [discountInput, setDiscountInput] = useState<string>('0');
  const [surcharges, setSurcharges] = useState<SurchargeItem[]>([]);
  const [surchargeReason, setSurchargeReason] = useState<string>('');
  const [surchargeAmountInput, setSurchargeAmountInput] = useState<string>(DEFAULT_SURCHARGE_AMOUNT_INPUT);
  const [surchargeAmountTouched, setSurchargeAmountTouched] = useState<boolean>(false);
  const [initialAmountPaidInput, setInitialAmountPaidInput] = useState<string>('0');
  const [contractNote, setContractNote] = useState<string>('');

  // Per-field validation errors & auto-scroll/focus request
  const [fieldErrors, setFieldErrors] = useState<WizardFieldErrors>({});
  const [focusRequest, setFocusRequest] = useState<{
    field: WizardFieldKey;
    step: number;
    seq: number;
  } | null>(null);
  const focusSeqRef = useRef<number>(0);

  const bodyScrollRef = useRef<HTMLDivElement | null>(null);
  const fieldRefs = useRef<Partial<Record<WizardFieldKey, HTMLElement | null>>>({});

  const setFieldRef = (key: WizardFieldKey) => (el: HTMLElement | null) => {
    fieldRefs.current[key] = el;
  };

  const requestFocusField = (targetStep: number, field: WizardFieldKey) => {
    focusSeqRef.current += 1;
    setFocusRequest({ field, step: targetStep, seq: focusSeqRef.current });
  };

  const loadCustomerDetail = useCallback(async (id: string) => {
    if (detailAbortRef.current) {
      detailAbortRef.current.abort();
      detailAbortRef.current = null;
    }
    const controller = new AbortController();
    detailAbortRef.current = controller;
    const seq = ++detailReqSeqRef.current;

    setCustomerDetailState('loading');
    setCustomerDetailError('');
    setSelectedCustomerDetail(null);

    try {
      const detail = await fetchCustomerByIdApi(id, controller.signal);
      if (controller.signal.aborted || seq !== detailReqSeqRef.current) return;
      setSelectedCustomerDetail(detail);
      setCustomerDetailState('success');
    } catch (err: unknown) {
      if (controller.signal.aborted || seq !== detailReqSeqRef.current) return;
      const message =
        err instanceof Error && err.message
          ? err.message
          : 'Không thể tải thông tin chi tiết khách hàng.';
      setSelectedCustomerDetail(null);
      setCustomerDetailError(message);
      setCustomerDetailState('error');
    } finally {
      if (detailAbortRef.current === controller) {
        detailAbortRef.current = null;
      }
    }
  }, []);

  // Chỉ hủy request tìm khách đang chạy khi rời bước 2 hoặc chuyển sang Khách hàng mới (không tự tải khi mở bước 2)
  useEffect(() => {
    if (!isCreateContractOpen || step !== 2 || isNewCustomer) {
      if (optionsAbortRef.current) {
        optionsAbortRef.current.abort();
        optionsAbortRef.current = null;
      }
      optionsReqSeqRef.current += 1;
      setCustomerOptionsState((prev) => (prev === 'loading' ? 'idle' : prev));
    }
  }, [isCreateContractOpen, step, isNewCustomer]);

  // Đóng danh sách gợi ý khách hàng sau khi sự kiện click ngoài combobox đã hoàn tất (tránh mousedown làm co/dịch modal mất click vào nút)
  useEffect(() => {
    if (!isCustomerDropdownOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      const container = comboboxContainerRef.current;
      if (!container) return;
      const path = typeof e.composedPath === 'function' ? e.composedPath() : [];
      if (path.includes(container) || container.contains(e.target as Node)) {
        return;
      }
      setIsCustomerDropdownOpen(false);
    };
    document.addEventListener('click', handleClickOutside);
    return () => document.removeEventListener('click', handleClickOutside);
  }, [isCustomerDropdownOpen]);

  const clearAllDocumentPreviews = useCallback(() => {
    const current = docPreviewsRef.current;
    (Object.keys(current) as DocumentSlotKey[]).forEach((key) => {
      const item = current[key];
      if (item?.url) {
        URL.revokeObjectURL(item.url);
      }
    });
    docPreviewsRef.current = {};
    (Object.keys(docInputRefs.current) as DocumentSlotKey[]).forEach((key) => {
      const inputEl = docInputRefs.current[key];
      if (inputEl) {
        inputEl.value = '';
      }
    });
    setDocPreviews({});
    setDocErrors({});
  }, []);

  const handleSelectDocumentFile = (slot: DocumentSlotKey, file: File | null) => {
    const inputEl = docInputRefs.current[slot];
    if (inputEl) {
      inputEl.value = '';
    }
    if (!file) return;

    if (!isValidDocumentImageFile(file)) {
      setDocErrors((prev) => ({
        ...prev,
        [slot]: 'Chỉ hỗ trợ tệp ảnh định dạng JPG hoặc PNG.'
      }));
      return;
    }

    if (file.size <= 0) {
      setDocErrors((prev) => ({
        ...prev,
        [slot]: 'Tệp ảnh trống hoặc không hợp lệ.'
      }));
      return;
    }

    const oldUrl = docPreviewsRef.current[slot]?.url;
    if (oldUrl) {
      URL.revokeObjectURL(oldUrl);
    }

    const nextItem: DocumentPreviewItem = {
      url: URL.createObjectURL(file),
      fileName: file.name
    };
    docPreviewsRef.current = {
      ...docPreviewsRef.current,
      [slot]: nextItem
    };
    setDocPreviews((prev) => ({
      ...prev,
      [slot]: nextItem
    }));
    setDocErrors((prev) => {
      if (!prev[slot]) return prev;
      const next = { ...prev };
      delete next[slot];
      return next;
    });
  };

  const handleRemoveDocumentFile = (slot: DocumentSlotKey) => {
    const oldUrl = docPreviewsRef.current[slot]?.url;
    if (oldUrl) {
      URL.revokeObjectURL(oldUrl);
    }
    const nextRef = { ...docPreviewsRef.current };
    delete nextRef[slot];
    docPreviewsRef.current = nextRef;

    const inputEl = docInputRefs.current[slot];
    if (inputEl) {
      inputEl.value = '';
    }
    setDocPreviews((prev) => {
      const next = { ...prev };
      delete next[slot];
      return next;
    });
    setDocErrors((prev) => {
      if (!prev[slot]) return prev;
      const next = { ...prev };
      delete next[slot];
      return next;
    });
  };

  // Xóa toàn bộ ảnh xem tạm khi đổi khách hàng hoặc đổi chế độ khách có sẵn / khách mới
  useEffect(() => {
    const nextIdentity = isNewCustomer ? 'new' : `existing:${selectedCustomerId}`;
    if (prevCustomerIdentityRef.current !== nextIdentity) {
      prevCustomerIdentityRef.current = nextIdentity;
      clearAllDocumentPreviews();
    }
  }, [isNewCustomer, selectedCustomerId, clearAllDocumentPreviews]);

  // Giải phóng toàn bộ object URL khi unmount component
  useEffect(() => {
    return () => {
      const current = docPreviewsRef.current;
      (Object.keys(current) as DocumentSlotKey[]).forEach((key) => {
        const item = current[key];
        if (item?.url) {
          URL.revokeObjectURL(item.url);
        }
      });
      docPreviewsRef.current = {};
    };
  }, []);

  // Dọn focusRequest, ảnh xem tạm và các request đang chạy khi đóng hộp thoại
  useEffect(() => {
    if (!isCreateContractOpen) {
      setFocusRequest(null);
      setIsCustomerDropdownOpen(false);
      clearAllDocumentPreviews();
      if (optionsAbortRef.current) {
        optionsAbortRef.current.abort();
        optionsAbortRef.current = null;
      }
      if (detailAbortRef.current) {
        detailAbortRef.current.abort();
        detailAbortRef.current = null;
      }
    }
  }, [isCreateContractOpen, clearAllDocumentPreviews]);

  // Phát hiện các tên trùng nhau trong danh sách kết quả để hiển thị thêm mã khách hàng giúp phân biệt rõ
  const duplicateCustomerNames = useMemo(() => {
    const counts = new Map<string, number>();
    for (const opt of customerSearchResults) {
      const key = normalizeSearchName(opt.fullName);
      counts.set(key, (counts.get(key) || 0) + 1);
    }
    const dups = new Set<string>();
    counts.forEach((count, key) => {
      if (count > 1) dups.add(key);
    });
    return dups;
  }, [customerSearchResults]);

  // Cuộn mục đang được highlight bằng bàn phím vào vùng nhìn thấy của danh sách gợi ý
  useEffect(() => {
    if (!isCustomerDropdownOpen) return;
    const activeItem = optionItemRefs.current[highlightedOptionIndex];
    if (activeItem) {
      activeItem.scrollIntoView({ block: 'nearest' });
    }
  }, [highlightedOptionIndex, isCustomerDropdownOpen]);

  // Sau khi render bước chứa lỗi, tự cuộn vùng thân modal và focus đúng ô lỗi đầu tiên
  useEffect(() => {
    if (!isCreateContractOpen || !focusRequest || focusRequest.step !== step) return;

    const rafId = window.requestAnimationFrame(() => {
      const targetEl = fieldRefs.current[focusRequest.field];
      const scrollContainer = bodyScrollRef.current;
      if (targetEl) {
        if (scrollContainer) {
          const containerRect = scrollContainer.getBoundingClientRect();
          const targetRect = targetEl.getBoundingClientRect();
          const relativeTop = targetRect.top - containerRect.top + scrollContainer.scrollTop;
          const desiredScrollTop = Math.max(
            0,
            relativeTop - Math.max(16, Math.min(48, (scrollContainer.clientHeight - targetRect.height) / 3))
          );
          scrollContainer.scrollTo({ top: desiredScrollTop, behavior: 'smooth' });
        } else {
          targetEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }

        if (typeof targetEl.focus === 'function') {
          targetEl.focus({ preventScroll: true });
        }
      }

      // Dọn focusRequest sau khi đã xử lý để không tự focus lỗi cũ khi quay lại bước hoặc mở lại modal
      setFocusRequest(null);
    });

    return () => window.cancelAnimationFrame(rafId);
  }, [isCreateContractOpen, focusRequest, step]);

  if (!isCreateContractOpen) return null;

  // Selected vehicle obj
  const selectedVehicle = vehicles.find((v) => v.id === selectedVehicleId);

  // Chuyển ngày/giờ địa phương sang Date để kiểm tra hợp lệ và tạo UTC ISO khi gửi API
  const startDateObj = parseLocalDateTime(pickupDate, pickupTime);
  const endDateObj = parseLocalDateTime(returnDate, returnTime);
  const isDateTimeValid = Boolean(startDateObj && endDateObj && endDateObj.getTime() > startDateObj.getTime());
  const startIsoUtc = startDateObj ? startDateObj.toISOString() : '';
  const endIsoUtc = endDateObj ? endDateObj.toISOString() : '';

  const getVehicleRateForPackage = (v: Vehicle, pkg: WizardPricingType): number =>
    pkg === 'monthly'
      ? getVehicleMonthlyPrice(v.dailyPrice, (v as any).monthlyPrice)
      : v.dailyPrice;

  // Billable calculation
  const { units, durationText } = isDateTimeValid
    ? calculateBillableUnits(startIsoUtc, endIsoUtc, pricingType)
    : { units: 0, durationText: '—' };
  const unitRate = selectedVehicle ? getVehicleRateForPackage(selectedVehicle, pricingType) : 0;

  const baseRentalFee = units * unitRate;
  const hasOutsideStoreLocation =
    pickupLocationType !== 'store' || (!sameReturnLocation && returnLocationType !== 'store');
  const parsedDeliveryFeeForPreview = hasOutsideStoreLocation
    ? parseStrictNonNegativeInt(deliveryFeeInput)
    : 0;
  const deliveryFeeValue =
    hasOutsideStoreLocation &&
    parsedDeliveryFeeForPreview !== null &&
    parsedDeliveryFeeForPreview >= 0
      ? parsedDeliveryFeeForPreview
      : 0;
  const formattedPickupLocation = formatWizardLocationString(
    pickupLocationType,
    pickupAddress,
    settings.address
  );
  const formattedReturnLocation = sameReturnLocation
    ? formattedPickupLocation
    : formatWizardLocationString(returnLocationType, returnAddress, settings.address);

  const totalSurcharges = surcharges.reduce((sum, s) => sum + s.amount, 0);
  const parsedDiscountForPreview = parseVndMoneyInput(discountInput);
  const discountValue =
    parsedDiscountForPreview !== null && parsedDiscountForPreview >= 0
      ? parsedDiscountForPreview
      : 0;
  const parsedDepositForPreview = parseVndMoneyInput(depositInput);
  const depositValue =
    parsedDepositForPreview !== null && parsedDepositForPreview > 0 ? parsedDepositForPreview : 0;
  const parsedPaidForPreview = parseVndMoneyInput(initialAmountPaidInput);
  const initialAmountPaidValue =
    parsedPaidForPreview !== null && parsedPaidForPreview >= 0 ? parsedPaidForPreview : 0;
  const totalServiceFee = Math.max(
    0,
    baseRentalFee + deliveryFeeValue + totalSurcharges - discountValue
  );

  // Định dạng tiền tệ có dấu chấm hàng nghìn khi nhập/dán và giữ đúng vị trí con trỏ
  const handleFormattedMoneyInput = (
    e: React.ChangeEvent<HTMLInputElement>,
    applyValue: (formatted: string) => void
  ) => {
    const input = e.target;
    const rawValue = input.value;
    const caretPos = input.selectionStart ?? rawValue.length;
    const significantBefore = (rawValue.slice(0, caretPos).match(/[\d-]/g) || []).length;
    const formatted = formatVndDigitsInput(rawValue);
    applyValue(formatted);

    window.requestAnimationFrame(() => {
      if (document.activeElement !== input) return;
      let nextPos = 0;
      let seen = 0;
      while (nextPos < formatted.length && seen < significantBefore) {
        if (/[\d-]/.test(formatted[nextPos])) {
          seen += 1;
        }
        nextPos += 1;
      }
      try {
        input.setSelectionRange(nextPos, nextPos);
      } catch {
        // ignore selection errors on unsupported input types
      }
    });
  };

  // Kiểm tra nút chọn nhanh nào đang khớp chính xác khoảng thời gian hiện tại
  const activeQuickCount = (() => {
    if (!startDateObj || !endDateObj || pickupTime !== returnTime) return null;
    const diffMs = endDateObj.getTime() - startDateObj.getTime();
    const diffDays = Math.round(diffMs / (1000 * 60 * 60 * 24));
    if (diffDays <= 0) return null;
    if (pricingType === 'daily') {
      return DAILY_QUICK_OPTIONS.includes(diffDays) ? diffDays : null;
    }
    if (diffDays % 30 === 0) {
      const months = diffDays / 30;
      return MONTHLY_QUICK_OPTIONS.includes(months) ? months : null;
    }
    return null;
  })();

  // Cập nhật lại lỗi Step 1 khi người dùng chỉnh ngày/giờ/địa điểm/phí/xe (chỉ xóa lỗi đã sửa đúng, không cuộn trang)
  const syncStep1ErrorsIfPresent = (next: {
    pickupDate?: string;
    pickupTime?: string;
    returnDate?: string;
    returnTime?: string;
    pickupLocationType?: WizardLocationType;
    pickupAddress?: string;
    sameReturnLocation?: boolean;
    returnLocationType?: WizardLocationType;
    returnAddress?: string;
    deliveryFeeInput?: string;
    selectedVehicleId?: string;
  }) => {
    const keys: WizardFieldKey[] = [
      'pickupDate',
      'pickupTime',
      'returnDate',
      'returnTime',
      'pickupAddress',
      'returnAddress',
      'deliveryFee',
      'vehicle'
    ];
    if (!keys.some((k) => fieldErrors[k])) return;

    const latest = validateStep1Fields({
      pickupDate: next.pickupDate ?? pickupDate,
      pickupTime: next.pickupTime ?? pickupTime,
      returnDate: next.returnDate ?? returnDate,
      returnTime: next.returnTime ?? returnTime,
      pickupLocationType: next.pickupLocationType ?? pickupLocationType,
      pickupAddress: next.pickupAddress ?? pickupAddress,
      sameReturnLocation: next.sameReturnLocation ?? sameReturnLocation,
      returnLocationType: next.returnLocationType ?? returnLocationType,
      returnAddress: next.returnAddress ?? returnAddress,
      deliveryFeeInput: next.deliveryFeeInput ?? deliveryFeeInput,
      storeAddress: settings.address,
      selectedVehicleId: next.selectedVehicleId ?? selectedVehicleId,
      checkVehicleAvailability
    });

    setFieldErrors((prev) => {
      const updated: WizardFieldErrors = { ...prev };
      for (const k of keys) {
        if (prev[k]) {
          if (latest[k]) updated[k] = latest[k];
          else delete updated[k];
        }
      }
      return updated;
    });
  };

  // Cập nhật lại lỗi 1 trường cụ thể khi đang có lỗi (tự hết lỗi khi sửa đúng, không gây nhảy)
  const syncStep2ErrorIfPresent = (next: {
    isNewCustomer?: boolean;
    selectedCustomerId?: string;
    customerSearchInput?: string;
    custName?: string;
    custPhone?: string;
  }) => {
    const keys: WizardFieldKey[] = ['selectedCustomerId', 'custName', 'custPhone'];
    if (!keys.some((k) => fieldErrors[k])) return;

    const latest = validateStep2Fields({
      isNewCustomer: next.isNewCustomer ?? isNewCustomer,
      selectedCustomerId: next.selectedCustomerId ?? selectedCustomerId,
      customerSearchInput: next.customerSearchInput ?? customerSearchInput,
      custName: next.custName ?? custName,
      custPhone: next.custPhone ?? custPhone
    });

    setFieldErrors((prev) => {
      const updated: WizardFieldErrors = { ...prev };
      for (const k of keys) {
        if (prev[k]) {
          if (latest[k]) updated[k] = latest[k];
          else delete updated[k];
        }
      }
      return updated;
    });
  };

  const handleSelectCustomerOption = (opt: CustomerOption) => {
    const displayValue = opt.phone ? `${opt.fullName} - ${opt.phone}` : opt.fullName;
    setSelectedCustomerId(opt.id);
    setSelectedCustomerOption(opt);
    setCustomerSearchInput(displayValue);
    setCustomerSearchResults([]);
    setCustomerNotFoundMessage('');
    setCustomerOptionsError('');
    setIsCustomerDropdownOpen(false);
    setHighlightedOptionIndex(0);
    syncStep2ErrorIfPresent({
      selectedCustomerId: opt.id,
      customerSearchInput: displayValue
    });
    loadCustomerDetail(opt.id);
  };

  const runCustomerSearch = async (rawQuery: string) => {
    const query = rawQuery.trim();
    if (!query) return;

    if (optionsAbortRef.current) {
      optionsAbortRef.current.abort();
      optionsAbortRef.current = null;
    }
    if (detailAbortRef.current) {
      detailAbortRef.current.abort();
      detailAbortRef.current = null;
    }
    detailReqSeqRef.current += 1;

    const controller = new AbortController();
    optionsAbortRef.current = controller;
    const seq = ++optionsReqSeqRef.current;

    setSelectedCustomerId('');
    setSelectedCustomerOption(null);
    setSelectedCustomerDetail(null);
    setCustomerDetailState('idle');
    setCustomerDetailError('');
    setCustomerSearchResults([]);
    setIsCustomerDropdownOpen(false);
    setHighlightedOptionIndex(0);
    setCustomerNotFoundMessage('');
    setCustomerOptionsError('');
    setCustomerOptionsState('loading');

    try {
      const list = await fetchCustomerOptionsApi(controller.signal);
      if (controller.signal.aborted || seq !== optionsReqSeqRef.current) return;

      const matches = list.filter((opt) => matchesCustomerOption(opt, query));
      setCustomerOptionsState('success');

      if (matches.length === 0) {
        setCustomerSearchResults([]);
        setIsCustomerDropdownOpen(false);
        setCustomerNotFoundMessage(`Không tìm thấy khách hàng phù hợp với "${query}".`);
      } else if (matches.length === 1) {
        handleSelectCustomerOption(matches[0]);
      } else {
        setCustomerSearchResults(matches);
        setHighlightedOptionIndex(0);
        setIsCustomerDropdownOpen(true);
      }
    } catch (err: unknown) {
      if (controller.signal.aborted || seq !== optionsReqSeqRef.current) return;
      const message =
        err instanceof Error && err.message
          ? err.message
          : 'Không thể tìm kiếm khách hàng. Vui lòng thử lại.';
      setCustomerSearchResults([]);
      setIsCustomerDropdownOpen(false);
      setCustomerOptionsError(message);
      setCustomerOptionsState('error');
    } finally {
      if (optionsAbortRef.current === controller) {
        optionsAbortRef.current = null;
      }
    }
  };

  const handleCustomerSearchChange = (nextValue: string) => {
    setCustomerSearchInput(nextValue);

    // Sửa hoặc xóa từ khóa: hủy request đang chạy để chặn phản hồi trễ, xóa kết quả và lựa chọn cũ
    if (optionsAbortRef.current) {
      optionsAbortRef.current.abort();
      optionsAbortRef.current = null;
    }
    optionsReqSeqRef.current += 1;

    if (detailAbortRef.current) {
      detailAbortRef.current.abort();
      detailAbortRef.current = null;
    }
    detailReqSeqRef.current += 1;

    setCustomerSearchResults([]);
    setCustomerOptionsState('idle');
    setCustomerOptionsError('');
    setCustomerNotFoundMessage('');
    setIsCustomerDropdownOpen(false);
    setHighlightedOptionIndex(0);

    if (selectedCustomerId || selectedCustomerOption || selectedCustomerDetail) {
      setSelectedCustomerId('');
      setSelectedCustomerOption(null);
      setSelectedCustomerDetail(null);
      setCustomerDetailState('idle');
      setCustomerDetailError('');
    }

    syncStep2ErrorIfPresent({
      selectedCustomerId: '',
      customerSearchInput: nextValue
    });
  };

  const handleClearCustomerSelection = () => {
    handleCustomerSearchChange('');
    const inputEl = fieldRefs.current.selectedCustomerId;
    if (inputEl && typeof inputEl.focus === 'function') {
      inputEl.focus();
    }
  };

  const syncStep4ErrorsIfPresent = (next: {
    surchargeReason?: string;
    surchargeAmountInput?: string;
    surchargeAmountTouched?: boolean;
    discountInput?: string;
    depositInput?: string;
    initialAmountPaidInput?: string;
    totalSurcharges?: number;
  }) => {
    const keys: WizardFieldKey[] = [
      'surchargeReason',
      'surchargeAmount',
      'discount',
      'deposit',
      'initialAmountPaid'
    ];
    if (!keys.some((k) => fieldErrors[k])) return;

    const latest = validateStep4Fields({
      surchargeReason: next.surchargeReason ?? surchargeReason,
      surchargeAmountInput: next.surchargeAmountInput ?? surchargeAmountInput,
      surchargeAmountTouched: next.surchargeAmountTouched ?? surchargeAmountTouched,
      discountInput: next.discountInput ?? discountInput,
      depositInput: next.depositInput ?? depositInput,
      initialAmountPaidInput: next.initialAmountPaidInput ?? initialAmountPaidInput,
      baseRentalFee,
      deliveryFee: deliveryFeeValue,
      totalSurcharges: next.totalSurcharges ?? totalSurcharges
    });

    setFieldErrors((prev) => {
      const updated: WizardFieldErrors = { ...prev };
      for (const k of keys) {
        if (prev[k]) {
          if (latest[k]) updated[k] = latest[k];
          else delete updated[k];
        }
      }
      return updated;
    });
  };

  const handleSelectPricingType = (nextType: WizardPricingType) => {
    if (nextType === pricingType) return;
    setPricingType(nextType);
    if (pickupDate) {
      const defaultDays = nextType === 'monthly' ? 30 : 2;
      const nextReturnDate = addDaysToDateInput(pickupDate, defaultDays);
      setReturnDate(nextReturnDate);
      setReturnTime(pickupTime);
      syncStep1ErrorsIfPresent({ returnDate: nextReturnDate, returnTime: pickupTime });
    }
  };

  const handleQuickDuration = (count: number) => {
    const baseDate = pickupDate || formatLocalDateInput(new Date());
    if (!pickupDate) setPickupDate(baseDate);
    const daysToAdd = pricingType === 'monthly' ? count * 30 : count;
    const nextReturnDate = addDaysToDateInput(baseDate, daysToAdd);
    setReturnDate(nextReturnDate);
    setReturnTime(pickupTime);
    syncStep1ErrorsIfPresent({
      pickupDate: baseDate,
      returnDate: nextReturnDate,
      returnTime: pickupTime
    });
  };

  // Handlers for location & delivery fee in Step 1
  const handleSelectPickupLocationType = (nextType: WizardLocationType) => {
    setPickupLocationType(nextType);
    const nextOutside = nextType !== 'store' || (!sameReturnLocation && returnLocationType !== 'store');
    const nextDeliveryFeeInput = nextOutside ? deliveryFeeInput : '0';
    if (!nextOutside) {
      setDeliveryFeeInput('0');
    }
    setFieldErrors((prev) => {
      const next = { ...prev };
      if (!locationRequiresAddress(nextType)) delete next.pickupAddress;
      if (!nextOutside) delete next.deliveryFee;
      return next;
    });
    syncStep1ErrorsIfPresent({
      pickupLocationType: nextType,
      deliveryFeeInput: nextDeliveryFeeInput
    });
  };

  const handleToggleSameReturnLocation = (checked: boolean) => {
    setSameReturnLocation(checked);
    const nextOutside = pickupLocationType !== 'store' || (!checked && returnLocationType !== 'store');
    const nextDeliveryFeeInput = nextOutside ? deliveryFeeInput : '0';
    if (!nextOutside) {
      setDeliveryFeeInput('0');
    }
    setFieldErrors((prev) => {
      const next = { ...prev };
      if (checked) delete next.returnAddress;
      if (!nextOutside) delete next.deliveryFee;
      return next;
    });
    syncStep1ErrorsIfPresent({
      sameReturnLocation: checked,
      deliveryFeeInput: nextDeliveryFeeInput
    });
  };

  const handleSelectReturnLocationType = (nextType: WizardLocationType) => {
    setReturnLocationType(nextType);
    const nextOutside = pickupLocationType !== 'store' || (!sameReturnLocation && nextType !== 'store');
    const nextDeliveryFeeInput = nextOutside ? deliveryFeeInput : '0';
    if (!nextOutside) {
      setDeliveryFeeInput('0');
    }
    setFieldErrors((prev) => {
      const next = { ...prev };
      if (!locationRequiresAddress(nextType)) delete next.returnAddress;
      if (!nextOutside) delete next.deliveryFee;
      return next;
    });
    syncStep1ErrorsIfPresent({
      returnLocationType: nextType,
      deliveryFeeInput: nextDeliveryFeeInput
    });
  };

  // Handlers for step navigation
  const handleNextStep1 = () => {
    const errors = validateStep1Fields({
      pickupDate,
      pickupTime,
      returnDate,
      returnTime,
      pickupLocationType,
      pickupAddress,
      sameReturnLocation,
      returnLocationType,
      returnAddress,
      deliveryFeeInput,
      storeAddress: settings.address,
      selectedVehicleId,
      checkVehicleAvailability
    });

    const firstErr = getFirstErrorField(1, errors);
    if (firstErr) {
      setFieldErrors((prev) => ({
        ...prev,
        pickupDate: errors.pickupDate,
        pickupTime: errors.pickupTime,
        returnDate: errors.returnDate,
        returnTime: errors.returnTime,
        pickupAddress: errors.pickupAddress,
        returnAddress: errors.returnAddress,
        deliveryFee: errors.deliveryFee,
        vehicle: errors.vehicle
      }));
      requestFocusField(1, firstErr);
      return;
    }

    setFieldErrors((prev) => {
      const next = { ...prev };
      delete next.pickupDate;
      delete next.pickupTime;
      delete next.returnDate;
      delete next.returnTime;
      delete next.pickupAddress;
      delete next.returnAddress;
      delete next.deliveryFee;
      delete next.vehicle;
      return next;
    });

    // Tự điền gợi ý tiền cọc theo loại xe khi chưa nhập hoặc khi đổi loại xe (giữ nguyên nếu người dùng đã tùy chỉnh)
    if (selectedVehicle) {
      const suggestedDeposit = selectedVehicle.type === 'car' ? '5.000.000' : '1.000.000';
      const currentDepositEmpty = !depositInput.trim() || parseVndMoneyInput(depositInput) === 0;
      if (currentDepositEmpty || (depositAutoVehicleType && depositAutoVehicleType !== selectedVehicle.type)) {
        setDepositInput(suggestedDeposit);
        setDepositAutoVehicleType(selectedVehicle.type);
      }
    }

    setStep(2);
  };

  const handleNextStep2 = () => {
    const errors = validateStep2Fields({
      isNewCustomer,
      selectedCustomerId,
      customerSearchInput,
      custName,
      custPhone
    });

    const firstErr = getFirstErrorField(2, errors);
    if (firstErr) {
      setFieldErrors((prev) => ({
        ...prev,
        selectedCustomerId: errors.selectedCustomerId,
        custName: errors.custName,
        custPhone: errors.custPhone
      }));
      requestFocusField(2, firstErr);
      return;
    }

    setFieldErrors((prev) => {
      const next = { ...prev };
      delete next.selectedCustomerId;
      delete next.custName;
      delete next.custPhone;
      return next;
    });

    setStep(3);
  };

  const handleNextStep3 = () => {
    // Bước 3 (giấy tờ & ghi chú đối chiếu) không bắt buộc
    setStep(4);
  };

  const handleNextStep4 = () => {
    const errors = validateStep4Fields({
      surchargeReason,
      surchargeAmountInput,
      surchargeAmountTouched,
      discountInput,
      depositInput,
      initialAmountPaidInput,
      baseRentalFee,
      deliveryFee: deliveryFeeValue,
      totalSurcharges
    });

    const firstErr = getFirstErrorField(4, errors);
    if (firstErr) {
      setFieldErrors((prev) => ({
        ...prev,
        surchargeReason: errors.surchargeReason,
        surchargeAmount: errors.surchargeAmount,
        discount: errors.discount,
        deposit: errors.deposit,
        initialAmountPaid: errors.initialAmountPaid
      }));
      requestFocusField(4, firstErr);
      return;
    }

    setFieldErrors((prev) => {
      const next = { ...prev };
      delete next.surchargeReason;
      delete next.surchargeAmount;
      delete next.discount;
      delete next.deposit;
      delete next.initialAmountPaid;
      return next;
    });

    setStep(5);
  };

  const handleAddSurcharge = () => {
    const errors = validateSurchargeDraftFields({
      surchargeReason,
      surchargeAmountInput,
      surchargeAmountTouched,
      mode: 'add'
    });

    if (errors.surchargeReason || errors.surchargeAmount) {
      setFieldErrors((prev) => ({
        ...prev,
        surchargeReason: errors.surchargeReason,
        surchargeAmount: errors.surchargeAmount
      }));
      requestFocusField(4, errors.surchargeReason ? 'surchargeReason' : 'surchargeAmount');
      return;
    }

    const amountNum = parseVndMoneyInput(surchargeAmountInput);
    if (amountNum === null || amountNum <= 0) return;

    const nextSurcharges = [
      ...surcharges,
      { id: `sur-${Date.now()}`, reason: surchargeReason.trim(), amount: amountNum }
    ];
    setSurcharges(nextSurcharges);
    setSurchargeReason('');
    setSurchargeAmountInput(DEFAULT_SURCHARGE_AMOUNT_INPUT);
    setSurchargeAmountTouched(false);

    const nextTotalSurcharges = nextSurcharges.reduce((sum, s) => sum + s.amount, 0);
    setFieldErrors((prev) => {
      const next = { ...prev };
      delete next.surchargeReason;
      delete next.surchargeAmount;
      return next;
    });
    syncStep4ErrorsIfPresent({
      surchargeReason: '',
      surchargeAmountInput: DEFAULT_SURCHARGE_AMOUNT_INPUT,
      surchargeAmountTouched: false,
      totalSurcharges: nextTotalSurcharges
    });
  };

  const handleRemoveSurcharge = (id: string) => {
    const nextSurcharges = surcharges.filter((s) => s.id !== id);
    setSurcharges(nextSurcharges);
    const nextTotalSurcharges = nextSurcharges.reduce((sum, s) => sum + s.amount, 0);
    syncStep4ErrorsIfPresent({ totalSurcharges: nextTotalSurcharges });
  };

  const handleConfirmCreateContract = async () => {
    if (isSubmitting) return;

    // Kiểm tra lại toàn bộ các bước 1, 2, 4 trước khi thực hiện bất kỳ side effect nào (addCustomer / createContract)
    const step1Errors = validateStep1Fields({
      pickupDate,
      pickupTime,
      returnDate,
      returnTime,
      pickupLocationType,
      pickupAddress,
      sameReturnLocation,
      returnLocationType,
      returnAddress,
      deliveryFeeInput,
      storeAddress: settings.address,
      selectedVehicleId,
      checkVehicleAvailability
    });
    const step2Errors = validateStep2Fields({
      isNewCustomer,
      selectedCustomerId,
      customerSearchInput,
      custName,
      custPhone
    });
    const step4Errors = validateStep4Fields({
      surchargeReason,
      surchargeAmountInput,
      surchargeAmountTouched,
      discountInput,
      depositInput,
      initialAmountPaidInput,
      baseRentalFee,
      deliveryFee: deliveryFeeValue,
      totalSurcharges
    });

    const firstStep1Err = getFirstErrorField(1, step1Errors);
    const firstStep2Err = getFirstErrorField(2, step2Errors);
    const firstStep4Err = getFirstErrorField(4, step4Errors);

    if (firstStep1Err || firstStep2Err || firstStep4Err) {
      setFieldErrors({
        ...step1Errors,
        ...step2Errors,
        ...step4Errors
      });
      if (firstStep1Err) {
        setStep(1);
        requestFocusField(1, firstStep1Err);
      } else if (firstStep2Err) {
        setStep(2);
        requestFocusField(2, firstStep2Err);
      } else if (firstStep4Err) {
        setStep(4);
        requestFocusField(4, firstStep4Err);
      }
      return;
    }

    const finalDiscount = parseVndMoneyInput(discountInput) ?? 0;
    const finalDeposit = parseVndMoneyInput(depositInput) ?? 0;
    const finalPaid = parseVndMoneyInput(initialAmountPaidInput) ?? 0;
    const finalDeliveryFee = hasOutsideStoreLocation
      ? parseStrictNonNegativeInt(deliveryFeeInput) ?? 0
      : 0;

    setIsSubmitting(true);
    try {
      let finalCustId = selectedCustomerId;
      if (isNewCustomer) {
        const created = await addCustomerAsync({
          fullName: custName.trim(),
          phone: custPhone.trim(),
          identityNumber: custIdNumber.trim() || 'Chưa cập nhật',
          driverLicense: custLicense.trim() || 'Chưa cập nhật',
          address: custAddress.trim(),
          city: 'Nha Trang',
          notes: documentNotes
        });
        if (!created) {
          return;
        }
        finalCustId = created.id;
      }

      const createdContract = await createContract({
        vehicleId: selectedVehicleId,
        customerId: finalCustId,
        pricingType,
        status: 'confirmed',
        startDate: startIsoUtc,
        endDate: endIsoUtc,
        pickupLocation: formattedPickupLocation,
        returnLocation: formattedReturnLocation,
        rate: unitRate,
        units,
        baseRentalFee,
        deliveryFee: finalDeliveryFee,
        otherSurcharges: totalSurcharges,
        surchargesTotal: finalDeliveryFee + totalSurcharges,
        deposit: finalDeposit,
        discount: finalDiscount,
        surcharges,
        totalServiceFee: Math.max(0, baseRentalFee + finalDeliveryFee + totalSurcharges - finalDiscount),
        amountPaid: finalPaid,
        note: contractNote
      });

      if (createdContract) {
        setIsCreateContractOpen(false);
        // Reset form
        setStep(1);
        const defaults = getDefaultDateTimeParts();
        setSelectedVehicleId('');
        setSelectedCustomerId('');
        setSelectedCustomerOption(null);
        setSelectedCustomerDetail(null);
        setCustomerDetailState('idle');
        setCustomerDetailError('');
        setCustomerSearchInput('');
        setCustomerSearchResults([]);
        setCustomerOptionsState('idle');
        setCustomerOptionsError('');
        setCustomerNotFoundMessage('');
        setIsCustomerDropdownOpen(false);
        setPricingType('daily');
        setPickupDate(defaults.pickupDate);
        setPickupTime(defaults.pickupTime);
        setReturnDate(defaults.returnDate);
        setReturnTime(defaults.returnTime);
        setPickupLocationType('store');
        setPickupAddress('');
        setSameReturnLocation(true);
        setReturnLocationType('store');
        setReturnAddress('');
        setDeliveryFeeInput('0');
        setDepositInput('');
        setDepositAutoVehicleType(null);
        setDiscountInput('0');
        setSurcharges([]);
        setSurchargeReason('');
        setSurchargeAmountInput(DEFAULT_SURCHARGE_AMOUNT_INPUT);
        setSurchargeAmountTouched(false);
        setInitialAmountPaidInput('0');
        setContractNote('');
        setFieldErrors({});
        setFocusRequest(null);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const getInputBorderClass = (key: WizardFieldKey, defaultClass: string) =>
    fieldErrors[key]
      ? 'border-rose-500 ring-2 ring-rose-500/20 focus:border-rose-500'
      : defaultClass;

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-2.5 sm:p-4 overflow-hidden">
      <div
        className={`bg-white rounded-2xl max-w-3xl w-full ${
          step === 2
            ? 'h-[min(580px,92dvh)] sm:h-[min(580px,90vh)]'
            : 'max-h-[92dvh] sm:max-h-[90vh]'
        } overflow-hidden border border-slate-200 shadow-2xl animate-in fade-in zoom-in-95 flex flex-col`}
      >
        {/* Header */}
        <div className="px-4 sm:px-5 py-3.5 sm:py-4 border-b border-slate-100 flex items-center justify-between gap-3 bg-white shrink-0">
          <div className="min-w-0">
            <h3 className="text-base sm:text-lg font-extrabold text-slate-900 leading-tight">
              Tạo hợp đồng cho thuê xe mới
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Quy trình 5 bước xác thực và kiểm tra khả dụng
            </p>
          </div>
          <button
            type="button"
            onClick={() => setIsCreateContractOpen(false)}
            aria-label="Đóng"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 shrink-0 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Step Indicator */}
        <div className="px-4 sm:px-6 py-2.5 sm:py-3 bg-slate-50 border-b border-slate-200 shrink-0">
          <div className="flex items-center justify-between max-w-xl mx-auto">
            {[
              { num: 1, label: 'Xe & Thời gian' },
              { num: 2, label: 'Khách hàng' },
              { num: 3, label: 'Giấy tờ' },
              { num: 4, label: 'Báo giá & Cọc' },
              { num: 5, label: 'Xác nhận' }
            ].map((s) => {
              const isPast = step > s.num;
              const isCurr = step === s.num;
              return (
                <div key={s.num} className="flex items-center gap-1.5">
                  <div
                    className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold transition-all ${
                      isPast
                        ? 'bg-sky-600 text-white shadow-2xs'
                        : isCurr
                        ? 'bg-orange-500 text-white ring-4 ring-orange-100 shadow-sm shadow-orange-500/20'
                        : 'bg-slate-200 text-slate-500'
                    }`}
                  >
                    {isPast ? <Check className="w-3.5 h-3.5" /> : s.num}
                  </div>
                  <span
                    className={`text-xs font-semibold hidden sm:inline ${
                      isCurr
                        ? 'text-orange-600 font-bold'
                        : isPast
                        ? 'text-sky-700 font-medium'
                        : 'text-slate-400'
                    }`}
                  >
                    {s.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Wizard Content - Single inner scroll region */}
        <div
          ref={bodyScrollRef}
          className="p-4 sm:p-5 flex-1 min-h-0 overflow-y-auto overscroll-contain space-y-4 sm:space-y-5"
        >
          {/* STEP 1: Select Vehicle & Duration */}
          {step === 1 && (
            <div className="space-y-4">
              <h4 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
                Bước 1: Chọn thời gian và phương tiện
              </h4>

              {/* Package Toggle + Separate Date & 24h Time Pickers */}
              <div className="bg-slate-50 p-3.5 sm:p-4 rounded-xl border border-slate-200 space-y-3.5">
                {/* 1. Hai nút chọn gói thuê: Theo ngày / Theo tháng */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                  <span className="text-xs font-bold text-slate-700">Gói tính phí</span>
                  <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-white border border-slate-200 sm:w-64">
                    <button
                      type="button"
                      onClick={() => handleSelectPricingType('daily')}
                      className={`py-2 px-3 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                        pricingType === 'daily'
                          ? 'bg-sky-700 text-white shadow-2xs'
                          : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                      }`}
                    >
                      Theo ngày
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSelectPricingType('monthly')}
                      className={`py-2 px-3 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                        pricingType === 'monthly'
                          ? 'bg-sky-700 text-white shadow-2xs'
                          : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                      }`}
                    >
                      Theo tháng
                    </button>
                  </div>
                </div>

                {/* 2. Tách riêng Ngày nhận / trả và Giờ 24h (HH:mm) */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {/* Nhận xe */}
                  <div className="p-3 rounded-xl bg-white border border-slate-200/90 space-y-2">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
                      <Calendar className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                      <span>Nhận xe *</span>
                    </div>
                    <div className="grid grid-cols-5 gap-2">
                      <div className="col-span-3">
                        <label
                          htmlFor="wizard-pickup-date"
                          className="block text-[10px] font-semibold text-slate-500 mb-1"
                        >
                          Ngày nhận
                        </label>
                        <input
                          ref={setFieldRef('pickupDate')}
                          id="wizard-pickup-date"
                          type="date"
                          value={pickupDate}
                          aria-invalid={Boolean(fieldErrors.pickupDate)}
                          aria-describedby={
                            fieldErrors.pickupDate ? 'wizard-pickupDate-error' : undefined
                          }
                          onChange={(e) => {
                            const nextDate = e.target.value;
                            setPickupDate(nextDate);
                            let nextReturnDate = returnDate;
                            let nextReturnTime = returnTime;
                            if (activeQuickCount !== null && nextDate) {
                              const daysToAdd =
                                pricingType === 'monthly'
                                  ? activeQuickCount * 30
                                  : activeQuickCount;
                              nextReturnDate = addDaysToDateInput(nextDate, daysToAdd);
                              nextReturnTime = pickupTime;
                              setReturnDate(nextReturnDate);
                              setReturnTime(nextReturnTime);
                            }
                            syncStep1ErrorsIfPresent({
                              pickupDate: nextDate,
                              returnDate: nextReturnDate,
                              returnTime: nextReturnTime
                            });
                          }}
                          className={`w-full text-xs font-semibold px-2.5 py-2 border rounded-lg bg-slate-50/70 focus:bg-white focus:outline-hidden ${getInputBorderClass(
                            'pickupDate',
                            'border-slate-200 focus:border-sky-500'
                          )}`}
                        />
                        {fieldErrors.pickupDate && (
                          <p
                            id="wizard-pickupDate-error"
                            role="alert"
                            className="text-[11px] font-semibold text-rose-600 mt-1 leading-snug"
                          >
                            {fieldErrors.pickupDate}
                          </p>
                        )}
                      </div>
                      <div className="col-span-2">
                        <label
                          htmlFor="wizard-pickup-time"
                          className="block text-[10px] font-semibold text-slate-500 mb-1"
                        >
                          Giờ (24h)
                        </label>
                        <select
                          ref={setFieldRef('pickupTime')}
                          id="wizard-pickup-time"
                          value={pickupTime}
                          aria-invalid={Boolean(fieldErrors.pickupTime)}
                          aria-describedby={
                            fieldErrors.pickupTime ? 'wizard-pickupTime-error' : undefined
                          }
                          onChange={(e) => {
                            const nextTime = e.target.value;
                            setPickupTime(nextTime);
                            let nextReturnDate = returnDate;
                            let nextReturnTime = returnTime;
                            if (activeQuickCount !== null && pickupDate) {
                              const daysToAdd =
                                pricingType === 'monthly'
                                  ? activeQuickCount * 30
                                  : activeQuickCount;
                              nextReturnDate = addDaysToDateInput(pickupDate, daysToAdd);
                              nextReturnTime = nextTime;
                              setReturnDate(nextReturnDate);
                              setReturnTime(nextReturnTime);
                            }
                            syncStep1ErrorsIfPresent({
                              pickupTime: nextTime,
                              returnDate: nextReturnDate,
                              returnTime: nextReturnTime
                            });
                          }}
                          className={`w-full text-xs font-mono font-bold px-2.5 py-2 border rounded-lg bg-slate-50/70 focus:bg-white focus:outline-hidden cursor-pointer ${getInputBorderClass(
                            'pickupTime',
                            'border-slate-200 focus:border-sky-500'
                          )}`}
                        >
                          {TIME_SLOTS_24H.map((slot) => (
                            <option key={slot} value={slot}>
                              {slot}
                            </option>
                          ))}
                        </select>
                        {fieldErrors.pickupTime && (
                          <p
                            id="wizard-pickupTime-error"
                            role="alert"
                            className="text-[11px] font-semibold text-rose-600 mt-1 leading-snug"
                          >
                            {fieldErrors.pickupTime}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Trả xe */}
                  <div className="p-3 rounded-xl bg-white border border-slate-200/90 space-y-2">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
                      <Clock className="w-3.5 h-3.5 text-orange-500 shrink-0" />
                      <span>Trả xe *</span>
                    </div>
                    <div className="grid grid-cols-5 gap-2">
                      <div className="col-span-3">
                        <label
                          htmlFor="wizard-return-date"
                          className="block text-[10px] font-semibold text-slate-500 mb-1"
                        >
                          Ngày trả
                        </label>
                        <input
                          ref={setFieldRef('returnDate')}
                          id="wizard-return-date"
                          type="date"
                          min={pickupDate || undefined}
                          value={returnDate}
                          aria-invalid={Boolean(fieldErrors.returnDate)}
                          aria-describedby={
                            fieldErrors.returnDate ? 'wizard-returnDate-error' : undefined
                          }
                          onChange={(e) => {
                            const nextDate = e.target.value;
                            setReturnDate(nextDate);
                            syncStep1ErrorsIfPresent({ returnDate: nextDate });
                          }}
                          className={`w-full text-xs font-semibold px-2.5 py-2 border rounded-lg bg-slate-50/70 focus:bg-white focus:outline-hidden ${getInputBorderClass(
                            'returnDate',
                            'border-slate-200 focus:border-sky-500'
                          )}`}
                        />
                        {fieldErrors.returnDate && (
                          <p
                            id="wizard-returnDate-error"
                            role="alert"
                            className="text-[11px] font-semibold text-rose-600 mt-1 leading-snug"
                          >
                            {fieldErrors.returnDate}
                          </p>
                        )}
                      </div>
                      <div className="col-span-2">
                        <label
                          htmlFor="wizard-return-time"
                          className="block text-[10px] font-semibold text-slate-500 mb-1"
                        >
                          Giờ (24h)
                        </label>
                        <select
                          ref={setFieldRef('returnTime')}
                          id="wizard-return-time"
                          value={returnTime}
                          aria-invalid={Boolean(fieldErrors.returnTime)}
                          aria-describedby={
                            fieldErrors.returnTime ? 'wizard-returnTime-error' : undefined
                          }
                          onChange={(e) => {
                            const nextTime = e.target.value;
                            setReturnTime(nextTime);
                            syncStep1ErrorsIfPresent({ returnTime: nextTime });
                          }}
                          className={`w-full text-xs font-mono font-bold px-2.5 py-2 border rounded-lg bg-slate-50/70 focus:bg-white focus:outline-hidden cursor-pointer ${getInputBorderClass(
                            'returnTime',
                            'border-slate-200 focus:border-sky-500'
                          )}`}
                        >
                          {TIME_SLOTS_24H.map((slot) => (
                            <option key={slot} value={slot}>
                              {slot}
                            </option>
                          ))}
                        </select>
                        {fieldErrors.returnTime && (
                          <p
                            id="wizard-returnTime-error"
                            role="alert"
                            className="text-[11px] font-semibold text-rose-600 mt-1 leading-snug"
                          >
                            {fieldErrors.returnTime}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                {/* 3. Chọn nhanh số ngày / số tháng */}
                <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                  <span className="text-[11px] font-semibold text-slate-500 mr-1">Chọn nhanh:</span>
                  {(pricingType === 'daily' ? DAILY_QUICK_OPTIONS : MONTHLY_QUICK_OPTIONS).map(
                    (num) => {
                      const isActiveQuick = activeQuickCount === num;
                      return (
                        <button
                          key={num}
                          type="button"
                          onClick={() => handleQuickDuration(num)}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer ${
                            isActiveQuick
                              ? 'bg-sky-50 text-sky-800 border-sky-300'
                              : 'bg-white text-slate-600 border-slate-200 hover:border-sky-300 hover:text-sky-700'
                          }`}
                        >
                          {num} {pricingType === 'monthly' ? 'tháng' : 'ngày'}
                        </button>
                      );
                    }
                  )}
                </div>
              </div>

              {/* Tóm tắt thời lượng & giải thích gói tháng 30 ngày */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 text-xs text-slate-600 font-medium px-1">
                <div>
                  Thời lượng tính:{' '}
                  <strong className="text-slate-900 font-mono">
                    {isDateTimeValid ? durationText : 'Chưa hợp lệ'}
                  </strong>
                  {selectedVehicle && isDateTimeValid && (
                    <span className="text-slate-500">
                      {' '}
                      · Đơn giá{' '}
                      <strong className="text-sky-700 font-mono">
                        {formatVND(unitRate)}/{getPricingUnitLabel(pricingType)}
                      </strong>
                    </span>
                  )}
                </div>
                {pricingType === 'monthly' && (
                  <span className="text-[11px] text-sky-700 font-semibold">
                    Mỗi tháng 30 ngày, phần lẻ tính thêm một tháng.
                  </span>
                )}
              </div>

              {/* 4. Nơi nhận xe, nơi trả xe & Phí giao nhận */}
              <div className="bg-slate-50 p-3.5 sm:p-4 rounded-xl border border-slate-200 space-y-3">
                <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
                  <MapPin className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                  <span>Nơi nhận, nơi trả xe &amp; Phí giao nhận</span>
                </div>

                {/* Nơi nhận xe */}
                <div className="space-y-2">
                  <span className="block text-[11px] font-bold text-slate-700">
                    Nơi nhận xe *
                  </span>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                    {LOCATION_TYPE_OPTIONS.map((opt) => {
                      const active = pickupLocationType === opt.value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() => handleSelectPickupLocationType(opt.value)}
                          aria-pressed={active}
                          className={`px-2.5 py-2 rounded-lg text-xs font-semibold border transition-colors text-left sm:text-center cursor-pointer ${
                            active
                              ? 'bg-sky-700 text-white border-sky-700 shadow-2xs'
                              : 'bg-white text-slate-700 border-slate-200 hover:border-sky-300 hover:text-sky-700'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>

                  {locationRequiresAddress(pickupLocationType) && (
                    <div>
                      <label
                        htmlFor="wizard-pickup-address"
                        className="block text-[11px] font-semibold text-slate-600 mb-1"
                      >
                        {pickupLocationType === 'hotel'
                          ? 'Tên khách sạn / địa chỉ nơi lưu trú nhận xe *'
                          : 'Địa chỉ nhận xe cụ thể *'}
                      </label>
                      <input
                        ref={setFieldRef('pickupAddress')}
                        id="wizard-pickup-address"
                        type="text"
                        value={pickupAddress}
                        aria-invalid={Boolean(fieldErrors.pickupAddress)}
                        aria-describedby={
                          fieldErrors.pickupAddress ? 'wizard-pickupAddress-error' : undefined
                        }
                        onChange={(e) => {
                          const nextVal = e.target.value;
                          setPickupAddress(nextVal);
                          syncStep1ErrorsIfPresent({ pickupAddress: nextVal });
                        }}
                        placeholder={
                          pickupLocationType === 'hotel'
                            ? 'VD: Khách sạn Sheraton, 28 Trần Phú, Nha Trang'
                            : 'VD: Ga Nha Trang / 12 Nguyễn Thị Minh Khai...'
                        }
                        className={`w-full text-xs px-3 py-2 bg-white border rounded-lg focus:outline-hidden ${getInputBorderClass(
                          'pickupAddress',
                          'border-slate-200 focus:border-sky-500'
                        )}`}
                      />
                      {fieldErrors.pickupAddress && (
                        <p
                          id="wizard-pickupAddress-error"
                          role="alert"
                          className="text-[11px] font-semibold text-rose-600 mt-1 leading-snug"
                        >
                          {fieldErrors.pickupAddress}
                        </p>
                      )}
                    </div>
                  )}
                </div>

                {/* Nơi trả xe */}
                <div className="pt-2 border-t border-slate-200/80 space-y-2">
                  <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer select-none">
                    <input
                      id="wizard-same-return-location"
                      type="checkbox"
                      checked={sameReturnLocation}
                      onChange={(e) => handleToggleSameReturnLocation(e.target.checked)}
                      className="w-4 h-4 rounded border-slate-300 text-sky-600 focus:ring-sky-500 cursor-pointer"
                    />
                    <span>Nơi trả xe giống nơi nhận</span>
                  </label>

                  {!sameReturnLocation && (
                    <div className="space-y-2 pt-1">
                      <span className="block text-[11px] font-bold text-slate-700">
                        Nơi trả xe *
                      </span>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                        {LOCATION_TYPE_OPTIONS.map((opt) => {
                          const active = returnLocationType === opt.value;
                          return (
                            <button
                              key={opt.value}
                              type="button"
                              onClick={() => handleSelectReturnLocationType(opt.value)}
                              aria-pressed={active}
                              className={`px-2.5 py-2 rounded-lg text-xs font-semibold border transition-colors text-left sm:text-center cursor-pointer ${
                                active
                                  ? 'bg-sky-700 text-white border-sky-700 shadow-2xs'
                                  : 'bg-white text-slate-700 border-slate-200 hover:border-sky-300 hover:text-sky-700'
                              }`}
                            >
                              {opt.label}
                            </button>
                          );
                        })}
                      </div>

                      {locationRequiresAddress(returnLocationType) && (
                        <div>
                          <label
                            htmlFor="wizard-return-address"
                            className="block text-[11px] font-semibold text-slate-600 mb-1"
                          >
                            {returnLocationType === 'hotel'
                              ? 'Tên khách sạn / địa chỉ nơi lưu trú trả xe *'
                              : 'Địa chỉ trả xe cụ thể *'}
                          </label>
                          <input
                            ref={setFieldRef('returnAddress')}
                            id="wizard-return-address"
                            type="text"
                            value={returnAddress}
                            aria-invalid={Boolean(fieldErrors.returnAddress)}
                            aria-describedby={
                              fieldErrors.returnAddress ? 'wizard-returnAddress-error' : undefined
                            }
                            onChange={(e) => {
                              const nextVal = e.target.value;
                              setReturnAddress(nextVal);
                              syncStep1ErrorsIfPresent({ returnAddress: nextVal });
                            }}
                            placeholder={
                              returnLocationType === 'hotel'
                                ? 'VD: Khách sạn InterContinental, 32-34 Trần Phú'
                                : 'VD: Sân bay / địa chỉ hẹn trả xe...'
                            }
                            className={`w-full text-xs px-3 py-2 bg-white border rounded-lg focus:outline-hidden ${getInputBorderClass(
                              'returnAddress',
                              'border-slate-200 focus:border-sky-500'
                            )}`}
                          />
                          {fieldErrors.returnAddress && (
                            <p
                              id="wizard-returnAddress-error"
                              role="alert"
                              className="text-[11px] font-semibold text-rose-600 mt-1 leading-snug"
                            >
                              {fieldErrors.returnAddress}
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Phí giao nhận xe */}
                <div className="pt-2 border-t border-slate-200/80">
                  {hasOutsideStoreLocation ? (
                    <div className="space-y-1">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div>
                          <label
                            htmlFor="wizard-delivery-fee"
                            className="block text-xs font-bold text-slate-700"
                          >
                            Phí giao nhận xe (tùy chọn)
                          </label>
                          <span className="text-[11px] text-slate-500">
                            Nhập 0 hoặc để trống nếu miễn phí giao nhận.
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <input
                            ref={setFieldRef('deliveryFee')}
                            id="wizard-delivery-fee"
                            type="text"
                            inputMode="numeric"
                            value={deliveryFeeInput}
                            aria-invalid={Boolean(fieldErrors.deliveryFee)}
                            aria-describedby={
                              fieldErrors.deliveryFee ? 'wizard-deliveryFee-error' : undefined
                            }
                            onChange={(e) => {
                              handleFormattedMoneyInput(e, (nextVal) => {
                                setDeliveryFeeInput(nextVal);
                                syncStep1ErrorsIfPresent({ deliveryFeeInput: nextVal });
                              });
                            }}
                            placeholder="0"
                            className={`w-36 text-xs px-2.5 py-1.5 bg-white border rounded-lg font-mono text-right focus:outline-hidden ${getInputBorderClass(
                              'deliveryFee',
                              'border-slate-200 focus:border-sky-500'
                            )}`}
                          />
                          <span className="text-xs text-slate-500 font-semibold">đ</span>
                        </div>
                      </div>
                      {fieldErrors.deliveryFee && (
                        <p
                          id="wizard-deliveryFee-error"
                          role="alert"
                          className="text-[11px] font-semibold text-rose-600 sm:text-right leading-snug"
                        >
                          {fieldErrors.deliveryFee}
                        </p>
                      )}
                    </div>
                  ) : (
                    <div className="flex items-center justify-between text-xs text-slate-600">
                      <span>Phí giao nhận (nhận &amp; trả tại cửa hàng):</span>
                      <span className="font-mono font-bold text-emerald-700">0 đ (Miễn phí)</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Vehicle Selection List (focusable group with inline error) */}
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                  Chọn xe còn trống trong thời gian trên: *
                </label>
                <div
                  ref={setFieldRef('vehicle')}
                  tabIndex={-1}
                  role="radiogroup"
                  aria-label="Danh sách phương tiện khả dụng"
                  aria-invalid={Boolean(fieldErrors.vehicle)}
                  aria-describedby={fieldErrors.vehicle ? 'wizard-vehicle-error' : undefined}
                  className={`rounded-xl transition-all focus:outline-hidden ${
                    fieldErrors.vehicle
                      ? 'p-2.5 border border-rose-500 ring-2 ring-rose-500/20 bg-rose-50/30 space-y-2'
                      : ''
                  }`}
                >
                  {fieldErrors.vehicle && (
                    <p
                      id="wizard-vehicle-error"
                      role="alert"
                      className="text-xs font-semibold text-rose-600 leading-snug"
                    >
                      {fieldErrors.vehicle}
                    </p>
                  )}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-3">
                    {vehicles.map((v) => {
                      const check = isDateTimeValid
                        ? checkVehicleAvailability(v.id, startIsoUtc, endIsoUtc)
                        : { available: false, conflictReason: 'Chưa chọn lịch nhận/trả hợp lệ' };
                      const isSelected = selectedVehicleId === v.id;
                      const isAvailable = check.available;
                      const displayRate = getVehicleRateForPackage(v, pricingType);

                      return (
                        <div
                          key={v.id}
                          role="radio"
                          aria-checked={isSelected}
                          aria-disabled={!isAvailable}
                          onClick={() => {
                            if (isAvailable) {
                              setSelectedVehicleId(v.id);
                              syncStep1ErrorsIfPresent({ selectedVehicleId: v.id });
                            }
                          }}
                          className={`p-2.5 sm:p-3 rounded-xl border flex items-center gap-3 transition-all ${
                            !isAvailable
                              ? 'opacity-40 bg-slate-100 border-slate-200 cursor-not-allowed'
                              : isSelected
                              ? 'border-blue-600 bg-blue-50/70 shadow-xs cursor-pointer ring-2 ring-blue-500/20'
                              : 'border-slate-200 hover:border-blue-300 bg-white cursor-pointer'
                          }`}
                        >
                          <div className="w-20 h-14 sm:w-24 sm:h-16 rounded-xl bg-slate-50 border border-slate-200/80 p-1.5 flex items-center justify-center shrink-0 overflow-hidden">
                            <img
                              src={v.image}
                              alt={v.name}
                              referrerPolicy="no-referrer"
                              className="max-w-full max-h-full w-auto h-auto object-contain"
                            />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-start justify-between gap-1.5">
                              <p className="font-bold text-xs text-slate-900 truncate">{v.name}</p>
                              <span className="font-mono text-[10.5px] font-bold text-slate-600 bg-slate-100 px-1.5 py-0.5 rounded shrink-0">
                                {v.plateNumber}
                              </span>
                            </div>
                            <p className="text-[11px] text-slate-500 truncate">{v.category}</p>
                            <p className="text-xs font-bold text-blue-700 font-mono mt-0.5">
                              {formatVND(displayRate)}
                              <span className="text-[10px] text-slate-400 font-normal">
                                /{getPricingUnitLabel(pricingType)}
                              </span>
                            </p>
                            {!isAvailable && (
                              <p className="text-[10px] text-rose-600 font-medium truncate mt-0.5">
                                {check.conflictReason}
                              </p>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* STEP 2: Customer Information */}
          {step === 2 && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
                  Bước 2: Thông tin khách thuê xe
                </h4>
                <div className="flex items-center gap-2 text-xs">
                  <button
                    type="button"
                    onClick={() => {
                      setIsNewCustomer(false);
                      setFieldErrors((prev) => {
                        const next = { ...prev };
                        delete next.custName;
                        delete next.custPhone;
                        return next;
                      });
                    }}
                    className={`px-3 py-1 rounded-md font-bold transition-all cursor-pointer ${
                      !isNewCustomer ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    Khách có sẵn
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsNewCustomer(true);
                      setIsCustomerDropdownOpen(false);
                      setFieldErrors((prev) => {
                        const next = { ...prev };
                        delete next.selectedCustomerId;
                        return next;
                      });
                    }}
                    className={`px-3 py-1 rounded-md font-bold transition-all cursor-pointer ${
                      isNewCustomer ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    + Khách hàng mới
                  </button>
                </div>
              </div>

              {!isNewCustomer ? (
                <div className="space-y-3">
                  <div ref={comboboxContainerRef} className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <label
                        htmlFor="wizard-existing-customer"
                        className="block text-xs font-bold text-slate-700"
                      >
                        Tìm & chọn khách hàng từ hệ thống: *
                      </label>
                      {customerOptionsState === 'loading' && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-sky-700">
                          <Loader2 className="w-3 h-3 animate-spin" />
                          <span>Đang tìm kiếm...</span>
                        </span>
                      )}
                    </div>

                    <div className="relative">
                      <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        ref={setFieldRef('selectedCustomerId')}
                        id="wizard-existing-customer"
                        type="text"
                        role="combobox"
                        enterKeyHint="search"
                        autoComplete="off"
                        aria-autocomplete="list"
                        aria-expanded={isCustomerDropdownOpen}
                        aria-controls="wizard-existing-customer-listbox"
                        aria-activedescendant={
                          isCustomerDropdownOpen &&
                          customerSearchResults[highlightedOptionIndex]
                            ? `wizard-customer-option-${customerSearchResults[highlightedOptionIndex].id}`
                            : undefined
                        }
                        aria-invalid={Boolean(fieldErrors.selectedCustomerId)}
                        aria-describedby={
                          fieldErrors.selectedCustomerId
                            ? 'wizard-selectedCustomerId-error'
                            : customerNotFoundMessage
                              ? 'wizard-existing-customer-notfound'
                              : undefined
                        }
                        value={customerSearchInput}
                        placeholder="Nhập tên hoặc số điện thoại rồi nhấn Enter để tìm..."
                        onChange={(e) => handleCustomerSearchChange(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.nativeEvent.isComposing || e.keyCode === 229) {
                            return;
                          }
                          if (e.key === 'ArrowDown') {
                            if (isCustomerDropdownOpen && customerSearchResults.length > 0) {
                              e.preventDefault();
                              setHighlightedOptionIndex((prev) =>
                                prev + 1 < customerSearchResults.length ? prev + 1 : 0
                              );
                            }
                          } else if (e.key === 'ArrowUp') {
                            if (isCustomerDropdownOpen && customerSearchResults.length > 0) {
                              e.preventDefault();
                              setHighlightedOptionIndex((prev) =>
                                prev - 1 >= 0 ? prev - 1 : customerSearchResults.length - 1
                              );
                            }
                          } else if (e.key === 'Enter') {
                            e.preventDefault();
                            if (isCustomerDropdownOpen && customerSearchResults.length > 0) {
                              const targetOpt = customerSearchResults[highlightedOptionIndex];
                              if (targetOpt) {
                                handleSelectCustomerOption(targetOpt);
                              }
                            } else if (!selectedCustomerId && customerSearchInput.trim()) {
                              void runCustomerSearch(customerSearchInput);
                            }
                          } else if (e.key === 'Escape') {
                            if (isCustomerDropdownOpen) {
                              e.preventDefault();
                              setIsCustomerDropdownOpen(false);
                            }
                          }
                        }}
                        className={`w-full text-sm pl-9 pr-9 py-2.5 border rounded-xl bg-white focus:outline-hidden transition-all ${getInputBorderClass(
                          'selectedCustomerId',
                          'border-slate-200 focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20'
                        )}`}
                      />
                      {customerSearchInput && (
                        <button
                          type="button"
                          onMouseDown={(e) => e.preventDefault()}
                          onClick={handleClearCustomerSelection}
                          aria-label="Xóa nội dung tìm khách hàng"
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>

                    {fieldErrors.selectedCustomerId && (
                      <p
                        id="wizard-selectedCustomerId-error"
                        role="alert"
                        className="text-[11px] font-semibold text-rose-600 leading-snug"
                      >
                        {fieldErrors.selectedCustomerId}
                      </p>
                    )}

                    {customerNotFoundMessage && !fieldErrors.selectedCustomerId && (
                      <p
                        id="wizard-existing-customer-notfound"
                        role="status"
                        className="text-[11px] font-medium text-amber-700 leading-snug"
                      >
                        {customerNotFoundMessage}
                      </p>
                    )}

                    {customerOptionsState === 'error' && customerOptionsError && (
                      <div className="p-3 rounded-xl border border-rose-200 bg-rose-50/70 space-y-2 text-xs">
                        <div className="flex items-start gap-2 text-rose-700 font-semibold">
                          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                          <span>{customerOptionsError}</span>
                        </div>
                        <button
                          type="button"
                          onMouseDown={(e) => e.preventDefault()}
                          onClick={() => void runCustomerSearch(customerSearchInput)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white hover:bg-slate-50 text-slate-800 border border-slate-200 font-bold text-xs cursor-pointer"
                        >
                          <RefreshCw className="w-3.5 h-3.5 text-sky-600" />
                          <span>Thử lại</span>
                        </button>
                      </div>
                    )}

                    {/* Danh sách kết quả chỉ hiển thị khi nhấn Enter tìm thấy nhiều hơn 1 khách */}
                    {isCustomerDropdownOpen && customerSearchResults.length > 1 && (
                      <div
                        id="wizard-existing-customer-listbox"
                        role="listbox"
                        aria-label="Danh sách khách hàng tìm thấy"
                        className="rounded-xl border border-slate-200 bg-white shadow-md overflow-hidden"
                      >
                        <div className="max-h-52 overflow-y-auto divide-y divide-slate-100">
                          {customerSearchResults.map((opt, idx) => {
                            const isHighlighted = idx === highlightedOptionIndex;
                            const isSelected = opt.id === selectedCustomerId;
                            const hasDuplicateName = duplicateCustomerNames.has(
                              normalizeSearchName(opt.fullName)
                            );

                            return (
                              <button
                                key={opt.id}
                                ref={(el) => {
                                  optionItemRefs.current[idx] = el;
                                }}
                                id={`wizard-customer-option-${opt.id}`}
                                type="button"
                                role="option"
                                aria-selected={isSelected}
                                onMouseEnter={() => setHighlightedOptionIndex(idx)}
                                onMouseDown={(e) => e.preventDefault()}
                                onClick={() => handleSelectCustomerOption(opt)}
                                className={`w-full px-3.5 py-2.5 text-left flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                                  isSelected
                                    ? 'bg-sky-50 text-sky-900'
                                    : isHighlighted
                                    ? 'bg-slate-100 text-slate-900'
                                    : 'bg-white text-slate-800 hover:bg-slate-50'
                                }`}
                              >
                                <div className="min-w-0 flex items-center gap-2">
                                  <span className="text-xs sm:text-sm font-bold truncate">
                                    {opt.fullName}
                                  </span>
                                  {hasDuplicateName && (
                                    <span className="text-[10px] font-mono font-semibold text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded shrink-0">
                                      {opt.id}
                                    </span>
                                  )}
                                </div>
                                <div className="flex items-center gap-1.5 shrink-0">
                                  <span className="text-xs font-mono font-semibold text-slate-600">
                                    {opt.phone || '—'}
                                  </span>
                                  {isSelected && <Check className="w-3.5 h-3.5 text-sky-600" />}
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Thẻ chi tiết khách hàng đã chọn từ GET /api/customers/{id} */}
                  {selectedCustomerId && (
                    <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 text-xs space-y-1">
                      {customerDetailState === 'loading' ? (
                        <div className="flex items-center gap-2 text-slate-500 py-1">
                          <Loader2 className="w-3.5 h-3.5 text-sky-600 animate-spin" />
                          <span>Đang tải thông tin chi tiết khách hàng...</span>
                        </div>
                      ) : customerDetailState === 'error' ? (
                        <div className="space-y-2">
                          <div className="flex items-start gap-2 text-rose-700 font-semibold">
                            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                            <span>{customerDetailError}</span>
                          </div>
                          {selectedCustomerOption && (
                            <div className="text-slate-700 space-y-0.5">
                              <p>
                                <strong>Họ tên:</strong> {selectedCustomerOption.fullName}
                              </p>
                              <p>
                                <strong>Số điện thoại:</strong> {selectedCustomerOption.phone}
                              </p>
                            </div>
                          )}
                          <button
                            type="button"
                            onClick={() => loadCustomerDetail(selectedCustomerId)}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 font-bold text-[11px] cursor-pointer"
                          >
                            <RefreshCw className="w-3 h-3 text-sky-600" />
                            <span>Tải lại chi tiết</span>
                          </button>
                        </div>
                      ) : (
                        <>
                          <p>
                            <strong>Họ tên:</strong>{' '}
                            {selectedCustomerDetail?.fullName || selectedCustomerOption?.fullName}
                          </p>
                          <p>
                            <strong>Số điện thoại:</strong>{' '}
                            {selectedCustomerDetail?.phone || selectedCustomerOption?.phone}
                          </p>
                          <p>
                            <strong>Số CCCD/Hộ chiếu:</strong>{' '}
                            {selectedCustomerDetail?.identityNumber || 'Chưa cập nhật'}
                          </p>
                          <p>
                            <strong>Giấy phép lái xe:</strong>{' '}
                            {selectedCustomerDetail?.driverLicense || 'Chưa cập nhật'}
                          </p>
                          <p>
                            <strong>Địa chỉ / Nơi lưu trú:</strong>{' '}
                            {selectedCustomerDetail?.address || 'Chưa cập nhật'}
                          </p>
                        </>
                      )}
                    </div>
                  )}
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label
                        htmlFor="wizard-cust-name"
                        className="block text-xs font-bold text-slate-700 mb-1"
                      >
                        Họ và tên khách hàng *
                      </label>
                      <input
                        ref={setFieldRef('custName')}
                        id="wizard-cust-name"
                        type="text"
                        value={custName}
                        aria-invalid={Boolean(fieldErrors.custName)}
                        aria-describedby={
                          fieldErrors.custName ? 'wizard-custName-error' : undefined
                        }
                        onChange={(e) => {
                          const nextVal = e.target.value;
                          setCustName(nextVal);
                          syncStep2ErrorIfPresent({ custName: nextVal });
                        }}
                        placeholder="VD: Nguyễn Văn An"
                        className={`w-full text-sm px-3 py-2 border rounded-lg focus:outline-hidden ${getInputBorderClass(
                          'custName',
                          'border-slate-200 focus:border-blue-500'
                        )}`}
                      />
                      {fieldErrors.custName && (
                        <p
                          id="wizard-custName-error"
                          role="alert"
                          className="text-[11px] font-semibold text-rose-600 mt-1 leading-snug"
                        >
                          {fieldErrors.custName}
                        </p>
                      )}
                    </div>
                    <div>
                      <label
                        htmlFor="wizard-cust-phone"
                        className="block text-xs font-bold text-slate-700 mb-1"
                      >
                        Số điện thoại liên hệ *
                      </label>
                      <input
                        ref={setFieldRef('custPhone')}
                        id="wizard-cust-phone"
                        type="tel"
                        value={custPhone}
                        aria-invalid={Boolean(fieldErrors.custPhone)}
                        aria-describedby={
                          fieldErrors.custPhone ? 'wizard-custPhone-error' : undefined
                        }
                        onChange={(e) => {
                          const nextVal = e.target.value;
                          setCustPhone(nextVal);
                          syncStep2ErrorIfPresent({ custPhone: nextVal });
                        }}
                        placeholder="VD: 0905 123 456"
                        className={`w-full text-sm px-3 py-2 border rounded-lg focus:outline-hidden ${getInputBorderClass(
                          'custPhone',
                          'border-slate-200 focus:border-blue-500'
                        )}`}
                      />
                      {fieldErrors.custPhone && (
                        <p
                          id="wizard-custPhone-error"
                          role="alert"
                          className="text-[11px] font-semibold text-rose-600 mt-1 leading-snug"
                        >
                          {fieldErrors.custPhone}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Số CCCD / Hộ chiếu
                      </label>
                      <input
                        type="text"
                        value={custIdNumber}
                        onChange={(e) => setCustIdNumber(e.target.value)}
                        placeholder="VD: 048092004512"
                        className="w-full text-sm px-3 py-2 border border-slate-200 rounded-lg font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Số GPLX</label>
                      <input
                        type="text"
                        value={custLicense}
                        onChange={(e) => setCustLicense(e.target.value)}
                        placeholder="VD: 480210089211 (Hạng B2/A1)"
                        className="w-full text-sm px-3 py-2 border border-slate-200 rounded-lg font-mono"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Địa chỉ / Khách sạn lưu trú tại TP. Nha Trang
                    </label>
                    <input
                      type="text"
                      value={custAddress}
                      onChange={(e) => setCustAddress(e.target.value)}
                      placeholder="VD: Khách sạn Sheraton, 28 Trần Phú..."
                      className="w-full text-sm px-3 py-2 border border-slate-200 rounded-lg"
                    />
                  </div>
                </div>
              )}
            </div>
          )}

          {/* STEP 3: Temporary Document Preview (Local only, no upload/storage) */}
          {step === 3 && (
            <div className="space-y-4">
              <div className="space-y-1.5">
                <h4 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
                  Bước 3: Đối chiếu hai mặt giấy tờ tùy thân &amp; Bằng lái
                </h4>
                <div className="flex items-start gap-2 rounded-xl border border-sky-200/80 bg-sky-50/70 px-3 py-2 text-xs text-sky-900">
                  <Info className="w-4 h-4 text-sky-600 shrink-0 mt-0.5" />
                  <span>
                    Ảnh giấy tờ chỉ dùng để <strong>xem tạm đối chiếu trên thiết bị này</strong>, không tải lên máy chủ và không lưu cùng hợp đồng. Bước này là tùy chọn.
                  </span>
                </div>
              </div>

              <div className="space-y-3.5">
                {DOCUMENT_GROUPS.map((group) => (
                  <div
                    key={group.title}
                    className="rounded-xl border border-slate-200 bg-slate-50/80 p-3 sm:p-3.5 space-y-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-slate-800">{group.title}</span>
                      <span className="text-[11px] text-slate-500">JPG / PNG · Tùy chọn</span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {group.slots.map((slot) => {
                        const preview = docPreviews[slot.key];
                        const errorMsg = docErrors[slot.key];
                        const errorId = `${slot.inputId}-error`;

                        return (
                          <div
                            key={slot.key}
                            className="rounded-lg border border-slate-200 bg-white p-2.5 space-y-2 flex flex-col"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-semibold text-slate-700">
                                {slot.sideLabel}
                              </span>
                              {preview && (
                                <span className="text-[10px] font-medium text-slate-500 truncate max-w-[140px]" title={preview.fileName}>
                                  {preview.fileName}
                                </span>
                              )}
                            </div>

                            <input
                              ref={(el) => {
                                docInputRefs.current[slot.key] = el;
                              }}
                              id={slot.inputId}
                              type="file"
                              accept="image/jpeg,image/png,.jpg,.jpeg,.png"
                              aria-label={`${group.title} - ${slot.sideLabel}`}
                              aria-invalid={Boolean(errorMsg)}
                              aria-describedby={errorMsg ? errorId : undefined}
                              onChange={(e) =>
                                handleSelectDocumentFile(slot.key, e.target.files?.[0] ?? null)
                              }
                              className="sr-only"
                            />

                            {preview ? (
                              <div className="h-32 sm:h-36 w-full rounded-lg border border-slate-200 bg-slate-100/80 p-1.5 flex items-center justify-center overflow-hidden">
                                <img
                                  src={preview.url}
                                  alt={`${group.title} - ${slot.sideLabel}`}
                                  className="w-full h-full object-contain"
                                />
                              </div>
                            ) : (
                              <label
                                htmlFor={slot.inputId}
                                className="h-32 sm:h-36 w-full rounded-lg border border-dashed border-slate-300 bg-slate-50/70 hover:bg-sky-50/40 hover:border-sky-400 transition-colors flex flex-col items-center justify-center gap-1.5 p-3 text-center cursor-pointer"
                              >
                                <ImageIcon className="w-6 h-6 text-slate-400" />
                                <span className="text-xs font-semibold text-slate-600">
                                  Chọn ảnh {slot.sideLabel.toLowerCase()}
                                </span>
                                <span className="text-[10px] text-slate-400">
                                  Định dạng JPG hoặc PNG
                                </span>
                              </label>
                            )}

                            <div className="flex items-center justify-between gap-2 pt-0.5">
                              {preview ? (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => docInputRefs.current[slot.key]?.click()}
                                    className="inline-flex items-center gap-1 text-xs font-semibold text-sky-700 hover:text-sky-800 hover:underline cursor-pointer"
                                  >
                                    <Upload className="w-3.5 h-3.5" />
                                    <span>Đổi ảnh</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleRemoveDocumentFile(slot.key)}
                                    className="inline-flex items-center gap-1 text-xs font-semibold text-rose-600 hover:text-rose-700 hover:underline cursor-pointer"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                    <span>Xóa ảnh</span>
                                  </button>
                                </>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => docInputRefs.current[slot.key]?.click()}
                                  className="inline-flex items-center gap-1 text-xs font-semibold text-sky-700 hover:text-sky-800 hover:underline cursor-pointer"
                                >
                                  <Upload className="w-3.5 h-3.5" />
                                  <span>Chọn ảnh</span>
                                </button>
                              )}
                            </div>

                            {errorMsg && (
                              <p
                                id={errorId}
                                role="alert"
                                className="text-[11px] font-semibold text-rose-600 leading-snug"
                              >
                                {errorMsg}
                              </p>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>

              <div>
                <label
                  htmlFor="wizard-document-notes"
                  className="block text-xs font-bold text-slate-700 mb-1"
                >
                  Ghi chú đối chiếu giấy tờ
                </label>
                <input
                  id="wizard-document-notes"
                  type="text"
                  value={documentNotes}
                  onChange={(e) => setDocumentNotes(e.target.value)}
                  placeholder="VD: Đã kiểm tra bản gốc CCCD và GPLX hạng B2..."
                  className="w-full text-xs px-3 py-2 border border-slate-200 rounded-lg focus:outline-hidden focus:border-sky-500"
                />
              </div>
            </div>
          )}

          {/* STEP 4: Pricing and Deposit */}
          {step === 4 && (
            <div className="space-y-4">
              <h4 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
                Bước 4: Báo giá dịch vụ & Tiền cọc đảm bảo
              </h4>

              {/* Price Calculation Summary */}
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-3">
                <div className="flex items-center justify-between text-xs pb-2 border-b border-slate-200">
                  <span className="text-slate-600">
                    Tiền thuê xe ({units} {getPricingUnitLabel(pricingType)} × {formatVND(unitRate)}):
                  </span>
                  <span className="font-mono font-bold text-slate-900">
                    {formatVND(baseRentalFee)}
                  </span>
                </div>

                {/* Phí giao nhận xe (tính tách riêng đúng 1 lần) */}
                {(deliveryFeeValue > 0 || hasOutsideStoreLocation) && (
                  <div className="flex items-center justify-between text-xs text-slate-700">
                    <span>Phí giao nhận xe:</span>
                    <span className="font-mono font-semibold text-slate-900">
                      {deliveryFeeValue > 0 ? `+${formatVND(deliveryFeeValue)}` : '0 đ'}
                    </span>
                  </div>
                )}

                {/* Surcharges list */}
                {surcharges.map((s) => (
                  <div
                    key={s.id}
                    className="flex items-center justify-between text-xs text-slate-600"
                  >
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleRemoveSurcharge(s.id)}
                        aria-label={`Xóa phụ phí ${s.reason}`}
                        className="text-rose-500 hover:text-rose-700 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                      <span>{s.reason}</span>
                    </div>
                    <span className="font-mono font-semibold text-slate-800">
                      +{formatVND(s.amount)}
                    </span>
                  </div>
                ))}

                {/* Add surcharge item */}
                <div className="pt-2 border-t border-slate-200 space-y-1.5">
                  <div className="flex flex-wrap sm:flex-nowrap items-start gap-2">
                    <div className="flex-1 min-w-[160px]">
                      <input
                        ref={setFieldRef('surchargeReason')}
                        id="wizard-surcharge-reason"
                        type="text"
                        value={surchargeReason}
                        aria-label="Tên phụ phí"
                        aria-invalid={Boolean(fieldErrors.surchargeReason)}
                        aria-describedby={
                          fieldErrors.surchargeReason ? 'wizard-surchargeReason-error' : undefined
                        }
                        onChange={(e) => {
                          const nextReason = e.target.value;
                          setSurchargeReason(nextReason);
                          syncStep4ErrorsIfPresent({ surchargeReason: nextReason });
                        }}
                        placeholder="Thêm phụ phí (VD: Rửa xe bẩn, Giao xe tận nơi...)"
                        className={`w-full text-xs px-2.5 py-1.5 bg-white border rounded-md focus:outline-hidden ${getInputBorderClass(
                          'surchargeReason',
                          'border-slate-200 focus:border-sky-500'
                        )}`}
                      />
                      {fieldErrors.surchargeReason && (
                        <p
                          id="wizard-surchargeReason-error"
                          role="alert"
                          className="text-[11px] font-semibold text-rose-600 mt-1 leading-snug"
                        >
                          {fieldErrors.surchargeReason}
                        </p>
                      )}
                    </div>
                    <div className="w-32 shrink-0">
                      <input
                        ref={setFieldRef('surchargeAmount')}
                        id="wizard-surcharge-amount"
                        type="text"
                        inputMode="numeric"
                        value={surchargeAmountInput}
                        aria-label="Số tiền phụ phí"
                        aria-invalid={Boolean(fieldErrors.surchargeAmount)}
                        aria-describedby={
                          fieldErrors.surchargeAmount ? 'wizard-surchargeAmount-error' : undefined
                        }
                        onChange={(e) => {
                          handleFormattedMoneyInput(e, (nextAmount) => {
                            setSurchargeAmountInput(nextAmount);
                            setSurchargeAmountTouched(true);
                            syncStep4ErrorsIfPresent({
                              surchargeAmountInput: nextAmount,
                              surchargeAmountTouched: true
                            });
                          });
                        }}
                        placeholder="VD: 50.000"
                        className={`w-full text-xs px-2.5 py-1.5 bg-white border rounded-md font-mono focus:outline-hidden ${getInputBorderClass(
                          'surchargeAmount',
                          'border-slate-200 focus:border-sky-500'
                        )}`}
                      />
                      {fieldErrors.surchargeAmount && (
                        <p
                          id="wizard-surchargeAmount-error"
                          role="alert"
                          className="text-[11px] font-semibold text-rose-600 mt-1 leading-snug"
                        >
                          {fieldErrors.surchargeAmount}
                        </p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={handleAddSurcharge}
                      className="px-3 py-1.5 bg-slate-200 hover:bg-slate-300 rounded-md text-xs font-bold text-slate-700 shrink-0 cursor-pointer"
                    >
                      Thêm
                    </button>
                  </div>
                </div>

                {/* Discount */}
                <div className="pt-2 border-t border-slate-200 space-y-1">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <label htmlFor="wizard-discount" className="text-slate-600">
                      Chiết khấu / Giảm giá:
                    </label>
                    <div className="flex items-center gap-1">
                      <input
                        ref={setFieldRef('discount')}
                        id="wizard-discount"
                        type="text"
                        inputMode="numeric"
                        value={discountInput}
                        aria-invalid={Boolean(fieldErrors.discount)}
                        aria-describedby={
                          fieldErrors.discount ? 'wizard-discount-error' : undefined
                        }
                        onChange={(e) => {
                          handleFormattedMoneyInput(e, (nextVal) => {
                            setDiscountInput(nextVal);
                            syncStep4ErrorsIfPresent({ discountInput: nextVal });
                          });
                        }}
                        className={`w-32 text-xs px-2 py-1 bg-white border rounded-md font-mono text-right focus:outline-hidden ${getInputBorderClass(
                          'discount',
                          'border-slate-200 focus:border-sky-500'
                        )}`}
                      />
                      <span className="text-slate-500">đ</span>
                    </div>
                  </div>
                  {fieldErrors.discount && (
                    <p
                      id="wizard-discount-error"
                      role="alert"
                      className="text-[11px] font-semibold text-rose-600 text-right leading-snug"
                    >
                      {fieldErrors.discount}
                    </p>
                  )}
                </div>

                {/* Total Service Fee */}
                <div className="flex items-center justify-between text-sm font-extrabold pt-2 border-t border-slate-300">
                  <span className="text-slate-900">TỔNG TIỀN DỊCH VỤ THUÊ:</span>
                  <span className="font-mono text-blue-700 text-base">
                    {formatVND(totalServiceFee)}
                  </span>
                </div>
              </div>

              {/* Deposit Section (Explicitly separated!) */}
              <div className="p-4 bg-indigo-50/70 rounded-xl border border-indigo-200 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <label
                      htmlFor="wizard-deposit"
                      className="text-xs font-bold text-indigo-900 uppercase tracking-wider block"
                    >
                      Tiền cọc đảm bảo hợp đồng (Bắt buộc) *
                    </label>
                    <span className="text-[11px] text-indigo-700">
                      Khoản tiền cọc này được giữ độc lập, không tính vào doanh thu thuê xe.
                    </span>
                  </div>
                  <span className="text-xs bg-indigo-200 text-indigo-900 font-bold px-2 py-0.5 rounded shrink-0">
                    Tách riêng
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <input
                    ref={setFieldRef('deposit')}
                    id="wizard-deposit"
                    type="text"
                    inputMode="numeric"
                    value={depositInput}
                    aria-invalid={Boolean(fieldErrors.deposit)}
                    aria-describedby={fieldErrors.deposit ? 'wizard-deposit-error' : undefined}
                    onChange={(e) => {
                      handleFormattedMoneyInput(e, (nextVal) => {
                        setDepositInput(nextVal);
                        setDepositAutoVehicleType(null);
                        syncStep4ErrorsIfPresent({ depositInput: nextVal });
                      });
                    }}
                    className={`w-full sm:w-48 text-base font-extrabold font-mono px-3 py-1.5 bg-white border rounded-lg text-indigo-800 focus:outline-hidden ${getInputBorderClass(
                      'deposit',
                      'border-indigo-300 focus:border-indigo-500'
                    )}`}
                  />
                  <span className="text-xs text-indigo-900 font-semibold">
                    (Gợi ý: Ô tô 5.000.000 đ, Xe máy 1.000.000 đ)
                  </span>
                </div>
                {fieldErrors.deposit && (
                  <p
                    id="wizard-deposit-error"
                    role="alert"
                    className="text-[11px] font-semibold text-rose-600 leading-snug"
                  >
                    {fieldErrors.deposit}
                  </p>
                )}
              </div>

              {/* Initial Paid Amount */}
              <div className="bg-white p-3 rounded-lg border border-slate-200 space-y-1">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <label htmlFor="wizard-initial-paid" className="font-bold text-slate-700">
                    Khách thanh toán trước tiền thuê:
                  </label>
                  <input
                    ref={setFieldRef('initialAmountPaid')}
                    id="wizard-initial-paid"
                    type="text"
                    inputMode="numeric"
                    value={initialAmountPaidInput}
                    aria-invalid={Boolean(fieldErrors.initialAmountPaid)}
                    aria-describedby={
                      fieldErrors.initialAmountPaid ? 'wizard-initialAmountPaid-error' : undefined
                    }
                    onChange={(e) => {
                      handleFormattedMoneyInput(e, (nextVal) => {
                        setInitialAmountPaidInput(nextVal);
                        syncStep4ErrorsIfPresent({ initialAmountPaidInput: nextVal });
                      });
                    }}
                    className={`w-36 text-xs px-2.5 py-1.5 border rounded-md font-mono text-right focus:outline-hidden ${getInputBorderClass(
                      'initialAmountPaid',
                      'border-slate-200 focus:border-sky-500'
                    )}`}
                  />
                </div>
                {fieldErrors.initialAmountPaid && (
                  <p
                    id="wizard-initialAmountPaid-error"
                    role="alert"
                    className="text-[11px] font-semibold text-rose-600 text-right leading-snug"
                  >
                    {fieldErrors.initialAmountPaid}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Ghi chú hợp đồng
                </label>
                <input
                  type="text"
                  value={contractNote}
                  onChange={(e) => setContractNote(e.target.value)}
                  className="w-full text-xs px-3 py-2 border border-slate-200 rounded-lg"
                />
              </div>
            </div>
          )}

          {/* STEP 5: Final Review & Confirmation */}
          {step === 5 && (
            <div className="space-y-4">
              <h4 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
                Bước 5: Kiểm tra và xác nhận lập hợp đồng
              </h4>

              <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-3 text-xs">
                <div className="grid grid-cols-2 gap-4 pb-3 border-b border-slate-200">
                  <div>
                    <span className="text-slate-400 block">Phương tiện:</span>
                    <strong className="text-slate-900 text-sm">{selectedVehicle?.name}</strong>
                    <p className="font-mono text-slate-600 font-bold">
                      {selectedVehicle?.plateNumber}
                    </p>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Khách hàng:</span>
                    <strong className="text-slate-900 text-sm">
                      {isNewCustomer
                        ? custName
                        : selectedCustomerDetail?.fullName || selectedCustomerOption?.fullName}
                    </strong>
                    <p className="text-slate-600 font-mono">
                      {isNewCustomer
                        ? custPhone
                        : selectedCustomerDetail?.phone || selectedCustomerOption?.phone}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pb-3 border-b border-slate-200">
                  <div>
                    <span className="text-slate-400 block">Thời gian nhận xe:</span>
                    <strong className="text-slate-800">{formatDateTime(startIsoUtc)}</strong>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Thời gian trả xe:</span>
                    <strong className="text-slate-800">{formatDateTime(endIsoUtc)}</strong>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Gói &amp; Thời lượng:</span>
                    <strong className="text-sky-700">
                      {getPricingTypeLabel(pricingType)} · {durationText}
                    </strong>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pb-3 border-b border-slate-200">
                  <div>
                    <span className="text-slate-400 block">Nơi nhận xe:</span>
                    <strong className="text-slate-800 break-words">{formattedPickupLocation}</strong>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Nơi trả xe:</span>
                    <strong className="text-slate-800 break-words">{formattedReturnLocation}</strong>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Phí giao nhận xe:</span>
                    <strong className="font-mono text-slate-900">
                      {formatVND(deliveryFeeValue)}
                    </strong>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 sm:gap-3 pt-1">
                  <div className="p-2.5 rounded-lg bg-white border border-slate-200">
                    <span className="text-[10px] uppercase font-bold text-slate-400 block">
                      Tiền dịch vụ
                    </span>
                    <span className="text-base font-extrabold text-blue-700 font-mono">
                      {formatVND(totalServiceFee)}
                    </span>
                  </div>
                  <div className="p-2.5 rounded-lg bg-indigo-50 border border-indigo-200">
                    <span className="text-[10px] uppercase font-bold text-indigo-700 block">
                      Tiền cọc giữ
                    </span>
                    <span className="text-base font-extrabold text-indigo-800 font-mono">
                      {formatVND(depositValue)}
                    </span>
                  </div>
                  <div className="p-2.5 rounded-lg bg-white border border-slate-200">
                    <span className="text-[10px] uppercase font-bold text-slate-400 block">
                      Khách trả trước
                    </span>
                    <span className="text-base font-extrabold text-emerald-700 font-mono">
                      {formatVND(initialAmountPaidValue)}
                    </span>
                  </div>
                </div>
              </div>

              <div className="p-3 bg-emerald-50 rounded-xl border border-emerald-200 text-xs text-emerald-900 flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>
                  Hợp đồng sau khi tạo sẽ chuyển sang trạng thái <strong>Đã xác nhận</strong> và xe
                  sẽ được giữ chỗ sẵn sàng bàn giao cho khách.
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Wizard Footer Controls */}
        <div className="px-4 sm:px-5 py-3 sm:py-3.5 border-t border-slate-200/80 flex items-center justify-between gap-2 bg-slate-50 shrink-0">
          <div>
            {step > 1 && (
              <button
                type="button"
                onClick={() => {
                  setIsCustomerDropdownOpen(false);
                  setStep((s) => s - 1);
                }}
                className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 flex items-center gap-1.5 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Quay lại</span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setIsCreateContractOpen(false)}
              className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg cursor-pointer"
            >
              Hủy
            </button>

            {step === 1 && (
              <button
                type="button"
                onClick={handleNextStep1}
                className="px-5 py-2.5 text-xs font-bold text-white bg-orange-500 hover:bg-orange-600 active:bg-orange-700 rounded-xl shadow-sm shadow-orange-500/20 flex items-center gap-1.5 transition-all cursor-pointer"
              >
                <span>Tiếp tục</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
            {step === 2 && (
              <button
                type="button"
                onClick={handleNextStep2}
                className="px-5 py-2.5 text-xs font-bold text-white bg-orange-500 hover:bg-orange-600 active:bg-orange-700 rounded-xl shadow-sm shadow-orange-500/20 flex items-center gap-1.5 transition-all cursor-pointer"
              >
                <span>Tiếp tục</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
            {step === 3 && (
              <button
                type="button"
                onClick={handleNextStep3}
                className="px-5 py-2.5 text-xs font-bold text-white bg-orange-500 hover:bg-orange-600 active:bg-orange-700 rounded-xl shadow-sm shadow-orange-500/20 flex items-center gap-1.5 transition-all cursor-pointer"
              >
                <span>Tiếp tục</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
            {step === 4 && (
              <button
                type="button"
                onClick={handleNextStep4}
                className="px-5 py-2.5 text-xs font-bold text-white bg-orange-500 hover:bg-orange-600 active:bg-orange-700 rounded-xl shadow-sm shadow-orange-500/20 flex items-center gap-1.5 transition-all cursor-pointer"
              >
                <span>Tiếp tục kiểm tra</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
            {step === 5 && (
              <button
                type="button"
                disabled={isSubmitting}
                onClick={() => void handleConfirmCreateContract()}
                className="px-6 py-2.5 text-xs font-bold text-white bg-orange-500 hover:bg-orange-600 active:bg-orange-700 disabled:opacity-60 disabled:cursor-not-allowed rounded-xl shadow-sm shadow-orange-500/25 flex items-center gap-1.5 transition-all cursor-pointer"
              >
                {isSubmitting ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Check className="w-4 h-4" />
                )}
                <span>{isSubmitting ? 'Đang lưu hợp đồng...' : 'Hoàn tất & Ký hợp đồng'}</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
