using DriveRent.Application.DTOs;
using DriveRent.Application.Interfaces;
using DriveRent.Domain.Entities;
using DriveRent.Domain.Enums;
using Microsoft.EntityFrameworkCore;

namespace DriveRent.Application.Services;

/// <summary>
/// Giao diện nghiệp vụ quản lý Bảo trì, Bảo dưỡng kỹ thuật phương tiện
/// </summary>
public interface IMaintenanceService
{
    /// <summary>Lấy danh sách phiếu bảo dưỡng, hỗ trợ lọc theo trạng thái</summary>
    Task<List<MaintenanceTask>> GetAllAsync(MaintenanceStatus? status = null);

    /// <summary>Tạo mới lịch bảo dưỡng cho một phương tiện</summary>
    Task<MaintenanceTask> CreateAsync(CreateMaintenanceRequest request);

    /// <summary>Bắt đầu đưa xe vào xưởng bảo dưỡng</summary>
    Task<MaintenanceTask> StartAsync(string id);

    /// <summary>Nghiệm thu hoàn tất bảo dưỡng và đưa xe trở lại hoạt động</summary>
    Task<MaintenanceTask> CompleteAsync(string id, CompleteMaintenanceRequest request);
}

/// <summary>
/// Lớp triển khai nghiệp vụ Bảo dưỡng phương tiện
/// </summary>
public class MaintenanceService : IMaintenanceService
{
    private readonly IApplicationDbContext _context;

    // Khởi tạo dịch vụ với DbContext
    public MaintenanceService(IApplicationDbContext context)
    {
        _context = context;
    }

    /// <summary>
    /// Lấy danh sách nhiệm vụ bảo dưỡng sắp xếp theo ngày đến hạn
    /// </summary>
    public async Task<List<MaintenanceTask>> GetAllAsync(MaintenanceStatus? status = null)
    {
        var query = _context.MaintenanceTasks.AsQueryable();
        if (status.HasValue)
            query = query.Where(t => t.Status == status.Value);

        return await query.OrderByDescending(t => t.DueDate).ToListAsync();
    }

    /// <summary>
    /// Tạo mới một nhiệm vụ bảo dưỡng (Ví dụ: Thay dầu, đảo lốp, đăng kiểm)
    /// </summary>
    public async Task<MaintenanceTask> CreateAsync(CreateMaintenanceRequest request)
    {
        var task = new MaintenanceTask
        {
            Id = $"MT-{Guid.NewGuid().ToString("N")[..6].ToUpperInvariant()}",
            VehicleId = request.VehicleId,
            Title = request.Title,
            Type = request.Type,
            Status = MaintenanceStatus.Upcoming,
            DueDate = EnsureUtc(request.DueDate),
            DueKm = request.DueKm,
            Cost = request.EstimatedCost,
            AssignedTo = request.AssignedTo,
            Notes = request.Notes
        };

        _context.MaintenanceTasks.Add(task);
        await _context.SaveChangesAsync();
        return task;
    }

    /// <summary>
    /// Bắt đầu thực hiện bảo dưỡng: Đổi trạng thái nhiệm vụ sang "InProgress" và khóa xe sang trạng thái "Maintenance"
    /// </summary>
    public async Task<MaintenanceTask> StartAsync(string id)
    {
        var task = await _context.MaintenanceTasks.FirstOrDefaultAsync(t => t.Id == id)
            ?? throw new ArgumentException("Nhiệm vụ không tồn tại");

        var vehicle = await _context.Vehicles.FirstOrDefaultAsync(v => v.Id == task.VehicleId);
        if (vehicle != null)
        {
            vehicle.Status = VehicleStatus.Maintenance;
        }

        task.Status = MaintenanceStatus.InProgress;
        await _context.SaveChangesAsync();
        return task;
    }

