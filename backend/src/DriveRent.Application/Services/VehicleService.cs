using DriveRent.Application.DTOs;
using DriveRent.Application.Interfaces;
using DriveRent.Domain.Entities;
using DriveRent.Domain.Enums;
using Microsoft.EntityFrameworkCore;

namespace DriveRent.Application.Services;

/// <summary>
/// Giao diện định nghĩa các nghiệp vụ cốt lõi của Đội xe (Phương tiện)
/// </summary>
public interface IVehicleService
{
    /// <summary>Lấy danh sách phương tiện theo bộ lọc loại xe và trạng thái</summary>
    Task<List<Vehicle>> GetAllAsync(VehicleType? type = null, VehicleStatus? status = null);

    /// <summary>Tìm kiếm và lọc danh sách xe còn trống theo khoảng ngày, từ khóa, nhiên liệu, khoảng giá và sắp xếp</summary>
    Task<AvailableVehiclesResponse> SearchAvailableAsync(VehicleSearchFilter filter);

    /// <summary>Lấy thông tin chi tiết một phương tiện theo Id</summary>
    Task<Vehicle?> GetByIdAsync(string id);

    /// <summary>Thêm phương tiện mới vào đội xe</summary>
    Task<Vehicle> CreateAsync(CreateVehicleRequest request);

    /// <summary>Cập nhật đầy đủ thông tin một phương tiện theo mã Id</summary>
    Task<Vehicle?> UpdateAsync(string id, UpdateVehicleRequest request);

    /// <summary>Xóa phương tiện khỏi đội xe (từ chối nếu còn hợp đồng, đơn đặt hoặc lịch sử bảo dưỡng liên kết)</summary>
    Task<bool> DeleteAsync(string id);

    /// <summary>Kiểm tra xung đột lịch và khả dụng của xe trong khung giờ thuê (có tùy chọn bỏ qua hợp đồng/đơn đặt hiện tại)</summary>
    Task<AvailabilityResponse> CheckAvailabilityAsync(
        string vehicleId,
        DateTime startDate,
        DateTime endDate,
        string? excludeContractId = null,
        string? excludeBookingId = null);

    /// <summary>Cập nhật trạng thái phương tiện (Sẵn sàng, Đang thuê, Bảo dưỡng)</summary>
    Task<bool> UpdateStatusAsync(string id, VehicleStatus status);

    /// <summary>Cập nhật bộ hình ảnh (ngoại thất, nội thất, cốp xe) cho phương tiện từ Storage URL</summary>
    Task<Vehicle?> UpdateImagesAsync(string id, UpdateVehicleImagesRequest request);
}

/// <summary>
/// Lớp triển khai nghiệp vụ xử lý phương tiện
/// </summary>
public class VehicleService : IVehicleService
{
    private readonly IApplicationDbContext _context;

    // Khoảng đệm thời gian giữa 2 lượt thuê liên tiếp (2 tiếng để rửa xe, kiểm tra kỹ thuật)
    private static readonly TimeSpan TurnaroundBuffer = TimeSpan.FromHours(2);

    // Khởi tạo dịch vụ với DbContext
    public VehicleService(IApplicationDbContext context)
    {
        _context = context;
    }

    /// <summary>
    /// Lấy danh sách xe với điều kiện lọc tùy chọn theo loại xe và trạng thái
    /// </summary>
    public async Task<List<Vehicle>> GetAllAsync(VehicleType? type = null, VehicleStatus? status = null)
    {
        var query = _context.Vehicles.AsQueryable();

        if (type.HasValue)
            query = query.Where(v => v.Type == type.Value);

        if (status.HasValue)
            query = query.Where(v => v.Status == status.Value);

        return await query.ToListAsync();
    }

