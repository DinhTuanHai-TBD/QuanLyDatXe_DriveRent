import React from 'react';

/**
 * Lưới thẻ xe dạng khung xương ánh sáng chạy ngang (Skeleton Shimmer)
 * dùng khi đang tải dữ liệu xe từ máy chủ.
 */
export const VehicleCardSkeletonGrid: React.FC<{ count?: number }> = ({ count = 4 }) => {
  return (
    <div
      className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-6"
      aria-busy="true"
      aria-label="Đang tải danh sách xe"
    >
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="bg-white rounded-3xl border-2 border-sky-200/80 shadow-sm overflow-hidden flex flex-col justify-between"
        >
          <div>
            <div className="aspect-4/3 skeleton-shimmer border-b border-sky-100" />
            <div className="p-5 space-y-3">
              <div className="h-5 w-3/4 rounded-lg skeleton-shimmer" />
              <div className="h-3.5 w-1/2 rounded-md skeleton-shimmer" />
              <div className="flex gap-2 pt-1">
                <div className="h-6 w-20 rounded-full skeleton-shimmer" />
                <div className="h-6 w-24 rounded-full skeleton-shimmer" />
              </div>
            </div>
          </div>
          <div className="p-5 pt-3 border-t border-sky-100/80 space-y-3">
            <div className="flex items-end justify-between">
              <div className="space-y-1.5">
                <div className="h-3 w-16 rounded skeleton-shimmer" />
                <div className="h-6 w-28 rounded-lg skeleton-shimmer" />
              </div>
              <div className="h-5 w-20 rounded-full skeleton-shimmer" />
            </div>
            <div className="h-10 w-full rounded-xl skeleton-shimmer" />
          </div>
        </div>
      ))}
    </div>
  );
};

/**
 * Khung xương ánh sáng chạy ngang khi đang tra cứu đơn đặt xe.
 */
export const BookingLookupSkeleton: React.FC = () => {
  return (
    <div
      className="bg-white rounded-3xl border-2 border-sky-200/80 shadow-sm overflow-hidden p-6 sm:p-8 space-y-6"
      aria-busy="true"
      aria-label="Đang tra cứu đơn đặt xe"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-100">
        <div className="space-y-2">
          <div className="h-4 w-36 rounded skeleton-shimmer" />
          <div className="h-7 w-56 rounded-lg skeleton-shimmer" />
        </div>
        <div className="h-9 w-36 rounded-full skeleton-shimmer" />
      </div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="h-28 rounded-2xl skeleton-shimmer" />
        <div className="h-28 rounded-2xl skeleton-shimmer" />
        <div className="h-28 rounded-2xl skeleton-shimmer" />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="h-20 rounded-2xl skeleton-shimmer" />
        <div className="h-20 rounded-2xl skeleton-shimmer" />
      </div>
    </div>
  );
};
