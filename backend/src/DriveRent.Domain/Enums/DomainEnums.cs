namespace DriveRent.Domain.Enums;

/// <summary>
/// Phân loại phương tiện giao thông
/// </summary>
public enum VehicleType
{
    /// <summary>Xe máy, xe tay ga</summary>
    Motorbike = 1,

    /// <summary>Xe ô tô con, MPV, SUV, Sedan</summary>
    Car = 2
}

/// <summary>
/// Trạng thái hoạt động vận hành của phương tiện
/// </summary>
public enum VehicleStatus
{
    /// <summary>Xe sẵn sàng cho khách thuê</summary>
    Available = 1,

    /// <summary>Xe đang trong hợp đồng thuê (khách đang giữ xe)</summary>
    Rented = 2,

    /// <summary>Xe đang trong xưởng bảo dưỡng, sửa chữa hoặc đăng kiểm</summary>
    Maintenance = 3
}

/// <summary>
/// Các trạng thái trong vòng đời của Hợp đồng thuê xe
/// </summary>
public enum ContractStatus
{
    /// <summary>Hợp đồng nháp (chờ hoàn tất thông tin)</summary>
    Draft = 1,

    /// <summary>Đã xác nhận đặt xe và đặt cọc thành công</summary>
    Confirmed = 2,

    /// <summary>Đã bàn giao xe cho khách, xe đang lăn bánh</summary>
    Rented = 3,

    /// <summary>Khách đã trả xe, đang chờ nghiệm thu hư tổn và quyết toán tiền</summary>
    PendingSettlement = 4,

    /// <summary>Đã quyết toán thanh lý, hoàn tất hợp đồng</summary>
    Completed = 5,

    /// <summary>Hợp đồng đã bị hủy bỏ</summary>
    Cancelled = 6
}

/// <summary>
/// Cơ chế áp dụng biểu phí tính tiền thuê
/// </summary>
public enum PricingType
{
    /// <summary>Chỉ dùng cho dữ liệu thuê theo giờ đã có trước đây.</summary>
    Hourly = 1,

    /// <summary>Tính giá theo ngày (24 giờ / block)</summary>
    Daily = 2,

    /// <summary>Tính giá theo tháng, mỗi kỳ gồm 30 ngày.</summary>
    Monthly = 3
}

/// <summary>
/// Trạng thái nhiệm vụ bảo trì, bảo dưỡng xe
/// </summary>
public enum MaintenanceStatus
{
    /// <summary>Sắp đến hạn bảo dưỡng</summary>
    Upcoming = 1,

    /// <summary>Đã quá hạn bảo dưỡng theo số ngày hoặc số km</summary>
    Overdue = 2,

    /// <summary>Đang trong quá trình bảo dưỡng tại xưởng</summary>
    InProgress = 3,

    /// <summary>Đã hoàn thành và nghiệm thu</summary>
    Completed = 4
}

/// <summary>
/// Trạng thái của Đơn đặt xe trực tuyến từ Website
/// </summary>
public enum BookingStatus
{
    /// <summary>Đang chờ khách thanh toán tiền cọc giữ chỗ (QR Code)</summary>
    PendingPayment = 1,

    /// <summary>Đang đối soát giao dịch ngân hàng</summary>
    VerifyingPayment = 2,

    /// <summary>Đã thanh toán cọc thành công, giữ xe cho khách</summary>
    Confirmed = 3,

    /// <summary>Đơn hết hạn sau 10 phút không thanh toán</summary>
    Expired = 4,

    /// <summary>Đơn bị hủy</summary>
    Cancelled = 5,

    /// <summary>Đang chờ hoàn tiền đặt chỗ cho khách</summary>
    RefundPending = 6,

    /// <summary>Đã hoàn tiền thành công</summary>
    Refunded = 7
}

/// <summary>
/// Vai trò và phân quyền tài khoản người dùng nội bộ
/// </summary>
public enum UserRole
{
    /// <summary>Quản trị viên / Chủ cửa hàng: Toàn quyền quản lý, xem doanh thu, xem CCCD</summary>
    Admin = 1,

    /// <summary>Nhân viên cho thuê xe: Tạo hợp đồng, giao nhận xe, quyết toán, xem CCCD</summary>
    Staff = 2,

    /// <summary>Kỹ thuật viên bảo trì: Quản lý bảo dưỡng, cập nhật số km và hiện trạng xe</summary>
    Technician = 3,

    /// <summary>Khách hàng thành viên: Đăng ký tài khoản trên website, đặt xe và theo dõi đơn thuê</summary>
    Customer = 4
}