    /// <summary>
    /// Tìm kiếm và lọc nâng cao các phương tiện khả dụng:
    /// - Loại trừ xe đang bảo dưỡng và xe bị trùng lịch hợp đồng / đơn đặt online còn hiệu lực (kèm đệm 2 tiếng)
    /// - Hỗ trợ lọc theo từ khóa, loại xe, nhiên liệu (điện/xăng), khoảng giá ngày và sắp xếp
    /// </summary>
    public async Task<AvailableVehiclesResponse> SearchAvailableAsync(VehicleSearchFilter filter)
    {
        DateTime? startUtc = filter.StartDate.HasValue ? EnsureUtc(filter.StartDate.Value) : null;
        DateTime? endUtc = filter.EndDate.HasValue ? EnsureUtc(filter.EndDate.Value) : null;

        if (startUtc.HasValue && endUtc.HasValue && endUtc.Value <= startUtc.Value)
        {
            throw new ArgumentException("Thời điểm trả xe phải sau thời điểm nhận xe.");
        }

        if (filter.MinPrice.HasValue && filter.MaxPrice.HasValue && filter.MinPrice.Value > filter.MaxPrice.Value)
        {
            throw new ArgumentException("Giá tối thiểu không được lớn hơn giá tối đa.");
        }

        // 1. Khởi tạo truy vấn từ danh sách xe (khi lọc theo ngày trống thì loại các xe đang nằm xưởng bảo dưỡng)
        var vehicles = await _context.Vehicles.ToListAsync();
        IEnumerable<Vehicle> query = vehicles;

        if (startUtc.HasValue && endUtc.HasValue)
        {
            query = query.Where(v => v.Status != VehicleStatus.Maintenance);

            var searchStartWithBuffer = startUtc.Value.Subtract(TurnaroundBuffer);
            var searchEndWithBuffer = endUtc.Value.Add(TurnaroundBuffer);

            // Tìm danh sách mã xe bị vướng hợp đồng thuê đang hoạt động
            var busyByContracts = await _context.RentalContracts
                .Where(c => c.Status == ContractStatus.Confirmed
                         || c.Status == ContractStatus.Rented
                         || c.Status == ContractStatus.PendingSettlement)
                .Where(c => c.StartDate < searchEndWithBuffer && c.EndDate > searchStartWithBuffer)
                .Select(c => c.VehicleId)
                .Distinct()
                .ToListAsync();

            // Tìm danh sách mã xe bị vướng đơn đặt online đã xác nhận hoặc đang giữ chỗ chờ thanh toán còn hạn
            var nowUtc = DateTime.UtcNow;
            var busyByBookings = await _context.OnlineBookings
                .Where(b => b.Status == BookingStatus.Confirmed
                         || ((b.Status == BookingStatus.PendingPayment || b.Status == BookingStatus.VerifyingPayment) && b.ExpiresAt > nowUtc))
                .Where(b => b.StartDate < searchEndWithBuffer && b.EndDate > searchStartWithBuffer)
                .Select(b => b.VehicleId)
                .Distinct()
                .ToListAsync();

            var busyIds = new HashSet<string>(busyByContracts.Concat(busyByBookings), StringComparer.OrdinalIgnoreCase);
            query = query.Where(v => !busyIds.Contains(v.Id));
        }

        // 2. Lọc theo loại phương tiện (Car / Motorbike)
        if (filter.Type.HasValue)
        {
            query = query.Where(v => v.Type == filter.Type.Value);
        }

        // 3. Lọc theo loại nhiên liệu (electric / gasoline)
        if (!string.IsNullOrWhiteSpace(filter.Fuel))
        {
            var fuelNorm = filter.Fuel.Trim().ToLowerInvariant();
            if (fuelNorm is "electric" or "ev" or "dien" or "điện")
            {
                query = query.Where(IsElectricVehicle);
            }
            else if (fuelNorm is "gasoline" or "petrol" or "xang" or "xăng")
            {
                query = query.Where(v => !IsElectricVehicle(v));
            }
        }

        // 4. Lọc theo khoảng giá thuê theo ngày
        if (filter.MinPrice.HasValue)
        {
            query = query.Where(v => v.DailyPrice >= filter.MinPrice.Value);
        }

        if (filter.MaxPrice.HasValue)
        {
            query = query.Where(v => v.DailyPrice <= filter.MaxPrice.Value);
        }

        // 5. Tìm kiếm từ khóa theo tên xe, biển số, phân khúc, màu sắc, tiện nghi
        if (!string.IsNullOrWhiteSpace(filter.Keyword))
        {
            var kw = filter.Keyword.Trim().ToLowerInvariant();
            query = query.Where(v =>
                (v.Name ?? string.Empty).ToLowerInvariant().Contains(kw) ||
                (v.PlateNumber ?? string.Empty).ToLowerInvariant().Contains(kw) ||
                (v.Category ?? string.Empty).ToLowerInvariant().Contains(kw) ||
                (v.Color ?? string.Empty).ToLowerInvariant().Contains(kw) ||
                (v.Features ?? string.Empty).ToLowerInvariant().Contains(kw) ||
                (v.Notes ?? string.Empty).ToLowerInvariant().Contains(kw));
        }

        // 6. Sắp xếp kết quả theo tiêu chí yêu cầu
        query = (filter.SortBy ?? string.Empty).Trim().ToLowerInvariant() switch
        {
            "price_asc" => query.OrderBy(v => v.DailyPrice).ThenBy(v => v.Name),
            "price_desc" => query.OrderByDescending(v => v.DailyPrice).ThenBy(v => v.Name),
            "year_desc" => query.OrderByDescending(v => v.Year).ThenBy(v => v.DailyPrice),
            "name_asc" => query.OrderBy(v => v.Name),
            _ => query.OrderBy(v => v.Type == VehicleType.Motorbike ? 1 : 0).ThenBy(v => v.DailyPrice)
        };

        var items = query.ToList();
        return new AvailableVehiclesResponse
        {
            Total = items.Count,
            StartDate = startUtc,
            EndDate = endUtc,
            Items = items
        };
    }