    /// <summary>
    /// Nghiệm thu hoàn tất bảo dưỡng:
    /// - Cập nhật chi phí thực tế và kết quả kỹ thuật
    /// - Cập nhật lịch hẹn và ngưỡng km cho kỳ bảo dưỡng kế tiếp
    /// - Trả phương tiện về trạng thái sẵn sàng (Available)
    /// </summary>
    public async Task<MaintenanceTask> CompleteAsync(string id, CompleteMaintenanceRequest request)
    {
        var task = await _context.MaintenanceTasks.FirstOrDefaultAsync(t => t.Id == id)
            ?? throw new ArgumentException("Nhiệm vụ không tồn tại");

        var vehicle = await _context.Vehicles.FirstOrDefaultAsync(v => v.Id == task.VehicleId);
        var nextDateUtc = EnsureUtc(request.NextTargetDate);

        task.Status = MaintenanceStatus.Completed;
        task.Cost = request.ActualCost;
        task.Result = request.ResultNotes;
        task.CompletedAt = DateTime.UtcNow;
        task.NextTargetKm = request.NextTargetKm;
        task.NextTargetDate = nextDateUtc;

        if (vehicle != null)
        {
            vehicle.Status = VehicleStatus.Available;
            vehicle.LastMaintenanceDate = DateTime.UtcNow;
            vehicle.LastMaintenanceKm = vehicle.CurrentOdometer;
            vehicle.NextMaintenanceDate = nextDateUtc;
            vehicle.NextMaintenanceKm = request.NextTargetKm;
        }

        await _context.SaveChangesAsync();
        return task;
    }

    // Chuẩn hóa DateTime sang UTC để tương thích PostgreSQL timestamptz
    private static DateTime EnsureUtc(DateTime dt) => dt.Kind switch
    {
        DateTimeKind.Utc => dt,
        DateTimeKind.Local => dt.ToUniversalTime(),
        _ => DateTime.SpecifyKind(dt, DateTimeKind.Utc)
    };
}

/// <summary>
/// Giao diện nghiệp vụ quản lý Đơn đặt xe trực tuyến từ Website khách hàng
/// </summary>
public interface IBookingService
{
    /// <summary>Lấy danh sách các đơn đặt xe trực tuyến</summary>
    Task<List<OnlineBooking>> GetAllAsync(BookingStatus? status = null);

    /// <summary>Lấy chi tiết một đơn đặt xe theo mã Id</summary>
    Task<OnlineBooking?> GetByIdAsync(string id);

    /// <summary>Tiếp nhận đơn đặt xe trực tuyến mới</summary>
    Task<OnlineBooking> CreateAsync(CreateBookingRequest request);

    /// <summary>Tra cứu đơn đặt chỗ theo số điện thoại khách hàng</summary>
    Task<List<OnlineBooking>> LookupByPhoneAsync(string phone);

    /// <summary>Xác nhận thanh toán tiền cọc giữ chỗ trực tuyến</summary>
    Task<OnlineBooking> ConfirmPaymentAsync(string bookingId);

    /// <summary>Hủy đơn đặt xe trực tuyến (chuyển RefundPending nếu đã đóng cọc, Cancelled nếu chưa đóng cọc)</summary>
    Task<OnlineBooking> CancelAsync(string bookingId, string? reason, string? performedBy = null);

    /// <summary>Chuyển đổi đơn đặt xe trực tuyến thành Hợp đồng thuê xe chính thức chỉ với 1 thao tác</summary>
    Task<ConvertBookingResult> ConvertToContractAsync(string bookingId, ConvertBookingToContractRequest request, string? performedBy = null);
}

/// <summary>
/// Lớp triển khai nghiệp vụ Đặt xe trực tuyến
/// </summary>
public class BookingService : IBookingService
{
    private readonly IApplicationDbContext _context;
    private readonly IVehicleService _vehicleService;

    // Khởi tạo dịch vụ với DbContext và VehicleService để kiểm tra trùng lịch
    public BookingService(IApplicationDbContext context, IVehicleService vehicleService)
    {
        _context = context;
        _vehicleService = vehicleService;
    }

