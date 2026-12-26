using DriveRent.Domain.Enums;

namespace DriveRent.Domain.Entities;

/// <summary>
/// Thực thể Hợp đồng cho thuê xe (Rental Contract) trong cơ sở dữ liệu
/// </summary>
public class RentalContract
{
    /// <summary>Gia hạn chờ nhận xe không làm thay đổi thời gian tính tiền thuê.</summary>
    public int ExtensionMinutes { get; set; }

    /// <summary>Mốc cảnh báo và quá hạn chỉ phục vụ hiển thị, không thay đổi trạng thái bàn giao.</summary>
    [System.ComponentModel.DataAnnotations.Schema.NotMapped]
    public DateTime? WarningAt { get; private set; }
    [System.ComponentModel.DataAnnotations.Schema.NotMapped]
    public DateTime? NoShowAt { get; private set; }

    /// <summary>Tính lại mốc chờ theo chính sách áp dụng cho lượt thuê này.</summary>
    public void SetPickupDeadlines(PickupPolicy policy)
    {
        (WarningAt, NoShowAt) = policy.Deadlines(StartDate, ExtensionMinutes);
    }

    /// <summary>Để trống khi hợp đồng cũ không có thời điểm hủy xác thực.</summary>
    public DateTime? CancelledAt { get; set; }
    public bool NoShow { get; set; }

    /// <summary>Mã số hợp đồng (ví dụ: HD-2026-001)</summary>
    public string Id { get; set; } = string.Empty;

    /// <summary>Mã phương tiện được thuê</summary>
    public string VehicleId { get; set; } = string.Empty;

    /// <summary>Mã khách hàng thuê xe</summary>
    public string CustomerId { get; set; } = string.Empty;

    /// <summary>Gói thuê ngày hoặc tháng, giữ giá trị giờ cho hợp đồng cũ.</summary>
    public PricingType PricingType { get; set; } = PricingType.Daily;

    /// <summary>Trạng thái vòng đời hợp đồng (Confirmed, Rented, PendingSettlement, Completed, Cancelled)</summary>
    public ContractStatus Status { get; set; } = ContractStatus.Confirmed;

    /// <summary>Thời điểm bắt đầu thuê xe theo kế hoạch</summary>
    public DateTime StartDate { get; set; }

    /// <summary>Thời điểm kết thúc thuê xe theo kế hoạch</summary>
    public DateTime EndDate { get; set; }

    /// <summary>Đơn giá áp dụng cho một kỳ thuê (VNĐ).</summary>
    public decimal Rate { get; set; }

    /// <summary>Số kỳ thuê tính phí.</summary>
    public decimal Units { get; set; }

    /// <summary>Cước thuê cơ bản = Số đơn vị x Đơn giá</summary>
    public decimal BaseRentalFee { get; set; }

    /// <summary>Tiền đặt cọc tài sản (VNĐ) - Được cách ly và quản lý độc lập với tiền dịch vụ</summary>
    public decimal Deposit { get; set; }

    /// <summary>Số tiền chiết khấu / giảm giá (VNĐ)</summary>
    public decimal Discount { get; set; }

    /// <summary>Địa điểm nhận xe kèm địa chỉ cụ thể nếu giao tận nơi.</summary>
    public string? PickupLocation { get; set; }

    /// <summary>Địa điểm trả xe đã xác định khi lập hợp đồng.</summary>
    public string? ReturnLocation { get; set; }

    /// <summary>Phí giao nhận hai chiều tính một lần, đơn vị đồng.</summary>
    public decimal DeliveryFee { get; set; }

    /// <summary>Phụ phí ngoài giao nhận, suy ra từ tổng để tránh cộng trùng.</summary>
    public decimal OtherSurcharges => SurchargesTotal - DeliveryFee;

    /// <summary>Tổng các khoản phụ phí phát sinh (Giao xe tận nơi, phụ trội giờ, xăng...)</summary>
    public decimal SurchargesTotal { get; set; }

    /// <summary>Tổng cước phí dịch vụ phải thanh toán = Cước cơ bản + Phụ phí - Giảm giá</summary>
    public decimal TotalServiceFee { get; set; }

    /// <summary>Số tiền khách hàng đã thanh toán trước (VNĐ)</summary>
    public decimal AmountPaid { get; set; }

    /// <summary>Ghi chú của hợp đồng</summary>
    public string? Note { get; set; }

    /// <summary>Biên bản giao xe thực tế cho khách (Handover Record)</summary>
    public HandoverRecord? HandoverRecord { get; set; }

    /// <summary>Biên bản nhận trả xe và kiểm tra hư hại (Return Record)</summary>
    public ReturnRecord? ReturnRecord { get; set; }

    /// <summary>Bảng thanh lý và quyết toán tài chính cuối cùng (Final Settlement)</summary>
    public FinalSettlement? FinalSettlement { get; set; }

    /// <summary>Thời điểm tạo hợp đồng</summary>
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    /// <summary>Người tạo hợp đồng (Tên nhân viên hoặc "Hệ thống")</summary>
    public string CreatedBy { get; set; } = "Hệ thống";

    // Thuộc tính liên kết điều hướng trong Entity Framework Core
    /// <summary>Thực thể xe liên kết</summary>
    public Vehicle? Vehicle { get; set; }

    /// <summary>Thực thể khách hàng liên kết</summary>
    public Customer? Customer { get; set; }
}