    /// <summary>
    /// Tìm kiếm xe theo mã Id
    /// </summary>
    public async Task<Vehicle?> GetByIdAsync(string id)
    {
        return await _context.Vehicles.FirstOrDefaultAsync(v => v.Id == id);
    }

    /// <summary>
    /// Tạo mới một phương tiện vào đội xe (kiểm tra trùng biển số và dữ liệu cơ bản)
    /// </summary>
    public async Task<Vehicle> CreateAsync(CreateVehicleRequest request)
    {
        if (string.IsNullOrWhiteSpace(request.Name))
            throw new ArgumentException("Vui lòng nhập tên phương tiện.");

        if (string.IsNullOrWhiteSpace(request.PlateNumber))
            throw new ArgumentException("Vui lòng nhập biển kiểm soát.");

        var normalizedPlate = request.PlateNumber.Trim().ToUpperInvariant();
        var plateExists = await _context.Vehicles.AnyAsync(v => v.PlateNumber.ToUpper() == normalizedPlate);
        if (plateExists)
            throw new InvalidOperationException($"Biển số xe '{normalizedPlate}' đã tồn tại trong hệ thống.");

        // Tự động sinh mã phương tiện nếu không truyền (ví dụ: V-A1B2)
        var id = string.IsNullOrWhiteSpace(request.Id)
            ? $"V-{Guid.NewGuid().ToString("N")[..4].ToUpperInvariant()}"
            : request.Id.Trim();

        var vehicle = new Vehicle
        {
            Id = id,
            Name = request.Name.Trim(),
            PlateNumber = normalizedPlate,
            Type = request.Type,
            Category = request.Category.Trim(),
            Status = VehicleStatus.Available,
            HourlyPrice = Math.Max(0, request.HourlyPrice),
            DailyPrice = Math.Max(0, request.DailyPrice),
            CurrentOdometer = Math.Max(0, request.CurrentOdometer),
            FuelLevel = Math.Clamp(request.FuelLevel, 0, 8),
            Image = request.Image.Trim(),
            InteriorImage = request.InteriorImage.Trim(),
            TrunkImage = request.TrunkImage.Trim(),
            Year = request.Year,
            Color = request.Color.Trim(),
            Transmission = request.Transmission.Trim(),
            Features = request.Features.Trim()
        };

        _context.Vehicles.Add(vehicle);
        await _context.SaveChangesAsync();
        return vehicle;
    }