    /// <summary>
    /// Lấy toàn bộ đơn đặt xe theo trạng thái
    /// </summary>
    public async Task<List<OnlineBooking>> GetAllAsync(BookingStatus? status = null)
    {
        var query = _context.OnlineBookings.AsQueryable();
        if (status.HasValue)
            query = query.Where(b => b.Status == status.Value);

        return await query.OrderByDescending(b => b.CreatedAt).ToListAsync();
    }

    /// <summary>
    /// Lấy chi tiết một đơn đặt xe theo mã Id
    /// </summary>
    public async Task<OnlineBooking?> GetByIdAsync(string id)
    {
        return await _context.OnlineBookings.FirstOrDefaultAsync(b => b.Id == id);
    }

    /// <summary>
    /// Xử lý đơn đặt xe từ khách hàng:
    /// - Kiểm tra xe tồn tại & lịch trống (tránh đặt trùng)
    /// - Tính toán số giờ/ngày thuê, tiền thuê dự kiến, cọc giữ chỗ 20%
    /// - Khóa tạm giữ xe trong 10 phút chờ thanh toán QR Code
    /// </summary>
    public async Task<OnlineBooking> CreateAsync(CreateBookingRequest request)
    {
        // Dùng chính sách từ máy chủ, không tin tỷ lệ do trình duyệt gửi.
        if (!request.PolicyAccepted)
            throw new ArgumentException("Vui lòng đồng ý chính sách đặt và nhận xe.");
        var policy = await _context.PickupPolicies.AsNoTracking().SingleAsync(p => p.Id == 1);
        if (policy.Version != request.PolicyVersion)
            throw new InvalidOperationException("Chính sách đã thay đổi. Vui lòng tải lại và xác nhận.");
        var startUtc = EnsureUtc(request.StartDate);
        var endUtc = EnsureUtc(request.EndDate);
        if (endUtc <= startUtc)
            throw new ArgumentException("Thời điểm trả xe phải sau thời điểm nhận xe.");

        var vehicle = await _context.Vehicles.FirstOrDefaultAsync(v => v.Id == request.VehicleId)
            ?? throw new ArgumentException("Xe không tồn tại");

        // Kiểm tra tính khả dụng của xe trước khi tạo đơn giữ chỗ
        var avail = await _vehicleService.CheckAvailabilityAsync(request.VehicleId, startUtc, endUtc);
        if (!avail.Available)
            throw new InvalidOperationException(avail.ConflictReason ?? "Xe đã có lịch đặt trong khoảng thời gian này.");

        // Báo giá đặt xe trực tuyến theo cùng quy tắc với hợp đồng tại quầy.
        var (units, rate) = RentalPricing.Quote(endUtc - startUtc, request.PricingType, vehicle.DailyPrice);

        var rentalFee = units * rate;
        var totalAmount = rentalFee + Math.Max(0, request.DeliveryFee);
        var depositReq = Math.Round(totalAmount * 0.20m); // Cọc online 20% để xác nhận giữ xe
        var securityDeposit = vehicle.Type == VehicleType.Car ? 5000000m : 1000000m; // Tiền cọc tài sản lúc nhận xe

        var booking = new OnlineBooking
        {
            Id = $"BK-{DateTime.UtcNow:yyyy}-{Guid.NewGuid().ToString("N")[..6].ToUpperInvariant()}",
            VehicleId = request.VehicleId,
            CustomerName = request.CustomerName.Trim(),
            CustomerPhone = request.CustomerPhone.Trim(),
            CustomerEmail = request.CustomerEmail?.Trim(),
            PickupLocation = request.PickupLocation.Trim(),
            StartDate = startUtc,
            EndDate = endUtc,
            PricingType = request.PricingType,
            Units = units,
            Rate = rate,
            RentalFee = rentalFee,
            DeliveryFee = Math.Max(0, request.DeliveryFee),
            TotalEstimatedAmount = totalAmount,
            PolicySnapshot = System.Text.Json.JsonSerializer.Serialize(policy),
            PolicyAcceptedAt = DateTime.UtcNow,
            BookingDepositRequired = depositReq,
            BookingDepositPaid = 0,
            RemainingAmountDue = totalAmount - depositReq,
            SecurityDepositOnPickup = securityDeposit,
            Status = BookingStatus.PendingPayment,
            CreatedAt = DateTime.UtcNow,
            ExpiresAt = DateTime.UtcNow.AddMinutes(10), // Giữ chỗ trong 10 phút
            Notes = request.Notes?.Trim()
        };

        _context.OnlineBookings.Add(booking);
        await _context.SaveChangesAsync();
        return booking;
    }

