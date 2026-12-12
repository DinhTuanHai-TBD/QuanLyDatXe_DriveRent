using DriveRent.Domain.Enums;

namespace DriveRent.Domain.Entities;

/// <summary>
/// Thực thể Phương tiện giao thông (Xe ô tô và xe máy) trong cơ sở dữ liệu
/// </summary>
public class Vehicle
{
    /// <summary>Mã định danh duy nhất của xe (ví dụ: V-01, V-02)</summary>
    public string Id { get; set; } = string.Empty;

    /// <summary>Tên thương mại của xe (ví dụ: Toyota Vios 1.5G, Honda Air Blade 125)</summary>
    public string Name { get; set; } = string.Empty;

    /// <summary>Biển số đăng ký xe (ví dụ: 43A-582.19)</summary>
    public string PlateNumber { get; set; } = string.Empty;

    /// <summary>Phân loại phương tiện (Car hoặc Motorbike)</summary>
    public VehicleType Type { get; set; }

    /// <summary>Kiểu dáng / phân khúc (Sedan 5 chỗ, MPV 7 chỗ, Xe tay ga...)</summary>
    public string Category { get; set; } = string.Empty;

    /// <summary>Trạng thái vận hành hiện tại (Available, Rented, Maintenance)</summary>
    public VehicleStatus Status { get; set; } = VehicleStatus.Available;

    /// <summary>Giá thuê niêm yết theo giờ (VNĐ/giờ)</summary>
    public decimal HourlyPrice { get; set; }

    /// <summary>Giá thuê niêm yết theo ngày (VNĐ/ngày)</summary>
    public decimal DailyPrice { get; set; }

    /// <summary>Số km hiện tại hiển thị trên bảng đồng hồ</summary>
    public int CurrentOdometer { get; set; }

    /// <summary>Mức nhiên liệu hiện tại theo thang 8 vạch (8/8 = Đầy bình)</summary>
    public int FuelLevel { get; set; } = 8;

    /// <summary>Đường dẫn hoặc dữ liệu ảnh đại diện ngoại thất của phương tiện</summary>
    public string Image { get; set; } = string.Empty;

    /// <summary>Đường dẫn hoặc dữ liệu ảnh nội thất / cụm lái của cùng dòng xe</summary>
    public string InteriorImage { get; set; } = string.Empty;

    /// <summary>Đường dẫn hoặc dữ liệu ảnh cốp xe / khoang hành lý của cùng dòng xe</summary>
    public string TrunkImage { get; set; } = string.Empty;

    /// <summary>Năm sản xuất của xe</summary>
    public int Year { get; set; } = 2023;

    /// <summary>Màu sắc ngoại thất xe</summary>
    public string Color { get; set; } = string.Empty;

    /// <summary>Loại hộp số (Tự động CVT, Số sàn 6 cấp...)</summary>
    public string Transmission { get; set; } = string.Empty;

    /// <summary>Trang bị tiện nghi (Camera lùi, Màn hình Android, Apple CarPlay...)</summary>
    public string Features { get; set; } = string.Empty;

    /// <summary>Ngày hết hạn bảo hiểm bắt buộc</summary>
    public DateTime? InsuranceExpiry { get; set; }

    /// <summary>Ngày hết hạn kiểm định an toàn kỹ thuật (đăng kiểm)</summary>
    public DateTime? RegistrationExpiry { get; set; }

    /// <summary>Thời điểm bảo dưỡng lần gần nhất</summary>
    public DateTime? LastMaintenanceDate { get; set; }

    /// <summary>Số km tại thời điểm bảo dưỡng lần gần nhất</summary>
    public int LastMaintenanceKm { get; set; }

    /// <summary>Ngày dự kiến bảo dưỡng định kỳ tiếp theo</summary>
    public DateTime? NextMaintenanceDate { get; set; }

    /// <summary>Số km định mức cần đưa xe đi bảo dưỡng lần tới</summary>
    public int NextMaintenanceKm { get; set; }

    /// <summary>Ghi chú đặc biệt về tình trạng xe</summary>
    public string? Notes { get; set; }
}
