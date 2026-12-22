using DriveRent.Domain.Enums;
using DriveRent.Domain.Entities;

namespace DriveRent.Application.DTOs;

/// <summary>
/// Yêu cầu tạo mới một Hợp đồng cho thuê xe
/// </summary>
public class CreateContractRequest
{
    /// <summary>Mã phương tiện được chọn thuê</summary>
    public string VehicleId { get; set; } = string.Empty;

    /// <summary>Mã khách hàng đã có sẵn trong danh bạ</summary>
    public string? CustomerId { get; set; }

    /// <summary>Họ và tên khách hàng (nếu là khách mới)</summary>
    public string? CustomerName { get; set; }

    /// <summary>Số điện thoại liên hệ của khách hàng</summary>
    public string? CustomerPhone { get; set; }

    /// <summary>Số CCCD / Hộ chiếu</summary>
    public string? IdentityNumber { get; set; }

    /// <summary>Số Giấy phép lái xe (GPLX)</summary>
    public string? DriverLicense { get; set; }

    /// <summary>Địa chỉ thường trú / Khách sạn lưu trú</summary>
    public string? CustomerAddress { get; set; }

    /// <summary>Gói thuê mới theo ngày (Daily) hoặc theo tháng (Monthly).</summary>
    public PricingType PricingType { get; set; } = PricingType.Daily;

    /// <summary>Thời điểm bắt đầu thuê xe dự kiến</summary>
    public DateTime StartDate { get; set; }

    /// <summary>Thời điểm trả xe dự kiến</summary>
    public DateTime EndDate { get; set; }

    /// <summary>Tiền đặt cọc bảo đảm tài sản (VNĐ) - tách biệt với tiền thuê</summary>
    public decimal Deposit { get; set; }

    /// <summary>Số tiền giảm giá / khuyến mãi (VNĐ)</summary>
    public decimal Discount { get; set; }

    /// <summary>Số tiền khách hàng đã thanh toán trước (VNĐ)</summary>
    public decimal InitialAmountPaid { get; set; }

    /// <summary>Địa điểm nhận xe kèm địa chỉ cụ thể nếu giao tận nơi.</summary>
    public string? PickupLocation { get; set; }

    /// <summary>Địa điểm trả xe đã xác định khi lập hợp đồng.</summary>
    public string? ReturnLocation { get; set; }

    /// <summary>Phí giao nhận hai chiều tính một lần, đơn vị đồng.</summary>
    public decimal DeliveryFee { get; set; }

    /// <summary>Tổng các phụ phí khác, chưa bao gồm giao nhận.</summary>
    public decimal OtherSurcharges { get; set; }

    /// <summary>Ghi chú của hợp đồng</summary>
    public string? Note { get; set; }
}

/// <summary>
/// Yêu cầu lập biên bản Bàn giao xe cho khách hàng
/// </summary>
public class HandoverRequest
{
    /// <summary>Thời gian thực tế bàn giao xe</summary>
    public DateTime ActualTime { get; set; } = DateTime.UtcNow;

    /// <summary>Số km trên đồng hồ công-tơ-mét lúc giao xe</summary>
    public int Odometer { get; set; }

    /// <summary>Mức nhiên liệu trong bình lúc giao (0 - 8 vạch)</summary>
    public int FuelLevel { get; set; }

    /// <summary>Danh sách vật dụng/phụ kiện bàn giao kèm (Mũ bảo hiểm, giá đỡ điện thoại, giấy tờ xe...)</summary>
    public string Accessories { get; set; } = string.Empty;

    /// <summary>Ghi chú hiện trạng lúc bàn giao</summary>
    public string Notes { get; set; } = string.Empty;

    /// <summary>Đường dẫn hoặc mảng ảnh chụp hiện trạng xe lúc bàn giao</summary>
    public string Photos { get; set; } = string.Empty;

    /// <summary>Tên nhân viên phụ trách bàn giao xe</summary>
    public string PerformedBy { get; set; } = "Nhân viên";
}

/// <summary>
/// Yêu cầu lập biên bản Nhận trả xe và kiểm tra hiện trạng từ khách hàng
/// </summary>
public class ReturnRequest
{
    /// <summary>Thời gian thực tế nhận lại xe</summary>
    public DateTime ActualTime { get; set; } = DateTime.UtcNow;

    /// <summary>Số km trên đồng hồ công-tơ-mét lúc nhận xe</summary>
    public int Odometer { get; set; }

    /// <summary>Mức nhiên liệu còn lại trong bình lúc nhận (0 - 8 vạch)</summary>
    public int FuelLevel { get; set; }

    /// <summary>Bảng danh mục kiểm tra tình trạng xe (Checklist trầy xước, đèn, lốp, nội thất)</summary>
    public ReturnInspectionChecklist Checklist { get; set; } = new();

    /// <summary>Mô tả chi tiết hư hại hoặc trầy xước phát sinh (nếu có)</summary>
    public string DamageNotes { get; set; } = string.Empty;

    /// <summary>Chi phí đền bù hư hỏng hoặc hao hụt nhiên liệu (VNĐ)</summary>
    public decimal DamageFee { get; set; }

    /// <summary>Ảnh chụp hiện trạng xe lúc nhận lại</summary>
    public string Photos { get; set; } = string.Empty;

    /// <summary>Trạng thái phân bổ xe sau khi nhận lại (Available để đón khách mới hoặc Maintenance nếu cần sửa chữa)</summary>
    public VehicleStatus PostStatus { get; set; } = VehicleStatus.Available;

    /// <summary>Tên nhân viên phụ trách nhận xe</summary>
    public string PerformedBy { get; set; } = "Nhân viên";
}

/// <summary>
/// Yêu cầu Quyết toán và Thanh lý hợp đồng thuê xe
/// </summary>
public class SettlementRequest
{
    /// <summary>Có khấu trừ trực tiếp tiền dịch vụ/phụ phí vào tiền cọc đang giữ hay không</summary>
    public bool DeductFromDeposit { get; set; } = true;

    /// <summary>Phương thức thanh toán / hoàn tiền (Tiền mặt, Chuyển khoản ngân hàng)</summary>
    public string PaymentMethod { get; set; } = "Tiền mặt";

    /// <summary>Tên nhân viên / kế toán thực hiện quyết toán</summary>
    public string SettledBy { get; set; } = "Nhân viên";
}

/// <summary>
/// Yêu cầu Gia hạn thời gian thuê của một Hợp đồng đang hiệu lực (POST /api/contracts/{id}/extend)
/// </summary>
public class ExtendContractRequest
{
    /// <summary>Thời điểm trả xe mới (bắt buộc muộn hơn thời điểm EndDate hiện tại của hợp đồng)</summary>
    public DateTime NewEndDate { get; set; }

    /// <summary>Số tiền giảm giá bổ sung cho đợt gia hạn (VNĐ, tùy chọn)</summary>
    public decimal AdditionalDiscount { get; set; }

    /// <summary>Số tiền khách hàng thanh toán thêm ngay khi gia hạn (VNĐ, tùy chọn)</summary>
    public decimal AdditionalPayment { get; set; }

    /// <summary>Lý do hoặc ghi chú gia hạn</summary>
    public string? Reason { get; set; }
}

/// <summary>
/// Yêu cầu Hủy bỏ một Hợp đồng thuê xe chưa bàn giao (POST /api/contracts/{id}/cancel)
/// </summary>
public class CancelContractRequest
{
    /// <summary>Lý do hủy hợp đồng</summary>
    public string? Reason { get; set; }
}