    /// <summary>
    /// Tra cứu lịch sử đặt xe theo số điện thoại khách hàng
    /// </summary>
    public async Task<List<OnlineBooking>> LookupByPhoneAsync(string phone)
    {
        return await _context.OnlineBookings
            .Where(b => b.CustomerPhone.Contains(phone))
            .OrderByDescending(b => b.CreatedAt)
            .ToListAsync();
    }

    /// <summary>
    /// Xác nhận đơn đã thanh toán tiền giữ chỗ thành công (Chuyển trạng thái sang Confirmed)
    /// </summary>
    public async Task<OnlineBooking> ConfirmPaymentAsync(string bookingId)
    {
        var booking = await _context.OnlineBookings.FirstOrDefaultAsync(b => b.Id == bookingId)
            ?? throw new KeyNotFoundException("Đơn đặt xe không tồn tại");

        if (booking.Status is not (BookingStatus.PendingPayment or BookingStatus.VerifyingPayment))
            throw new ArgumentException("Trạng thái đơn không cho phép xác nhận thanh toán.");
        if (booking.ExpiresAt <= DateTime.UtcNow)
        {
            // Khi hết thời gian giữ chỗ phải kiểm tra lại trước khi nhận tiền.
            var available = await _vehicleService.CheckAvailabilityAsync(booking.VehicleId,
                booking.StartDate, booking.EndDate, excludeBookingId: booking.Id);
            if (!available.Available || booking.EndDate <= DateTime.UtcNow)
                throw new ArgumentException("Đã hết hạn giữ chỗ và xe không còn khả dụng.");
        }

        booking.Status = BookingStatus.Confirmed;
        booking.BookingDepositPaid = booking.BookingDepositRequired;
        booking.VerifiedAt = DateTime.UtcNow;

        await _context.SaveChangesAsync();
        return booking;
    }

    /// <summary>
    /// Hủy đơn đặt xe trực tuyến:
    /// - Từ chối nếu đơn đã chuyển đổi sang hợp đồng chính thức hoặc đã hủy/hoàn tiền trước đó
    /// - Nếu khách đã thanh toán tiền cọc giữ chỗ -> chuyển sang RefundPending (Chờ hoàn cọc), ngược lại -> Cancelled
    /// </summary>
    public async Task<OnlineBooking> CancelAsync(string bookingId, string? reason, string? performedBy = null)
    {
        var booking = await _context.OnlineBookings.FirstOrDefaultAsync(b => b.Id == bookingId)
            ?? throw new KeyNotFoundException("Không tìm thấy đơn đặt xe cần hủy.");

        if (!string.IsNullOrWhiteSpace(booking.ContractId))
        {
            throw new InvalidOperationException($"Đơn đặt này đã được chuyển thành hợp đồng {booking.ContractId}. Vui lòng thực hiện hủy tại mục Hợp đồng.");
        }

        if (booking.Status is BookingStatus.Cancelled or BookingStatus.Refunded or BookingStatus.RefundPending)
        {
            throw new ArgumentException("Đơn đặt xe này đã được hủy hoặc đang trong tiến trình hoàn cọc.");
        }

        booking.ApplyCancellation(DateTime.UtcNow);

        var actor = string.IsNullOrWhiteSpace(performedBy) ? "Hệ thống" : performedBy.Trim();
        var reasonText = string.IsNullOrWhiteSpace(reason) ? "Khách yêu cầu hủy" : reason.Trim();
        var cancelLog = $"[Hủy đơn lúc {DateTime.UtcNow:dd/MM/yyyy HH:mm} UTC bởi {actor} - Lý do: {reasonText}]";
        booking.Notes = string.IsNullOrWhiteSpace(booking.Notes) ? cancelLog : $"{booking.Notes}\n{cancelLog}";

        await _context.SaveChangesAsync();
        return booking;
    }