    /// <summary>
    /// Cập nhật đầy đủ thông tin kỹ thuật, giá thuê, hạn đăng kiểm/bảo hiểm của một phương tiện
    /// </summary>
    public async Task<Vehicle?> UpdateAsync(string id, UpdateVehicleRequest request)
    {
        var vehicle = await _context.Vehicles.FirstOrDefaultAsync(v => v.Id == id);
        if (vehicle == null) return null;

        if (string.IsNullOrWhiteSpace(request.Name))
            throw new ArgumentException("Tên phương tiện không được để trống.");

        if (string.IsNullOrWhiteSpace(request.PlateNumber))
            throw new ArgumentException("Biển kiểm soát không được để trống.");

        if (request.DailyPrice <= 0)
            throw new ArgumentException("Giá thuê theo ngày phải lớn hơn 0.");

        if (request.HourlyPrice < 0)
            throw new ArgumentException("Giá thuê theo giờ không hợp lệ.");

        // Kiểm tra trùng biển kiểm soát với xe khác
        var normalizedPlate = request.PlateNumber.Trim().ToUpperInvariant();
        var duplicatePlate = await _context.Vehicles
            .AnyAsync(v => v.Id != id && v.PlateNumber.ToUpper() == normalizedPlate);
        if (duplicatePlate)
        {
            throw new InvalidOperationException($"Biển số xe '{normalizedPlate}' đã được đăng ký cho phương tiện khác.");
        }

        vehicle.Name = request.Name.Trim();
        vehicle.PlateNumber = normalizedPlate;
        vehicle.Type = request.Type;
        vehicle.Category = request.Category.Trim();
        if (request.Status.HasValue)
            vehicle.Status = request.Status.Value;
        vehicle.HourlyPrice = request.HourlyPrice;
        vehicle.DailyPrice = request.DailyPrice;
        vehicle.CurrentOdometer = Math.Max(0, request.CurrentOdometer);
        vehicle.FuelLevel = Math.Clamp(request.FuelLevel, 0, 8);
        vehicle.Year = request.Year > 1990 ? request.Year : vehicle.Year;
        vehicle.Color = request.Color.Trim();
        vehicle.Transmission = request.Transmission.Trim();
        vehicle.Features = request.Features.Trim();
        vehicle.Notes = request.Notes?.Trim();

        // Chỉ ghi đè ảnh khi Client truyền URL mới (tránh vô tình xóa mất ảnh cũ trên Storage)
        if (!string.IsNullOrWhiteSpace(request.Image))
            vehicle.Image = request.Image.Trim();
        if (!string.IsNullOrWhiteSpace(request.InteriorImage))
            vehicle.InteriorImage = request.InteriorImage.Trim();
        if (!string.IsNullOrWhiteSpace(request.TrunkImage))
            vehicle.TrunkImage = request.TrunkImage.Trim();

        // Chuẩn hóa thời gian về UTC để tương thích tuyệt đối với PostgreSQL timestamptz
        if (request.InsuranceExpiry.HasValue)
            vehicle.InsuranceExpiry = EnsureUtc(request.InsuranceExpiry.Value);
        if (request.RegistrationExpiry.HasValue)
            vehicle.RegistrationExpiry = EnsureUtc(request.RegistrationExpiry.Value);
        if (request.NextMaintenanceDate.HasValue)
            vehicle.NextMaintenanceDate = EnsureUtc(request.NextMaintenanceDate.Value);
        if (request.NextMaintenanceKm.HasValue)
            vehicle.NextMaintenanceKm = Math.Max(0, request.NextMaintenanceKm.Value);

        await _context.SaveChangesAsync();
        return vehicle;
    }

