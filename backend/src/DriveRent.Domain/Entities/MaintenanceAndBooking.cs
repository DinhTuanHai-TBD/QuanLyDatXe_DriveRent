using DriveRent.Domain.Enums;

namespace DriveRent.Domain.Entities;

/// <summary>
/// Thực thể Nhiệm vụ bảo trì, bảo dưỡng xe (Maintenance Task) trong cơ sở dữ liệu
/// </summary>
public class MaintenanceTask
{
    /// <summary>Mã phiếu bảo dưỡng (ví dụ: MT-0001)</summary>
    public string Id { get; set; } = string.Empty;

    /// <summary>Mã phương tiện cần bảo dưỡng</summary>
    public string VehicleId { get; set; } = string.Empty;

    /// <summary>Tiêu đề công việc bảo dưỡng (ví dụ: Thay dầu động cơ, Bảo dưỡng định kỳ 30.000km)</summary>
    public string Title { get; set; } = string.Empty;

    /// <summary>Phân loại nhiệm vụ (Bảo dưỡng định kỳ, Sửa chữa đột xuất, Đăng kiểm)</summary>
    public string Type { get; set; } = "Bảo dưỡng định kỳ";

    /// <summary>Trạng thái công việc (Upcoming, InProgress, Completed, Overdue)</summary>
    public MaintenanceStatus Status { get; set; } = MaintenanceStatus.Upcoming;

    /// <summary>Hạn chót ngày thực hiện</summary>
    public DateTime DueDate { get; set; }

    /// <summary>Số km đến hạn cần làm bảo dưỡng</summary>
    public int DueKm { get; set; }

    /// <summary>Chi phí bảo dưỡng (Dự kiến hoặc thực tế khi hoàn thành - VNĐ)</summary>
    public decimal Cost { get; set; }

    /// <summary>Kỹ thuật viên hoặc gara chịu trách nhiệm thực hiện</summary>
    public string AssignedTo { get; set; } = string.Empty;

    /// <summary>Ghi chú kỹ thuật ban đầu</summary>
    public string Notes { get; set; } = string.Empty;

    /// <summary>Kết quả thực hiện và đánh giá kỹ thuật sau nghiệm thu</summary>
    public string? Result { get; set; }

    /// <summary>Thời điểm hoàn thành công việc</summary>
    public DateTime? CompletedAt { get; set; }

    /// <summary>Ngưỡng km cho lần bảo dưỡng tiếp theo</summary>
    public int? NextTargetKm { get; set; }

    /// <summary>Ngày dự kiến cho lần bảo dưỡng tiếp theo</summary>
    public DateTime? NextTargetDate { get; set; }

    /// <summary>Thực thể xe liên kết trong EF Core</summary>
    public Vehicle? Vehicle { get; set; }
}

/// <summary>
/// Thực thể Đơn đặt xe trực tuyến từ Website (Online Booking) trong cơ sở dữ liệu
/// </summary>
public class OnlineBooking
{
    /// <summary>Lưu nguyên điều kiện đã đồng ý, không áp hồi tố lên đơn cũ.</summary>
    [System.Text.Json.Serialization.JsonIgnore]
    public string? PolicySnapshot { get; set; }
    [System.ComponentModel.DataAnnotations.Schema.NotMapped]
    public PickupPolicy? PickupPolicy => PolicySnapshot == null ? null :
        System.Text.Json.JsonSerializer.Deserialize<PickupPolicy>(PolicySnapshot);
    /// <summary>Thời điểm thực tế ghi nhận thông báo chuyển khoản và hủy đơn.</summary>
    public DateTime? PaymentNotifiedAt { get; set; }
    public DateTime? CancelledAt { get; set; }

    // Mốc chờ tính tại thời điểm đọc để phản ánh gia hạn, không lưu trạng thái giả.
    [System.ComponentModel.DataAnnotations.Schema.NotMapped]
    public DateTime? WarningAt { get; set; }
    [System.ComponentModel.DataAnnotations.Schema.NotMapped]
    public DateTime? NoShowAt { get; set; }

