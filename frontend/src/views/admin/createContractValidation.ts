import { formatVND } from '../../utils/formatters';

export type WizardLocationType = 'store' | 'airport' | 'hotel' | 'other';

export const MAX_LOCATION_LENGTH = 500;
export const MAX_FEE_VND = 1_000_000_000;

export function formatWizardLocationString(
  type: WizardLocationType,
  address: string,
  storeAddress?: string
): string {
  const cleanAddr = address.trim();
  switch (type) {
    case 'store': {
      const storeAddr = (storeAddress || '25 Lê Lợi, TP. Nha Trang').trim();
      return storeAddr ? `Tại cửa hàng (${storeAddr})` : 'Tại cửa hàng';
    }
    case 'airport':
      return 'Sân bay Cam Ranh';
    case 'hotel':
      return cleanAddr ? `Khách sạn / Nơi lưu trú: ${cleanAddr}` : 'Khách sạn / Nơi lưu trú';
    case 'other':
      return cleanAddr ? `Địa chỉ khác: ${cleanAddr}` : 'Địa chỉ khác';
  }
}

export function locationRequiresAddress(type: WizardLocationType): boolean {
  return type === 'hotel' || type === 'other';
}

export function formatVndDigitsInput(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  // Nếu chứa ký tự không hợp lệ (chữ cái, ký hiệu lạ...), giữ nguyên để validation báo lỗi thay vì âm thầm xóa
  if (!/^-?[\d.,\s]*$/.test(trimmed)) {
    return raw;
  }
  const isNegative = trimmed.startsWith('-');
  const withoutSign = isNegative ? trimmed.slice(1) : trimmed;
  // Nếu có dấu '-' ở giữa chuỗi thì giữ nguyên để validation báo lỗi
  if (withoutSign.includes('-')) {
    return raw;
  }
  const digitsOnly = withoutSign.replace(/[.,\s]/g, '');
  if (!digitsOnly) {
    return isNegative ? '-' : '';
  }
  const normalizedDigits = digitsOnly.replace(/^0+(?=\d)/, '');
  const grouped = normalizedDigits.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return isNegative ? `-${grouped}` : grouped;
}

export function parseVndMoneyInput(raw: string): number | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (!/^-?[\d.,\s]+$/.test(trimmed)) return null;
  const cleaned = trimmed.replace(/[.,\s]/g, '');
  if (!/^-?\d+$/.test(cleaned)) return null;
  const n = Number(cleaned);
  return Number.isSafeInteger(n) ? n : null;
}

export function parseStrictNonNegativeInt(raw: string): number | null {
  const trimmed = raw.trim();
  if (!trimmed) return 0;
  const n = parseVndMoneyInput(trimmed);
  return n !== null && n >= 0 ? n : null;
}

export type WizardFieldKey =
  | 'pickupDate'
  | 'pickupTime'
  | 'returnDate'
  | 'returnTime'
  | 'pickupAddress'
  | 'returnAddress'
  | 'deliveryFee'
  | 'vehicle'
  | 'selectedCustomerId'
  | 'custName'
  | 'custPhone'
  | 'surchargeReason'
  | 'surchargeAmount'
  | 'discount'
  | 'deposit'
  | 'initialAmountPaid';

export type WizardFieldErrors = Partial<Record<WizardFieldKey, string>>;

export const STEP_FIELD_ORDER: Record<1 | 2 | 4, WizardFieldKey[]> = {
  1: [
    'pickupDate',
    'pickupTime',
    'returnDate',
    'returnTime',
    'pickupAddress',
    'returnAddress',
    'deliveryFee',
    'vehicle'
  ],
  2: ['selectedCustomerId', 'custName', 'custPhone'],
  4: ['surchargeReason', 'surchargeAmount', 'discount', 'deposit', 'initialAmountPaid']
};

export const DEFAULT_SURCHARGE_AMOUNT_INPUT = '';

export function isValidDateInput(dateStr: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return false;
  const [y, m, day] = dateStr.split('-').map(Number);
  const d = new Date(y, m - 1, day, 12, 0, 0, 0);
  return (
    !isNaN(d.getTime()) &&
    d.getFullYear() === y &&
    d.getMonth() === m - 1 &&
    d.getDate() === day
  );
}

export function isValidTimeInput(timeStr: string): boolean {
  if (!/^\d{2}:\d{2}$/.test(timeStr)) return false;
  const [hh, mm] = timeStr.split(':').map(Number);
  return hh >= 0 && hh <= 23 && mm >= 0 && mm <= 59;
}