    /// <summary>
    /// Chuyển đổi một đơn đặt xe trực tuyến thành Hợp đồng thuê xe chính thức:
    /// - Tự động đối chiếu / khởi tạo hồ sơ khách hàng theo số điện thoại
    /// - Chuyển toàn bộ tiền thuê, phí giao xe, tiền cọc online đã đóng sang Hợp đồng mới
    /// - Liên kết hai chiều (booking.ContractId = contract.Id) trong một giao dịch lưu duy nhất
    /// </summary>
    public async Task<ConvertBookingResult> ConvertToContractAsync(
        string bookingId,
        ConvertBookingToContractRequest request,
        string? performedBy = null)
    {
        var booking = await _context.OnlineBookings.FirstOrDefaultAsync(b => b.Id == bookingId)
            ?? throw new KeyNotFoundException("Không tìm thấy đơn đặt xe.");

        if (!string.IsNullOrWhiteSpace(booking.ContractId))
        {
            throw new InvalidOperationException($"Đơn đặt xe này đã được chuyển đổi thành hợp đồng {booking.ContractId}.");
        }

        if (booking.Status != BookingStatus.Confirmed && booking.PolicyAcceptedAt != null)
            throw new ArgumentException("Phải xác nhận đã nhận cọc trước khi lập hợp đồng.");

        if (booking.Status is BookingStatus.Cancelled or BookingStatus.Expired or BookingStatus.RefundPending or BookingStatus.Refunded)
        {
            throw new ArgumentException("Không thể chuyển đổi đơn đặt xe đã hủy, hết hạn hoặc đang hoàn tiền.");
        }

        if (request.Discount < 0 || request.AdditionalAmountPaid < 0)
        {
            throw new ArgumentException("Số tiền giảm giá hoặc thanh toán thêm không được âm.");
        }

        var vehicle = await _context.Vehicles.FirstOrDefaultAsync(v => v.Id == booking.VehicleId)
            ?? throw new KeyNotFoundException("Phương tiện trong đơn đặt không còn tồn tại.");

        // Kiểm tra trùng lịch với các hợp đồng hoặc đơn đặt khác (bỏ qua chính đơn đặt này)
        var avail = await _vehicleService.CheckAvailabilityAsync(
            booking.VehicleId,
            booking.StartDate,
            booking.EndDate,
            excludeBookingId: booking.Id);
        if (!avail.Available)
        {
            throw new InvalidOperationException(avail.ConflictReason ?? "Xe đã phát sinh trùng lịch, không thể lập hợp đồng.");
        }

        // Tìm hồ sơ khách hàng theo SĐT chuẩn hóa; nếu chưa có thì tự động tạo mới
        var normPhone = NormalizePhone(booking.CustomerPhone);
        var customers = await _context.Customers.ToListAsync();
        var customer = !string.IsNullOrEmpty(normPhone)
            ? customers.FirstOrDefault(c => NormalizePhone(c.Phone) == normPhone)
            : null;

        if (customer == null)
        {
            customer = new Customer
            {
                Id = $"CUST-{Guid.NewGuid().ToString("N")[..6].ToUpperInvariant()}",
                FullName = booking.CustomerName,
                Phone = booking.CustomerPhone,
                IdentityNumber = (request.IdentityNumber ?? string.Empty).Trim(),
                DriverLicense = (request.DriverLicense ?? string.Empty).Trim(),
                Address = !string.IsNullOrWhiteSpace(request.CustomerAddress)
                    ? request.CustomerAddress.Trim()
                    : booking.PickupLocation,
                City = "Nha Trang",
                Rating = 5,
                RentalCount = 0,
                Notes = $"Tạo tự động từ đơn đặt online {booking.Id}"
            };
            _context.Customers.Add(customer);
        }
        else
        {
            // Bổ sung thông tin giấy tờ nếu khách cũ chưa cập nhật
            if (!string.IsNullOrWhiteSpace(request.IdentityNumber))
                customer.IdentityNumber = request.IdentityNumber.Trim();
            if (!string.IsNullOrWhiteSpace(request.DriverLicense))
                customer.DriverLicense = request.DriverLicense.Trim();
            if (!string.IsNullOrWhiteSpace(request.CustomerAddress))
                customer.Address = request.CustomerAddress.Trim();
        }

        var securityDeposit = request.Deposit.HasValue && request.Deposit.Value > 0
            ? request.Deposit.Value
            : (booking.SecurityDepositOnPickup > 0
                ? booking.SecurityDepositOnPickup
                : (vehicle.Type == VehicleType.Car ? 5000000m : 1000000m));

        var totalServiceFee = Math.Max(0, booking.RentalFee + booking.DeliveryFee - request.Discount);
        var amountPaid = booking.BookingDepositPaid + request.AdditionalAmountPaid;

        var combinedNote = $"Chuyển đổi từ đơn đặt online {booking.Id} (Nhận xe tại: {booking.PickupLocation})";
        if (!string.IsNullOrWhiteSpace(request.Note))
            combinedNote += $" | {request.Note.Trim()}";
        else if (!string.IsNullOrWhiteSpace(booking.Notes))
            combinedNote += $" | Ghi chú khách: {booking.Notes.Trim()}";

        var contract = new RentalContract
        {
            Id = $"HD-{DateTime.UtcNow:yyyy}-{Guid.NewGuid().ToString("N")[..6].ToUpperInvariant()}",
            VehicleId = booking.VehicleId,
            CustomerId = customer.Id,
            PricingType = booking.PricingType,
            Status = ContractStatus.Confirmed,
            StartDate = EnsureUtc(booking.StartDate),
            EndDate = EnsureUtc(booking.EndDate),
            Rate = booking.Rate,
            Units = booking.Units,
            BaseRentalFee = booking.RentalFee,
            Deposit = securityDeposit,
            Discount = request.Discount,
            ExtensionMinutes = booking.ExtensionMinutes,
            PickupLocation = booking.PickupLocation,
            DeliveryFee = booking.DeliveryFee,
            SurchargesTotal = booking.DeliveryFee,
            TotalServiceFee = totalServiceFee,
            AmountPaid = amountPaid,
            Note = combinedNote,
            CreatedAt = DateTime.UtcNow,
            CreatedBy = string.IsNullOrWhiteSpace(performedBy) ? "Hệ thống" : performedBy.Trim()
        };

        // Trả đúng mốc đã thỏa thuận ngay sau khi chuyển đơn thành hợp đồng.
        contract.SetPickupDeadlines(booking.PickupPolicy ??
            await _context.PickupPolicies.AsNoTracking().SingleAsync(p => p.Id == 1));
        _context.RentalContracts.Add(contract);

        // Gắn mã hợp đồng ngược lại vào đơn đặt online và chốt trạng thái Confirmed
        booking.ContractId = contract.Id;
        booking.Status = BookingStatus.Confirmed;
        booking.VerifiedAt ??= DateTime.UtcNow;

        await _context.SaveChangesAsync();

        return new ConvertBookingResult
        {
            Booking = booking,
            Contract = contract
        };
    }

    // Chuẩn hóa số điện thoại chỉ giữ lại các chữ số
    private static string NormalizePhone(string? phone)
    {
        if (string.IsNullOrWhiteSpace(phone)) return string.Empty;
        return new string(phone.Where(char.IsDigit).ToArray());
    }

    // Chuẩn hóa DateTime sang UTC để tương thích PostgreSQL timestamptz
    private static DateTime EnsureUtc(DateTime dt) => dt.Kind switch
    {
        DateTimeKind.Utc => dt,
        DateTimeKind.Local => dt.ToUniversalTime(),
        _ => DateTime.SpecifyKind(dt, DateTimeKind.Utc)
    };
}
