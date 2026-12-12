using DriveRent.Domain.Enums;

namespace DriveRent.Application.DTOs;

/// <summary>
/// DTO chứa thông tin đầy đủ của một phương tiện để trả về cho Client
/// </summary>
public class VehicleDto
{
    /// <summary>Mã xe (ví dụ: V-01, V-02)</summary>
    public string Id { get; set; } = string.Empty;

    /// <summary>Tên thương mại của xe (ví dụ: Toyota Vios, Honda Vision)</summary>
    public string Name { get; set; } = string.Empty;

    /// <summary>Biển kiểm soát xe (ví dụ: 43A-582.19)</summary>
    public string PlateNumber { get; set; } = string.Empty;

    /// <summary>Loại phương tiện (Car = Ô tô, Bike = Xe máy)</summary>
    public VehicleType Type { get; set; }

    /// <summary>Phân khúc xe (ví dụ: Sedan 5 chỗ, MPV 7 chỗ, Xe tay ga 125cc)</summary>
    public string Category { get; set; } = string.Empty;

    /// <summary>Trạng thái phương tiện (Available, Rented, Maintenance, Reserved)</summary>
    public VehicleStatus Status { get; set; }

    /// <summary>Đơn giá thuê theo giờ (VNĐ/giờ)</summary>
    public decimal HourlyPrice { get; set; }

    /// <summary>Đơn giá thuê theo ngày (VNĐ/ngày)</summary>
    public decimal DailyPrice { get; set; }

    /// <summary>Số km hiện tại hiển thị trên đồng hồ công-tơ-mét</summary>
    public int CurrentOdometer { get; set; }

    /// <summary>Mức nhiên liệu hiện tại (thang 0-8 vạch)</summary>
    public int FuelLevel { get; set; }

    /// <summary>Đường dẫn hoặc dữ liệu ảnh ngoại thất của phương tiện</summary>
    public string Image { get; set; } = string.Empty;

    /// <summary>Đường dẫn hoặc dữ liệu ảnh nội thất / cụm lái của phương tiện</summary>
    public string InteriorImage { get; set; } = string.Empty;

    /// <summary>Đường dẫn hoặc dữ liệu ảnh cốp xe / khoang hành lý của phương tiện</summary>
    public string TrunkImage { get; set; } = string.Empty;

    /// <summary>Năm sản xuất xe</summary>
    public int Year { get; set; }

    /// <summary>Màu sơn ngoại thất</summary>
    public string Color { get; set; } = string.Empty;

    /// <summary>Hộp số (Tự động CVT, Số sàn 6 cấp, Tự động vô cấp...)</summary>
    public string Transmission { get; set; } = string.Empty;

    /// <summary>Các tiện nghi, tính năng nổi bật</summary>
    public string Features { get; set; } = string.Empty;

    /// <summary>Hạn bảo hiểm trách nhiệm dân sự</summary>
    public DateTime? InsuranceExpiry { get; set; }

    /// <summary>Hạn đăng kiểm phương tiện</summary>
    public DateTime? RegistrationExpiry { get; set; }

    /// <summary>Ngày bảo dưỡng gần nhất</summary>
    public DateTime? LastMaintenanceDate { get; set; }

    /// <summary>Số km tại thời điểm bảo dưỡng gần nhất</summary>
    public int LastMaintenanceKm { get; set; }

    /// <summary>Ngày dự kiến bảo dưỡng kế tiếp</summary>
    public DateTime? NextMaintenanceDate { get; set; }

    /// <summary>Số km định mức cần bảo dưỡng kế tiếp</summary>
    public int NextMaintenanceKm { get; set; }

    /// <summary>Ghi chú thêm về xe</summary>
    public string? Notes { get; set; }
}

/// <summary>
/// Yêu cầu thêm phương tiện mới vào đội xe
/// </summary>
public class CreateVehicleRequest
{
    /// <summary>Mã định danh xe (tùy chọn, nếu để trống hệ thống tự sinh)</summary>
    public string? Id { get; set; }

    /// <summary>Tên thương mại của xe</summary>
    public string Name { get; set; } = string.Empty;

    /// <summary>Biển kiểm soát</summary>
    public string PlateNumber { get; set; } = string.Empty;