    public DateTime? PolicyAcceptedAt { get; set; }
    public int ExtensionMinutes { get; set; }
    public bool NoShow { get; set; }
    public decimal? RefundAmount { get; set; }

    /// <summary>Chỉ ghi nhận số tiền chờ hoàn, không tự thực hiện chuyển khoản.</summary>
    public void ApplyCancellation(DateTime now)
    {
        CancelledAt = now;
        RefundAmount = PickupPolicy?.Refund(BookingDepositPaid, StartDate - now) ?? BookingDepositPaid;
        Status = RefundAmount > 0 ? BookingStatus.RefundPending : BookingStatus.Cancelled;
    }

    /// <summary>Mã đơn đặt xe trực tuyến (ví dụ: BK-2026-8812)</summary>
    public string Id { get; set; } = string.Empty;

    /// <summary>Mã phương tiện khách hàng đã chọn</summary>
    public string VehicleId { get; set; } = string.Empty;

    /// <summary>Họ tên khách hàng</summary>
    public string CustomerName { get; set; } = string.Empty;

    /// <summary>Số điện thoại liên hệ</summary>
    public string CustomerPhone { get; set; } = string.Empty;

    /// <summary>Email liên hệ</summary>
    public string? CustomerEmail { get; set; }

    /// <summary>Địa điểm nhận xe (Tại văn phòng hoặc địa chỉ giao tận nơi)</summary>
    public string PickupLocation { get; set; } = string.Empty;

    /// <summary>Thời điểm nhận xe mong muốn</summary>
    public DateTime StartDate { get; set; }

    /// <summary>Thời điểm trả xe dự kiến</summary>
    public DateTime EndDate { get; set; }

    /// <summary>Gói thuê ngày hoặc tháng, giữ giá trị giờ cho đơn cũ.</summary>
    public PricingType PricingType { get; set; } = PricingType.Daily;

    /// <summary>Số kỳ thuê tính phí.</summary>
    public decimal Units { get; set; }

    /// <summary>Đơn giá thuê</summary>
    public decimal Rate { get; set; }

    /// <summary>Tiền thuê xe dự kiến</summary>
    public decimal RentalFee { get; set; }

    /// <summary>Phí giao nhận xe tận nơi</summary>
    public decimal DeliveryFee { get; set; }

    /// <summary>Tổng chi phí dự kiến = Tiền thuê + Phí giao xe</summary>
    public decimal TotalEstimatedAmount { get; set; }

    /// <summary>Tiền cọc giữ chỗ trực tuyến yêu cầu (20% tổng chi phí)</summary>
    public decimal BookingDepositRequired { get; set; }

    /// <summary>Tiền cọc giữ chỗ khách đã thực tế thanh toán (VNĐ)</summary>
    public decimal BookingDepositPaid { get; set; }

    /// <summary>Số tiền còn lại cần thanh toán khi nhận xe</summary>
    public decimal RemainingAmountDue { get; set; }

    /// <summary>Tiền đặt cọc bảo đảm tài sản cần chuẩn bị khi nhận xe (5tr ô tô, 1tr xe máy)</summary>
    public decimal SecurityDepositOnPickup { get; set; }

    /// <summary>Trạng thái đơn đặt xe (PendingPayment, Confirmed, Expired, Cancelled...)</summary>
    public BookingStatus Status { get; set; } = BookingStatus.PendingPayment;

    /// <summary>Phương thức thanh toán cọc (Chuyển khoản QR, Thẻ ngân hàng...)</summary>
    public string? PaymentMethod { get; set; }

    /// <summary>Ghi chú yêu cầu của khách hàng</summary>
    public string? Notes { get; set; }

    /// <summary>Thời điểm tạo đơn</summary>
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    /// <summary>Thời điểm hết hạn giữ xe (mặc định sau 10 phút nếu chưa thanh toán cọc)</summary>
    public DateTime ExpiresAt { get; set; }