    /// <summary>
    /// Xóa an toàn một phương tiện khỏi đội xe:
    /// Chặn xóa nếu xe đang có hợp đồng, đơn đặt chỗ còn hiệu lực hoặc đã có dữ liệu lịch sử gắn khóa ngoại
    /// </summary>
    public async Task<bool> DeleteAsync(string id)
    {
        var vehicle = await _context.Vehicles.FirstOrDefaultAsync(v => v.Id == id);
        if (vehicle == null) return false;

        // 1. Kiểm tra hợp đồng thuê còn hiệu lực
        var hasActiveContract = await _context.RentalContracts.AnyAsync(c =>
            c.VehicleId == id &&
            (c.Status == ContractStatus.Draft
             || c.Status == ContractStatus.Confirmed
             || c.Status == ContractStatus.Rented
             || c.Status == ContractStatus.PendingSettlement));
        if (hasActiveContract)
        {
            throw new InvalidOperationException("Không thể xóa xe đang có hợp đồng thuê còn hiệu lực.");
        }

        // 2. Kiểm tra đơn đặt trực tuyến còn hiệu lực
        var hasActiveBooking = await _context.OnlineBookings.AnyAsync(b =>
            b.VehicleId == id &&
            (b.Status == BookingStatus.PendingPayment
             || b.Status == BookingStatus.VerifyingPayment
             || b.Status == BookingStatus.Confirmed));
        if (hasActiveBooking)
        {
            throw new InvalidOperationException("Không thể xóa xe đang có đơn đặt giữ chỗ còn hiệu lực.");
        }

        // 3. Bảo toàn dữ liệu kế toán & lịch sử bảo dưỡng nếu xe đã từng phát sinh chứng từ
        var hasHistoricalData =
            await _context.RentalContracts.AnyAsync(c => c.VehicleId == id) ||
            await _context.MaintenanceTasks.AnyAsync(m => m.VehicleId == id) ||
            await _context.OnlineBookings.AnyAsync(b => b.VehicleId == id);
        if (hasHistoricalData)
        {
            throw new InvalidOperationException("Xe đã có lịch sử hợp đồng, đơn đặt hoặc bảo dưỡng nên không thể xóa vĩnh viễn. Vui lòng chuyển trạng thái xe sang Bảo trì để tạm ngưng cho thuê.");
        }

        _context.Vehicles.Remove(vehicle);
        await _context.SaveChangesAsync();
        return true;
    }

    /// <summary>
    /// Kiểm tra tính khả dụng của xe trong khung giờ thuê, tính kèm 2 tiếng đệm và kiểm tra cả Hợp đồng lẫn Đơn đặt online hiệu lực
    /// </summary>
    public async Task<AvailabilityResponse> CheckAvailabilityAsync(
        string vehicleId,
        DateTime startDate,
        DateTime endDate,
        string? excludeContractId = null,
        string? excludeBookingId = null)
    {
        var startUtc = EnsureUtc(startDate);
        var endUtc = EnsureUtc(endDate);

        if (endUtc <= startUtc)
        {
            return new AvailabilityResponse { Available = false, ConflictReason = "Thời điểm trả xe phải sau thời điểm nhận xe." };
        }

        var vehicle = await _context.Vehicles.FirstOrDefaultAsync(v => v.Id == vehicleId);
        if (vehicle == null)
        {
            return new AvailabilityResponse { Available = false, ConflictReason = "Phương tiện không tồn tại" };
        }

        // Nếu xe đang trong xưởng bảo dưỡng thì không thể cho thuê
        if (vehicle.Status == VehicleStatus.Maintenance)
        {
            return new AvailabilityResponse { Available = false, ConflictReason = "Xe hiện đang trong xưởng bảo dưỡng" };
        }

        var searchStartWithBuffer = startUtc.Subtract(TurnaroundBuffer);
        var searchEndWithBuffer = endUtc.Add(TurnaroundBuffer);

        // 1. Kiểm tra xung đột với các Hợp đồng thuê xe đang hoạt động
        var contractQuery = _context.RentalContracts
            .Where(c => c.VehicleId == vehicleId &&
                       (c.Status == ContractStatus.Confirmed
                        || c.Status == ContractStatus.Rented
                        || c.Status == ContractStatus.PendingSettlement))
            .Where(c => c.StartDate < searchEndWithBuffer && c.EndDate > searchStartWithBuffer);

        if (!string.IsNullOrWhiteSpace(excludeContractId))
        {
            contractQuery = contractQuery.Where(c => c.Id != excludeContractId);
        }

        var conflictContract = await contractQuery.FirstOrDefaultAsync();
        if (conflictContract != null)
        {
            return new AvailabilityResponse
            {
                Available = false,
                ConflictReason = $"Xe đã có hợp đồng thuê ({conflictContract.Id}) từ {conflictContract.StartDate:dd/MM HH:mm} đến {conflictContract.EndDate:dd/MM HH:mm}"
            };
        }

        // 2. Kiểm tra xung đột với các Đơn đặt online đã xác nhận hoặc đang giữ chỗ còn hạn
        var nowUtc = DateTime.UtcNow;
        var bookingQuery = _context.OnlineBookings
            .Where(b => b.VehicleId == vehicleId &&
                       (b.Status == BookingStatus.Confirmed
                        || ((b.Status == BookingStatus.PendingPayment || b.Status == BookingStatus.VerifyingPayment) && b.ExpiresAt > nowUtc)))
            .Where(b => b.StartDate < searchEndWithBuffer && b.EndDate > searchStartWithBuffer);

        if (!string.IsNullOrWhiteSpace(excludeBookingId))
        {
            bookingQuery = bookingQuery.Where(b => b.Id != excludeBookingId);
        }

        if (!string.IsNullOrWhiteSpace(excludeContractId))
        {
            bookingQuery = bookingQuery.Where(b => b.ContractId != excludeContractId);
        }

        var conflictBooking = await bookingQuery.FirstOrDefaultAsync();
        if (conflictBooking != null)
        {
            return new AvailabilityResponse
            {
                Available = false,
                ConflictReason = $"Xe đã có đơn đặt giữ chỗ ({conflictBooking.Id}) từ {conflictBooking.StartDate:dd/MM HH:mm} đến {conflictBooking.EndDate:dd/MM HH:mm}"
            };
        }

        return new AvailabilityResponse { Available = true };
    }