    /// <summary>Loại xe (Car hoặc Bike)</summary>
    public VehicleType Type { get; set; }

    /// <summary>Phân khúc dòng xe</summary>
    public string Category { get; set; } = string.Empty;

    /// <summary>Đơn giá thuê theo giờ</summary>
    public decimal HourlyPrice { get; set; }

    /// <summary>Đơn giá thuê theo ngày</summary>
    public decimal DailyPrice { get; set; }

    /// <summary>Số km ban đầu khi nhập đội xe</summary>
    public int CurrentOdometer { get; set; }

    /// <summary>Mức nhiên liệu ban đầu (mặc định 8/8)</summary>
    public int FuelLevel { get; set; } = 8;

    /// <summary>Ảnh minh họa ngoại thất xe</summary>
    public string Image { get; set; } = string.Empty;

    /// <summary>Ảnh nội thất / cụm lái xe</summary>
    public string InteriorImage { get; set; } = string.Empty;

    /// <summary>Ảnh cốp xe / khoang hành lý</summary>
    public string TrunkImage { get; set; } = string.Empty;

    /// <summary>Năm sản xuất</summary>
    public int Year { get; set; } = 2023;

    /// <summary>Màu sơn</summary>
    public string Color { get; set; } = string.Empty;

    /// <summary>Hộp số</summary>
    public string Transmission { get; set; } = string.Empty;

    /// <summary>Danh sách tính năng</summary>
    public string Features { get; set; } = string.Empty;
}

/// <summary>
/// Yêu cầu kiểm tra xe có bị trùng lịch trong khoảng thời gian nhất định không
/// </summary>
public class CheckAvailabilityRequest
{
    /// <summary>Mã phương tiện cần kiểm tra</summary>
    public string VehicleId { get; set; } = string.Empty;

    /// <summary>Thời điểm bắt đầu dự kiến</summary>
    public DateTime StartDate { get; set; }

    /// <summary>Thời điểm kết thúc dự kiến</summary>
    public DateTime EndDate { get; set; }
}

/// <summary>
/// Kết quả phản hồi trạng thái khả dụng của xe
/// </summary>
public class AvailabilityResponse
{
    /// <summary>Xe có sẵn sàng để thuê hay không (true = sẵn sàng, false = bận/bảo dưỡng/trùng lịch)</summary>
    public bool Available { get; set; }

    /// <summary>Lý do không khả dụng (nếu có)</summary>
    public string? ConflictReason { get; set; }
}

/// <summary>
/// Yêu cầu cập nhật bộ 3 hình ảnh (Ngoại thất, Nội thất, Cốp xe) cho một phương tiện đã có
/// </summary>
public class UpdateVehicleImagesRequest
{
    /// <summary>Đường dẫn URL ảnh ngoại thất mới từ Storage</summary>
    public string? Image { get; set; }

    /// <summary>Đường dẫn URL ảnh nội thất / cụm lái mới từ Storage</summary>
    public string? InteriorImage { get; set; }

    /// <summary>Đường dẫn URL ảnh cốp xe / khoang hành lý mới từ Storage</summary>
    public string? TrunkImage { get; set; }
}

/// <summary>
/// Yêu cầu chỉnh sửa đầy đủ thông tin một phương tiện đã có trong đội xe (PUT /api/vehicles/{id})
/// </summary>
public class UpdateVehicleRequest
{
    /// <summary>Tên thương mại của xe</summary>
    public string Name { get; set; } = string.Empty;

    /// <summary>Biển kiểm soát (không được trùng với xe khác)</summary>
    public string PlateNumber { get; set; } = string.Empty;

    /// <summary>Loại xe (Car hoặc Motorbike)</summary>
    public VehicleType Type { get; set; }

    /// <summary>Phân khúc dòng xe</summary>
    public string Category { get; set; } = string.Empty;

    /// <summary>Trạng thái vận hành (tùy chọn, nếu bỏ trống sẽ giữ nguyên trạng thái hiện tại)</summary>
    public VehicleStatus? Status { get; set; }

    /// <summary>Đơn giá thuê theo giờ (VNĐ/giờ)</summary>
    public decimal HourlyPrice { get; set; }

