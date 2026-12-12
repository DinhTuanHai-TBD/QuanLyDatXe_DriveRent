using DriveRent.Domain.Enums;

namespace DriveRent.Domain.Entities;

/// <summary>
/// Khoản mục phụ phí phát sinh trong hợp đồng (Giao nhận xe tận nơi, rửa xe, đi quá giờ...)
/// </summary>
public class SurchargeItem
{
    /// <summary>Mã định danh phụ phí</summary>
    public string Id { get; set; } = Guid.NewGuid().ToString();

    /// <summary>Lý do / Nội dung phụ phí</summary>
    public string Reason { get; set; } = string.Empty;

    /// <summary>Số tiền phụ phí (VNĐ)</summary>
    public decimal Amount { get; set; }
}

/// <summary>
/// Biên bản Bàn giao xe cho khách hàng (Lưu dạng JSON hoặc bảng riêng trong DB)
/// </summary>
public class HandoverRecord
{
    /// <summary>Thời điểm thực tế bàn giao xe cho khách</summary>
    public DateTime ActualTime { get; set; }

    /// <summary>Số km trên đồng hồ công-tơ-mét lúc giao</summary>
    public int Odometer { get; set; }

    /// <summary>Mức nhiên liệu lúc giao (thang 8 vạch)</summary>
    public int FuelLevel { get; set; }

    /// <summary>Danh sách vật dụng/phụ kiện bàn giao kèm (mũ bảo hiểm, cavet xe, bảo hiểm...)</summary>
    public string Accessories { get; set; } = string.Empty;

    /// <summary>Ghi chú hiện trạng lúc bàn giao</summary>
    public string Notes { get; set; } = string.Empty;

    /// <summary>Hình ảnh chụp hiện trạng xe lúc bàn giao</summary>
    public string Photos { get; set; } = string.Empty;

    /// <summary>Tên nhân viên phụ trách bàn giao xe</summary>
    public string PerformedBy { get; set; } = string.Empty;
}

/// <summary>
/// Danh mục kiểm tra tình trạng thân vỏ và kỹ thuật khi nhận lại xe
/// true = Bình thường / Đạt chuẩn; false = Có trầy xước / Hư hỏng
/// </summary>
public class ReturnInspectionChecklist
{
    /// <summary>Thân vỏ, sơn, cản trước sau</summary>
    public bool Body { get; set; } = true;

    /// <summary>Lốp xe, vành xe, áp suất lốp</summary>
    public bool Tires { get; set; } = true;

    /// <summary>Hệ thống đèn chiếu sáng, xi nhan</summary>
    public bool Lights { get; set; } = true;

    /// <summary>Gương chiếu hậu</summary>
    public bool Mirrors { get; set; } = true;

    /// <summary>Mức nhiên liệu so với lúc giao</summary>
    public bool Fuel { get; set; } = true;

    /// <summary>Vật dụng và phụ kiện đi kèm đầy đủ</summary>
    public bool Accessories { get; set; } = true;
}

/// <summary>
/// Biên bản Nhận lại xe từ khách hàng khi kết thúc hành trình
/// </summary>
public class ReturnRecord
{
    /// <summary>Thời điểm thực tế nhận lại xe</summary>
    public DateTime ActualTime { get; set; }

    /// <summary>Số km trên đồng hồ công-tơ-mét lúc nhận lại xe</summary>
    public int Odometer { get; set; }

    /// <summary>Mức nhiên liệu còn lại trong bình (thang 8 vạch)</summary>
    public int FuelLevel { get; set; }

    /// <summary>Danh mục kiểm tra hiện trạng xe</summary>
    public ReturnInspectionChecklist Checklist { get; set; } = new();

    /// <summary>Mô tả chi tiết các vết xước hoặc hư hại phát sinh</summary>
    public string DamageNotes { get; set; } = string.Empty;

    /// <summary>Chi phí đền bù hư hỏng hoặc phụ phí hụt xăng (VNĐ)</summary>
    public decimal DamageFee { get; set; }

    /// <summary>Ảnh chụp đối chiếu hiện trạng xe lúc nhận lại</summary>
    public string Photos { get; set; } = string.Empty;

    /// <summary>Trạng thái xe sau khi nhận lại (Available hoặc cần đưa đi Maintenance)</summary>
    public VehicleStatus PostStatus { get; set; } = VehicleStatus.Available;

    /// <summary>Tên nhân viên phụ trách nhận lại xe</summary>
    public string PerformedBy { get; set; } = string.Empty;
}

/// <summary>
/// Bảng quyết toán tài chính cuối cùng và thanh lý hợp đồng thuê xe
/// </summary>
public class FinalSettlement
{
    /// <summary>Số đơn vị thời gian thực tế tính cước (số ngày hoặc số giờ)</summary>
    public decimal ActualUnitsBilled { get; set; }

    /// <summary>Cơ chế tính giá áp dụng (Theo ngày / Theo giờ)</summary>
    public PricingType PricingType { get; set; }

    /// <summary>Đơn giá áp dụng</summary>
    public decimal UnitRate { get; set; }

    /// <summary>Tiền thuê thực tế = Số đơn vị thực tế x Đơn giá</summary>
    public decimal ActualRentalFee { get; set; }

    /// <summary>Tổng các khoản phụ phí phát sinh</summary>
    public decimal SurchargesTotal { get; set; }

    /// <summary>Chi phí đền bù hư hại hoặc hao hụt nhiên liệu</summary>
    public decimal DamageFee { get; set; }

    /// <summary>Số tiền giảm giá / khuyến mãi</summary>
    public decimal Discount { get; set; }

    /// <summary>Tổng cước phí dịch vụ thực tế phải trả</summary>
    public decimal TotalServiceFee { get; set; }

    /// <summary>Số tiền khách hàng đã thanh toán trước đó</summary>
    public decimal AmountPaid { get; set; }

    /// <summary>Số tiền đặt cọc tài sản đang được giữ</summary>
    public decimal DepositHeld { get; set; }

    /// <summary>Số tiền cọc bị khấu trừ để bù vào cước dịch vụ còn thiếu</summary>
    public decimal DepositDeducted { get; set; }

    /// <summary>Số tiền khách hàng cần đóng thêm (nếu cước vượt quá tiền cọc)</summary>
    public decimal AdditionalDue { get; set; }

    /// <summary>Số tiền cọc hoàn trả lại cho khách hàng</summary>
    public decimal RefundAmount { get; set; }

    /// <summary>Thời điểm thực hiện quyết toán</summary>
    public DateTime SettledAt { get; set; }

    /// <summary>Tên nhân viên phụ trách quyết toán</summary>
    public string SettledBy { get; set; } = string.Empty;

    /// <summary>Hình thức thanh toán / hoàn tiền (Tiền mặt, Chuyển khoản)</summary>
    public string PaymentMethod { get; set; } = "Tiền mặt";
}
