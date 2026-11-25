import React, { useRef, useState } from 'react';
import { Upload, Loader2, Trash2, Image as ImageIcon, CheckCircle2 } from 'lucide-react';
import { uploadImageToStorageApi } from '../../services/api';

export type VehicleImageSlotKey = 'image' | 'interiorImage' | 'trunkImage';

export interface VehicleImagesValue {
  image: string;
  interiorImage: string;
  trunkImage: string;
}

interface VehicleImageUploadSlotsProps {
  values: VehicleImagesValue;
  onChange: (slot: VehicleImageSlotKey, url: string) => void;
  onUploadingChange?: (isUploading: boolean) => void;
  onError?: (message: string) => void;
  onSuccess?: (message: string) => void;
  requiredExterior?: boolean;
}

const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB
const ALLOWED_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.webp'];

const SLOT_CONFIG: Array<{
  key: VehicleImageSlotKey;
  label: string;
  hint: string;
}> = [
  {
    key: 'image',
    label: 'Ảnh ngoại thất',
    hint: 'Góc nhìn toàn cảnh bên ngoài xe'
  },
  {
    key: 'interiorImage',
    label: 'Ảnh nội thất / Mặt đồng hồ',
    hint: 'Khoang lái, vô lăng hoặc đồng hồ xe'
  },
  {
    key: 'trunkImage',
    label: 'Ảnh cốp xe',
    hint: 'Khoang chứa hành lý / cốp dưới yên'
  }
];

function validateImageFile(file: File): string | null {
  const lowerName = file.name.toLowerCase();
  const hasAllowedExt = ALLOWED_EXTENSIONS.some((ext) => lowerName.endsWith(ext));
  const isImageMime = file.type.startsWith('image/');
  if (!isImageMime && !hasAllowedExt) {
    return 'Chỉ hỗ trợ tải ảnh định dạng JPG, JPEG, PNG hoặc WEBP.';
  }
  if (file.size > MAX_FILE_SIZE_BYTES) {
    return 'Dung lượng ảnh tối đa là 10 MB. Vui lòng chọn ảnh nhẹ hơn.';
  }
  return null;
}

/**
 * Reusable 3-slot uploader for vehicle photos (exterior, interior, trunk) to Supabase Storage.
 */
export const VehicleImageUploadSlots: React.FC<VehicleImageUploadSlotsProps> = ({
  values,
  onChange,
  onUploadingChange,
  onError,
  onSuccess,
  requiredExterior = false
}) => {
  const [uploadingSlots, setUploadingSlots] = useState<Record<VehicleImageSlotKey, boolean>>({
    image: false,
    interiorImage: false,
    trunkImage: false
  });

  const inputRefs: Record<VehicleImageSlotKey, React.RefObject<HTMLInputElement | null>> = {
    image: useRef<HTMLInputElement>(null),
    interiorImage: useRef<HTMLInputElement>(null),
    trunkImage: useRef<HTMLInputElement>(null)
  };

  const setSlotLoading = (slot: VehicleImageSlotKey, loading: boolean) => {
    setUploadingSlots((prev) => {
      const next = { ...prev, [slot]: loading };
      const anyLoading = Object.values(next).some(Boolean);
      onUploadingChange?.(anyLoading);
      return next;
    });
  };

  const handleFileChange = async (
    slot: VehicleImageSlotKey,
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const validationError = validateImageFile(file);
    if (validationError) {
      onError?.(validationError);
      return;
    }

    setSlotLoading(slot, true);
    try {
      const result = await uploadImageToStorageApi(file, 'vehicles');
      onChange(slot, result.url);
      const slotLabel = SLOT_CONFIG.find((s) => s.key === slot)?.label || 'Ảnh xe';
      onSuccess?.(`Đã tải ${slotLabel.toLowerCase()} lên hệ thống thành công`);
    } catch (err: any) {
      onError?.(err?.message || 'Không thể tải ảnh lên máy chủ. Vui lòng thử lại!');
    } finally {
      setSlotLoading(slot, false);
    }
  };

  return (
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
      {SLOT_CONFIG.map((slot) => {
        const currentUrl = values[slot.key];
        const isUploading = uploadingSlots[slot.key];
        const isRequired = slot.key === 'image' && requiredExterior;

        return (
          <div
            key={slot.key}
            className="rounded-xl border border-slate-200 bg-slate-50/70 p-2.5 flex flex-col gap-2"
          >
            <div className="flex items-center justify-between gap-1">
              <span className="text-xs font-bold text-slate-800 truncate">
                {slot.label}
                {isRequired && <span className="text-rose-600 ml-0.5">*</span>}
              </span>
              {currentUrl && !isUploading && (
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              )}
            </div>

            <input
              ref={inputRefs[slot.key]}
              type="file"
              accept="image/*"
              onChange={(e) => handleFileChange(slot.key, e)}
              className="hidden"
            />

            <div
              onClick={() => {
                if (!isUploading) inputRefs[slot.key].current?.click();
              }}
              className={`relative aspect-4/3 rounded-lg border-2 border-dashed overflow-hidden flex flex-col items-center justify-center transition-all cursor-pointer ${
                isUploading
                  ? 'border-sky-400 bg-sky-50/70 cursor-wait'
                  : currentUrl
                  ? 'border-slate-200 bg-white hover:border-sky-400'
                  : 'border-slate-300 bg-white hover:border-sky-500 hover:bg-sky-50/40'
              }`}
            >
              {isUploading ? (
                <div className="flex flex-col items-center gap-1.5 text-sky-700 p-2 text-center">
                  <Loader2 className="w-6 h-6 animate-spin" />
                  <span className="text-[11px] font-bold">Đang tải ảnh...</span>
                </div>
              ) : currentUrl ? (
                <img
                  src={currentUrl}
                  alt={slot.label}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="flex flex-col items-center gap-1.5 text-slate-400 p-2 text-center">
                  <ImageIcon className="w-6 h-6 text-slate-300" />
                  <span className="text-[11px] font-semibold text-slate-600">Chọn ảnh từ thiết bị</span>
                  <span className="text-[10px] text-slate-400 leading-tight">{slot.hint}</span>
                </div>
              )}
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={isUploading}
                onClick={() => inputRefs[slot.key].current?.click()}
                className="flex-1 py-1.5 px-2 rounded-lg text-[11px] font-bold bg-white border border-slate-200 text-slate-700 hover:bg-sky-50 hover:text-sky-700 hover:border-sky-300 disabled:opacity-50 transition-colors flex items-center justify-center gap-1 cursor-pointer"
              >
                <Upload className="w-3 h-3" />
                <span>{currentUrl ? 'Đổi ảnh' : 'Tải ảnh lên'}</span>
              </button>
              {currentUrl && !isUploading && (
                <button
                  type="button"
                  onClick={() => onChange(slot.key, '')}
                  title="Xóa ảnh này"
                  className="p-1.5 rounded-lg bg-white border border-slate-200 text-rose-600 hover:bg-rose-50 hover:border-rose-200 transition-colors cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
};