export function parseLocalDateTime(dateStr: string, timeStr: string): Date | null {
  if (!isValidDateInput(dateStr) || !isValidTimeInput(timeStr)) {
    return null;
  }
  const [y, m, day] = dateStr.split('-').map(Number);
  const [hh, mm] = timeStr.split(':').map(Number);
  const d = new Date(y, m - 1, day, hh, mm, 0, 0);
  if (
    isNaN(d.getTime()) ||
    d.getFullYear() !== y ||
    d.getMonth() !== m - 1 ||
    d.getDate() !== day
  ) {
    return null;
  }
  return d;
}

export function parseStrictFiniteNumber(raw: string): number | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (!/^-?\d+(\.\d+)?$/.test(trimmed)) return null;
  const n = Number(trimmed);
  return Number.isFinite(n) ? n : null;
}

export function validatePhoneInput(raw: string): string | undefined {
  const trimmed = raw.trim();
  if (!trimmed) {
    return 'Vui lòng nhập số điện thoại liên hệ.';
  }
  if (!/^\+?[\d\s.\-()]+$/.test(trimmed)) {
    return 'Số điện thoại chỉ được chứa chữ số, dấu + ở đầu và ký tự phân cách hợp lệ (-, ., khoảng trắng).';
  }
  const digits = trimmed.replace(/\D/g, '');
  if (digits.length < 9 || digits.length > 12) {
    return 'Số điện thoại phải có từ 9 đến 12 chữ số.';
  }
  return undefined;
}

export function validateStep1Fields(params: {
  pickupDate: string;
  pickupTime: string;
  returnDate: string;
  returnTime: string;
  pickupLocationType: WizardLocationType;
  pickupAddress: string;
  sameReturnLocation: boolean;
  returnLocationType: WizardLocationType;
  returnAddress: string;
  deliveryFeeInput: string;
  storeAddress?: string;
  selectedVehicleId: string;
  checkVehicleAvailability: (
    vehicleId: string,
    startDate: string,
    endDate: string
  ) => { available: boolean; conflictReason?: string };
}): WizardFieldErrors {
  const {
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
    storeAddress,
    selectedVehicleId,
    checkVehicleAvailability
  } = params;

  const errors: WizardFieldErrors = {};

  if (!isValidDateInput(pickupDate)) {
    errors.pickupDate = 'Vui lòng chọn ngày nhận xe hợp lệ.';
  }
  if (!isValidTimeInput(pickupTime)) {
    errors.pickupTime = 'Vui lòng chọn giờ nhận xe hợp lệ.';
  }
  if (!isValidDateInput(returnDate)) {
    errors.returnDate = 'Vui lòng chọn ngày trả xe hợp lệ.';
  }
  if (!isValidTimeInput(returnTime)) {
    errors.returnTime = 'Vui lòng chọn giờ trả xe hợp lệ.';
  }

  const startObj = parseLocalDateTime(pickupDate, pickupTime);
  const endObj = parseLocalDateTime(returnDate, returnTime);

  if (startObj && endObj && endObj.getTime() <= startObj.getTime()) {
    if (returnDate < pickupDate) {
      errors.returnDate = 'Ngày trả xe phải bằng hoặc sau ngày nhận xe.';
    } else {
      errors.returnTime = 'Giờ trả xe phải sau thời điểm nhận xe.';
    }
  }

  // Kiểm tra địa chỉ nơi nhận khi chọn khách sạn/nơi lưu trú hoặc địa chỉ khác
  if (locationRequiresAddress(pickupLocationType)) {
    if (!pickupAddress.trim()) {
      errors.pickupAddress =
        pickupLocationType === 'hotel'
          ? 'Vui lòng nhập tên khách sạn hoặc địa chỉ nơi lưu trú để nhận xe.'
          : 'Vui lòng nhập địa chỉ nhận xe cụ thể.';
    } else if (
      formatWizardLocationString(pickupLocationType, pickupAddress, storeAddress).length >
      MAX_LOCATION_LENGTH
    ) {
      errors.pickupAddress = `Địa điểm nhận xe không được vượt quá ${MAX_LOCATION_LENGTH} ký tự.`;
    }
  }

  // Kiểm tra địa chỉ nơi trả khi chọn riêng và thuộc loại cần địa chỉ
  if (!sameReturnLocation && locationRequiresAddress(returnLocationType)) {
    if (!returnAddress.trim()) {
      errors.returnAddress =
        returnLocationType === 'hotel'
          ? 'Vui lòng nhập tên khách sạn hoặc địa chỉ nơi lưu trú để trả xe.'
          : 'Vui lòng nhập địa chỉ trả xe cụ thể.';
    } else if (
      formatWizardLocationString(returnLocationType, returnAddress, storeAddress).length >
      MAX_LOCATION_LENGTH
    ) {
      errors.returnAddress = `Địa điểm trả xe không được vượt quá ${MAX_LOCATION_LENGTH} ký tự.`;
    }
  }

  // Phí giao nhận tùy chọn khi có ít nhất 1 điểm ngoài cửa hàng (số nguyên VND 0..1 tỷ)
  const hasOutsideStoreLocation =
    pickupLocationType !== 'store' || (!sameReturnLocation && returnLocationType !== 'store');
  if (hasOutsideStoreLocation) {
    const parsedDelivery = parseStrictNonNegativeInt(deliveryFeeInput);
    if (parsedDelivery === null) {
      errors.deliveryFee = 'Phí giao nhận phải là số nguyên không âm (VND).';
    } else if (parsedDelivery > MAX_FEE_VND) {
      errors.deliveryFee = `Phí giao nhận không được vượt quá ${formatVND(MAX_FEE_VND)}.`;
    }
  }

  if (!selectedVehicleId) {
    errors.vehicle = 'Vui lòng chọn một phương tiện còn trống.';
  } else if (startObj && endObj && endObj.getTime() > startObj.getTime()) {
    const availability = checkVehicleAvailability(
      selectedVehicleId,
      startObj.toISOString(),
      endObj.toISOString()
    );
    if (!availability.available) {
      errors.vehicle =
        availability.conflictReason ||
        'Xe đang bận trong khoảng thời gian đã chọn. Vui lòng chọn xe hoặc lịch khác.';
    }
  }

  return errors;
}

