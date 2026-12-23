using DriveRent.Domain.Enums;

namespace DriveRent.Application.DTOs;

/// <summary>
/// Yêu cầu tạo mới phiếu bảo trì, bảo dưỡng xe
/// </summary>
public class CreateMaintenanceRequest
{
    /// <summary>Mã phương tiện cần bảo dưỡng</summary>
    public string VehicleId { get; set; } = string.Empty;

    /// <summary>Tiêu đề công việc (ví dụ: Thay dầu động cơ, Thay bố thắng, Đăng kiểm định kỳ)</summary>
    public string Title { get; set; } = string.Empty;

    /// <summary>Phân loại bảo dưỡng (Bảo dưỡng định kỳ, Sửa chữa đột xuất, Đăng kiểm)</summary>
    public string Type { get; set; } = "Bảo dưỡng định kỳ";

    /// <summary>Hạn chót ngày thực hiện</summary>
    public DateTime DueDate { get; set; }

    /// <summary>Số km đến hạn cần làm</summary>
    public int DueKm { get; set; }

    /// <summary>Chi phí dự kiến (VNĐ)</summary>
    public decimal EstimatedCost { get; set; }

    /// <summary>Kỹ thuật viên hoặc gara chịu trách nhiệm</summary>
    public string AssignedTo { get; set; } = string.Empty;

    /// <summary>Ghi chú chi tiết yêu cầu kỹ thuật</summary>
    public string Notes { get; set; } = string.Empty;
}

/// <summary>
/// Yêu cầu hoàn thành công việc bảo dưỡng xe
/// </summary>
public class CompleteMaintenanceRequest
{
    /// <summary>Kết quả thực hiện và ghi chú kỹ thuật sau nghiệm thu</summary>
    public string ResultNotes { get; set; } = string.Empty;

    /// <summary>Chi phí thực tế phát sinh (VNĐ)</summary>
    public decimal ActualCost { get; set; }

    /// <summary>Mốc số km cho lần bảo dưỡng tiếp theo</summary>
    public int NextTargetKm { get; set; }

    /// <summary>Ngày hẹn cho lần bảo dưỡng tiếp theo</summary>
    public DateTime NextTargetDate { get; set; }
}

/// <summary>
/// Yêu cầu đặt thuê xe trực tuyến từ khách hàng trên Website
/// </summary>
public class CreateBookingRequest
{
    /// <summary>Phiên bản chính sách được khách đồng ý khi đặt xe.</summary>
    public int PolicyVersion { get; set; }
    public bool PolicyAccepted { get; set; }

    /// <summary>Mã phương tiện khách hàng muốn đặt</summary>
    public string VehicleId { get; set; } = string.Empty;

    /// <summary>Họ tên khách hàng</summary>
    public string CustomerName { get; set; } = string.Empty;

    /// <summary>Số điện thoại liên lạc</summary>
    public string CustomerPhone { get; set; } = string.Empty;

    /// <summary>Email nhận thông tin đặt xe</summary>
    public string? CustomerEmail { get; set; }

    /// <summary>Địa điểm giao nhận xe (Văn phòng hoặc giao tận nơi)</summary>
    public string PickupLocation { get; set; } = string.Empty;

    /// <summary>Thời điểm nhận xe mong muốn</summary>
    public DateTime StartDate { get; set; }

    /// <summary>Thời điểm trả xe dự kiến</summary>
    public DateTime EndDate { get; set; }

    /// <summary>Gói thuê mới theo ngày (Daily) hoặc theo tháng (Monthly).</summary>
    public PricingType PricingType { get; set; } = PricingType.Daily;

    /// <summary>Phí giao nhận xe tận nơi (nếu có)</summary>
    public decimal DeliveryFee { get; set; }

    /// <summary>Ghi chú yêu cầu đặc biệt của khách hàng</summary>
    public string? Notes { get; set; }
}

/// <summary>
/// Yêu cầu Hủy đơn đặt xe trực tuyến (PUT /api/bookings/{id}/cancel)
/// </summary>
public class CancelBookingRequest
{
    /// <summary>Lý do hủy đơn đặt xe</summary>
    public string? Reason { get; set; }
}

/// <summary>
/// Yêu cầu chuyển đổi đơn đặt xe trực tuyến thành Hợp đồng thuê xe chính thức (POST /api/bookings/{id}/convert-to-contract).
/// Mọi trường đều tùy chọn để nhân viên có thể chuyển đổi nhanh chỉ với 1 lần bấm.
/// </summary>
public class ConvertBookingToContractRequest
{
    /// <summary>Số CCCD / Hộ chiếu bổ sung cho hồ sơ khách hàng (tùy chọn)</summary>
    public string? IdentityNumber { get; set; }

    /// <summary>Số Giấy phép lái xe bổ sung cho hồ sơ khách hàng (tùy chọn)</summary>
    public string? DriverLicense { get; set; }

    /// <summary>Địa chỉ lưu trú / thường trú của khách (tùy chọn)</summary>
    public string? CustomerAddress { get; set; }

    /// <summary>Tiền cọc tài sản khi nhận xe (nếu để trống sẽ tự lấy theo SecurityDepositOnPickup của đơn)</summary>
    public decimal? Deposit { get; set; }

    /// <summary>Số tiền giảm giá áp dụng thêm khi lập hợp đồng (VNĐ)</summary>
    public decimal Discount { get; set; }

    /// <summary>Số tiền khách thanh toán thêm tại quầy (ngoài tiền cọc online đã đóng)</summary>
    public decimal AdditionalAmountPaid { get; set; }

    /// <summary>Ghi chú bổ sung cho hợp đồng chính thức</summary>
    public string? Note { get; set; }
}

/// <summary>
/// Kết quả chuyển đổi đơn đặt xe trực tuyến sang Hợp đồng thuê xe chính thức
/// </summary>
public class ConvertBookingResult
{
    /// <summary>Thông tin đơn đặt xe sau khi đã gắn mã hợp đồng liên kết</summary>
    public Domain.Entities.OnlineBooking Booking { get; set; } = null!;

    /// <summary>Hợp đồng thuê xe chính thức vừa được khởi tạo</summary>
    public Domain.Entities.RentalContract Contract { get; set; } = null!;
}

/// <summary>
/// Gói dữ liệu thống kê tổng quan (Dashboard Summary KPI) cho trang chủ Quản trị viên
/// </summary>
public class DashboardSummaryDto
{
    /// <summary>Tổng số lượng xe trong hệ thống</summary>
    public int TotalVehicles { get; set; }

    /// <summary>Số lượng xe đang sẵn sàng cho thuê</summary>
    public int AvailableVehicles { get; set; }

    /// <summary>Số lượng xe đang có khách thuê</summary>
    public int RentedVehicles { get; set; }

    /// <summary>Số lượng xe đang nằm trong xưởng bảo dưỡng</summary>
    public int MaintenanceVehicles { get; set; }

    /// <summary>Tổng doanh thu dịch vụ cho thuê xe</summary>
    public decimal TotalRevenue { get; set; }

    /// <summary>Tổng tiền đặt cọc tài sản đang giữ an toàn</summary>
    public decimal DepositsHeld { get; set; }

    /// <summary>Số lượng nhiệm vụ bảo dưỡng khẩn cấp (quá hạn hoặc đang làm)</summary>
    public int UrgentMaintenanceCount { get; set; }

    /// <summary>Số lượt giao xe cho khách trong ngày hôm nay</summary>
    public int TodayPickupsCount { get; set; }

    /// <summary>Số lượt nhận xe trả về trong ngày hôm nay</summary>
    public int TodayReturnsCount { get; set; }
}