    /// <summary>
    /// Cập nhật trạng thái của phương tiện trong CSDL
    /// </summary>
    public async Task<bool> UpdateStatusAsync(string id, VehicleStatus status)
    {
        var vehicle = await _context.Vehicles.FirstOrDefaultAsync(v => v.Id == id);
        if (vehicle == null) return false;

        vehicle.Status = status;
        await _context.SaveChangesAsync();
        return true;
    }

    /// <summary>
    /// Cập nhật các đường dẫn URL hình ảnh (Ngoại thất, Nội thất, Cốp xe) của xe trong CSDL
    /// </summary>
    public async Task<Vehicle?> UpdateImagesAsync(string id, UpdateVehicleImagesRequest request)
    {
        var vehicle = await _context.Vehicles.FirstOrDefaultAsync(v => v.Id == id);
        if (vehicle == null) return null;

        if (!string.IsNullOrWhiteSpace(request.Image))
            vehicle.Image = request.Image.Trim();

        if (!string.IsNullOrWhiteSpace(request.InteriorImage))
            vehicle.InteriorImage = request.InteriorImage.Trim();

        if (!string.IsNullOrWhiteSpace(request.TrunkImage))
            vehicle.TrunkImage = request.TrunkImage.Trim();

        await _context.SaveChangesAsync();
        return vehicle;
    }

    // Xác định phương tiện chạy điện dựa theo phân khúc hoặc tên dòng xe (đồng bộ quy ước với Frontend)
    private static bool IsElectricVehicle(Vehicle v)
    {
        var cat = (v.Category ?? string.Empty).ToLowerInvariant();
        var name = (v.Name ?? string.Empty).ToLowerInvariant();
        return cat.Contains("điện") || name.Contains("vinfast") || name.Contains("vf ") || name.Contains("byd") || name.Contains("ioniq");
    }

    // Chuẩn hóa DateTime sang UTC để tương thích an toàn với PostgreSQL timestamptz
    private static DateTime EnsureUtc(DateTime dt) => dt.Kind switch
    {
        DateTimeKind.Utc => dt,
        DateTimeKind.Local => dt.ToUniversalTime(),
        _ => DateTime.SpecifyKind(dt, DateTimeKind.Utc)
    };
}