    /// <summary>Đơn giá thuê theo ngày (VNĐ/ngày)</summary>
    public decimal DailyPrice { get; set; }

    /// <summary>Số km hiện tại trên công-tơ-mét</summary>
    public int CurrentOdometer { get; set; }

    /// <summary>Mức nhiên liệu hiện tại (0 - 8 vạch)</summary>
    public int FuelLevel { get; set; } = 8;

    /// <summary>URL ảnh ngoại thất (tùy chọn, giữ nguyên nếu bỏ trống)</summary>
    public string? Image { get; set; }

    /// <summary>URL ảnh nội thất / cụm lái (tùy chọn, giữ nguyên nếu bỏ trống)</summary>
    public string? InteriorImage { get; set; }

    /// <summary>URL ảnh cốp xe / khoang hành lý (tùy chọn, giữ nguyên nếu bỏ trống)</summary>
    public string? TrunkImage { get; set; }

    /// <summary>Năm sản xuất</summary>
    public int Year { get; set; } = 2024;

    /// <summary>Màu sơn ngoại thất</summary>
    public string Color { get; set; } = string.Empty;

    /// <summary>Hộp số</summary>
    public string Transmission { get; set; } = string.Empty;

    /// <summary>Danh sách tiện nghi, tính năng nổi bật</summary>
    public string Features { get; set; } = string.Empty;

    /// <summary>Hạn bảo hiểm bắt buộc (tùy chọn)</summary>
    public DateTime? InsuranceExpiry { get; set; }

    /// <summary>Hạn đăng kiểm (tùy chọn)</summary>
    public DateTime? RegistrationExpiry { get; set; }

    /// <summary>Ngày dự kiến bảo dưỡng tiếp theo (tùy chọn)</summary>
    public DateTime? NextMaintenanceDate { get; set; }

    /// <summary>Ngưỡng km bảo dưỡng tiếp theo (tùy chọn)</summary>
    public int? NextMaintenanceKm { get; set; }

    /// <summary>Ghi chú thêm về xe</summary>
    public string? Notes { get; set; }
}

/// <summary>
/// Bộ lọc tìm kiếm và tra cứu danh sách xe trống nâng cao phía Server (GET /api/vehicles/available)
/// </summary>
public class VehicleSearchFilter
{
    /// <summary>Thời điểm nhận xe mong muốn (UTC hoặc có múi giờ) để lọc các xe còn trống lịch</summary>
    public DateTime? StartDate { get; set; }

    /// <summary>Thời điểm trả xe dự kiến để lọc các xe còn trống lịch</summary>
    public DateTime? EndDate { get; set; }

    /// <summary>Từ khóa tìm kiếm theo tên xe, biển số, phân khúc, màu sắc hoặc tính năng</summary>
    public string? Keyword { get; set; }

    /// <summary>Lọc theo loại phương tiện (Car hoặc Motorbike)</summary>
    public VehicleType? Type { get; set; }

    /// <summary>Lọc theo nhiên liệu: electric (xe điện) hoặc gasoline (xe xăng)</summary>
    public string? Fuel { get; set; }

    /// <summary>Giá thuê ngày tối thiểu (VNĐ)</summary>
    public decimal? MinPrice { get; set; }

    /// <summary>Giá thuê ngày tối đa (VNĐ)</summary>
    public decimal? MaxPrice { get; set; }

    /// <summary>Kiểu sắp xếp: price_asc, price_desc, year_desc, name_asc</summary>
    public string? SortBy { get; set; }
}

/// <summary>
/// Kết quả tìm kiếm xe khả dụng trả về cho Client
/// </summary>
public class AvailableVehiclesResponse
{
    /// <summary>Tổng số xe thỏa mãn bộ lọc và còn trống lịch</summary>
    public int Total { get; set; }

    /// <summary>Mốc thời gian bắt đầu đã dùng để kiểm tra lịch trống (nếu có)</summary>
    public DateTime? StartDate { get; set; }

    /// <summary>Mốc thời gian kết thúc đã dùng để kiểm tra lịch trống (nếu có)</summary>
    public DateTime? EndDate { get; set; }

    /// <summary>Danh sách phương tiện phù hợp</summary>
    public List<Domain.Entities.Vehicle> Items { get; set; } = new();
}