export function normalizeSearchName(value: string): string {
  return value
    .replace(/Đ/g, 'D')
    .replace(/đ/g, 'd')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

export function getNormalizedPhoneVariants(value: string): string[] {
  const digits = value.replace(/\D/g, '');
  if (!digits) return [];
  const variants = new Set<string>([digits]);
  if (digits.startsWith('84') && digits.length >= 3) {
    variants.add('0' + digits.slice(2));
  } else if (digits.startsWith('0') && digits.length >= 2) {
    variants.add('84' + digits.slice(1));
  }
  return Array.from(variants);
}

export function matchesCustomerOption(
  option: { fullName: string; phone: string },
  query: string
): boolean {
  const trimmed = query.trim();
  if (!trimmed) return true;

  const normQueryName = normalizeSearchName(trimmed);
  const normOptionName = normalizeSearchName(option.fullName);
  if (normQueryName && normOptionName.includes(normQueryName)) {
    return true;
  }

  const queryPhoneVariants = getNormalizedPhoneVariants(trimmed);
  if (queryPhoneVariants.length > 0) {
    const optionPhoneVariants = getNormalizedPhoneVariants(option.phone);
    for (const qv of queryPhoneVariants) {
      if (optionPhoneVariants.some((ov) => ov.includes(qv))) {
        return true;
      }
    }
  }

  return false;
}

export function validateStep2Fields(params: {
  isNewCustomer: boolean;
  selectedCustomerId: string;
  customerSearchInput?: string;
  custName: string;
  custPhone: string;
}): WizardFieldErrors {
  const { isNewCustomer, selectedCustomerId, customerSearchInput, custName, custPhone } = params;
  const errors: WizardFieldErrors = {};

  if (!isNewCustomer) {
    if (!selectedCustomerId) {
      errors.selectedCustomerId = customerSearchInput?.trim()
        ? 'Vui lòng chọn một khách hàng từ danh sách gợi ý.'
        : 'Vui lòng tìm và chọn khách hàng từ danh sách.';
    }
    return errors;
  }

  if (!custName.trim()) {
    errors.custName = 'Vui lòng nhập họ và tên khách hàng.';
  }

  const phoneError = validatePhoneInput(custPhone);
  if (phoneError) {
    errors.custPhone = phoneError;
  }

  return errors;
}

export function validateSurchargeDraftFields(params: {
  surchargeReason: string;
  surchargeAmountInput: string;
  surchargeAmountTouched: boolean;
  mode: 'add' | 'next';
}): WizardFieldErrors {
  const { surchargeReason, surchargeAmountInput, surchargeAmountTouched, mode } = params;
  const errors: WizardFieldErrors = {};
  const trimmedReason = surchargeReason.trim();
  const trimmedAmount = surchargeAmountInput.trim();
  const parsedAmount = parseVndMoneyInput(surchargeAmountInput);

  if (mode === 'add') {
    if (!trimmedReason) {
      errors.surchargeReason = 'Vui lòng nhập tên phụ phí trước khi thêm.';
    }
    if (parsedAmount === null) {
      errors.surchargeAmount = 'Vui lòng nhập số tiền phụ phí hợp lệ.';
    } else if (parsedAmount <= 0) {
      errors.surchargeAmount = 'Số tiền phụ phí phải lớn hơn 0 đ.';
    }
    return errors;
  }

  // mode === 'next': cho qua khi cả hai ô phụ phí đều trống
  const isCompletelyBlank = trimmedReason === '' && trimmedAmount === '';
  if (isCompletelyBlank) {
    return errors;
  }

  if (trimmedReason !== '') {
    errors.surchargeReason =
      'Bạn đang nhập dở phụ phí. Hãy bấm "Thêm" để áp dụng hoặc xóa trống nếu không dùng.';
    if (parsedAmount === null) {
      errors.surchargeAmount = 'Vui lòng nhập số tiền phụ phí hợp lệ.';
    } else if (parsedAmount <= 0) {
      errors.surchargeAmount = 'Số tiền phụ phí phải lớn hơn 0 đ.';
    }
    return errors;
  }

  // Người dùng đã sửa số tiền phụ phí khác mặc định nhưng chưa nhập tên phụ phí
  errors.surchargeReason =
    'Vui lòng nhập tên phụ phí rồi bấm "Thêm", hoặc xóa trống nếu không thêm phụ phí.';
  if (parsedAmount === null) {
    errors.surchargeAmount = 'Vui lòng nhập số tiền phụ phí hợp lệ.';
  } else if (parsedAmount <= 0) {
    errors.surchargeAmount = 'Số tiền phụ phí phải lớn hơn 0 đ.';
  }
  return errors;
}

export function validateStep4Fields(params: {
  surchargeReason: string;
  surchargeAmountInput: string;
  surchargeAmountTouched: boolean;
  discountInput: string;
  depositInput: string;
  initialAmountPaidInput: string;
  baseRentalFee: number;
  deliveryFee?: number;
  totalSurcharges: number;
}): WizardFieldErrors {
  const {
    surchargeReason,
    surchargeAmountInput,
    surchargeAmountTouched,
    discountInput,
    depositInput,
    initialAmountPaidInput,
    baseRentalFee,
    deliveryFee = 0,
    totalSurcharges
  } = params;

  const errors: WizardFieldErrors = {
    ...validateSurchargeDraftFields({
      surchargeReason,
      surchargeAmountInput,
      surchargeAmountTouched,
      mode: 'next'
    })
  };

  if (totalSurcharges > MAX_FEE_VND) {
    errors.surchargeAmount = `Tổng phụ phí khác không được vượt quá ${formatVND(MAX_FEE_VND)}.`;
  }

  const maxDiscount = Math.max(0, baseRentalFee + deliveryFee + totalSurcharges);
  const parsedDiscount = parseVndMoneyInput(discountInput);
  if (parsedDiscount === null) {
    errors.discount = 'Vui lòng nhập số tiền giảm giá hợp lệ (từ 0 đ trở lên).';
  } else if (parsedDiscount < 0) {
    errors.discount = 'Giảm giá không được là số âm.';
  } else if (parsedDiscount > maxDiscount) {
    errors.discount = `Giảm giá không được vượt quá tổng tiền thuê và phụ phí (${formatVND(maxDiscount)}).`;
  }

  const parsedDeposit = parseVndMoneyInput(depositInput);
  if (parsedDeposit === null) {
    errors.deposit = 'Vui lòng nhập số tiền cọc đảm bảo hợp lệ.';
  } else if (parsedDeposit <= 0) {
    errors.deposit = 'Tiền cọc đảm bảo là bắt buộc và phải lớn hơn 0 đ.';
  }

  const parsedPaid = parseVndMoneyInput(initialAmountPaidInput);
  if (parsedPaid === null) {
    errors.initialAmountPaid = 'Vui lòng nhập số tiền khách trả trước hợp lệ.';
  } else if (parsedPaid < 0) {
    errors.initialAmountPaid = 'Số tiền khách trả trước không được là số âm.';
  }

  return errors;
}

export function getFirstErrorField(
  step: 1 | 2 | 4,
  errors: WizardFieldErrors
): WizardFieldKey | null {
  for (const key of STEP_FIELD_ORDER[step]) {
    if (errors[key]) return key;
  }
  return null;
}