    /// <summary>Thời điểm xác nhận thanh toán cọc thành công</summary>
    public DateTime? VerifiedAt { get; set; }

    /// <summary>Mã hợp đồng liên kết (nếu đơn đã chuyển đổi sang hợp đồng thuê chính thức)</summary>
    public string? ContractId { get; set; }
}

/// <summary>
/// Thực thể Tài khoản người dùng nội bộ (Nhân viên, Kỹ thuật viên, Quản trị viên)
/// </summary>
public class User
{
    /// <summary>Mã định danh người dùng (ví dụ: user-1, user-2)</summary>
    public string Id { get; set; } = string.Empty;

    /// <summary>Tên tài khoản đăng nhập</summary>
    public string Username { get; set; } = string.Empty;

    /// <summary>Chuỗi băm mật khẩu bảo mật (Nullable để tương thích với Supabase Database)</summary>
    public string? PasswordHash { get; set; }

    /// <summary>Họ và tên người dùng</summary>
    public string Name { get; set; } = string.Empty;

    /// <summary>Vai trò phân quyền trong hệ thống (Admin, Staff, Technician)</summary>
    public UserRole Role { get; set; } = UserRole.Staff;

    /// <summary>Chức danh hiển thị trên giao diện</summary>
    public string RoleTitle { get; set; } = "Nhân viên";

    /// <summary>Số điện thoại liên lạc</summary>
    public string Phone { get; set; } = string.Empty;
}

/// <summary>
/// Thực thể Cấu hình cửa hàng và các chính sách vận hành (Store Settings)
/// </summary>
public class StoreSettings
{
    /// <summary>Tên cửa hàng / Doanh nghiệp</summary>
    public string StoreName { get; set; } = "DriveRent Nha Trang - Cho thuê Xe Tự Lái";

    /// <summary>Tên thương hiệu ngắn gọn</summary>
    public string BrandTitle { get; set; } = "DriveRent";

    /// <summary>Địa chỉ trụ sở văn phòng giao nhận xe</summary>
    public string Address { get; set; } = "Số 25 Đường Lê Lợi, Phường Xương Huân, TP. Nha Trang, Tỉnh Khánh Hòa";

    /// <summary>Số điện thoại Hotline hỗ trợ 24/7</summary>
    public string Hotline { get; set; } = "0905 888 999";

    /// <summary>Email liên hệ tiếp nhận yêu cầu</summary>
    public string Email { get; set; } = "hotro@driverent.vn";

    /// <summary>Tỉnh / Thành phố hoạt động chính</summary>
    public string City { get; set; } = "Nha Trang";

    /// <summary>Tên ngân hàng nhận thanh toán</summary>
    public string BankName { get; set; } = "Ngân hàng TMCP Quân Đội (MB Bank)";

    /// <summary>Số tài khoản ngân hàng</summary>
    public string BankAccount { get; set; } = "0905888999888";

    /// <summary>Tên chủ tài khoản thụ hưởng</summary>
    public string BankAccountName { get; set; } = "NGUYEN VAN MINH - DRIVERENT";

    /// <summary>Số giờ đệm an toàn giữa hai lượt thuê liên tiếp của cùng 1 xe (mặc định 2 tiếng)</summary>
    public int BufferHours { get; set; } = 2;

    /// <summary>Phí phụ trội quá giờ đối với ô tô (VNĐ/giờ)</summary>
    public decimal HourlyOverdueRateCar { get; set; } = 100000;

    /// <summary>Phí phụ trội quá giờ đối với xe máy (VNĐ/giờ)</summary>
    public decimal HourlyOverdueRateBike { get; set; } = 30000;

    /// <summary>Ngưỡng số km nhắc bảo dưỡng định kỳ</summary>
    public int MaintenanceKmThreshold { get; set; } = 3000;

    /// <summary>Ngưỡng số ngày nhắc bảo dưỡng định kỳ</summary>
    public int MaintenanceDaysThreshold { get; set; } = 90;
}
