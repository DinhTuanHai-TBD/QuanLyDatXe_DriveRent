using DriveRent.Application.DTOs;
using DriveRent.Application.Interfaces;
using DriveRent.Application.Services;
using DriveRent.Domain.Enums;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System.Text.RegularExpressions;

namespace DriveRent.WebApi.Controllers;

/// <summary>
/// Controller quản lý quy trình bảo trì, bảo dưỡng xe (Thay dầu, đăng kiểm, sửa chữa sự cố).
/// Yêu cầu xác thực JWT và phân quyền nội bộ (Admin, Staff, Technician).
/// Tuyến đường: /api/maintenance
/// </summary>
[ApiController]
[Route("api/[controller]")]
[Authorize(Roles = "Admin,Staff,Technician")]
public class MaintenanceController : ControllerBase
{
    private readonly IMaintenanceService _maintenanceService;

    // Khởi tạo Controller với dịch vụ bảo dưỡng được tiêm phụ thuộc
    public MaintenanceController(IMaintenanceService maintenanceService)
    {
        _maintenanceService = maintenanceService;
    }

    /// <summary>
    /// Lấy danh sách phiếu bảo dưỡng, hỗ trợ lọc theo trạng thái (Chỉ Admin, Staff, Technician)
    /// Phương thức: GET /api/maintenance?status=Upcoming
    /// </summary>
    [HttpGet]
    public async Task<IActionResult> GetAll([FromQuery] MaintenanceStatus? status)
    {
        var tasks = await _maintenanceService.GetAllAsync(status);
        return Ok(tasks);
    }

    /// <summary>
    /// Lập lịch bảo dưỡng mới cho một xe (Admin, Staff hoặc Kỹ thuật viên)
    /// Phương thức: POST /api/maintenance
    /// </summary>
    [HttpPost]
    public async Task<IActionResult> Create([FromBody] CreateMaintenanceRequest request)
    {
        var task = await _maintenanceService.CreateAsync(request);
        return Ok(task);
    }

    /// <summary>
    /// Bắt đầu thực hiện công việc bảo dưỡng (Chỉ Admin hoặc Kỹ thuật viên)
    /// Phương thức: PUT /api/maintenance/{id}/start
    /// </summary>
    [HttpPut("{id}/start")]
    [Authorize(Roles = "Admin,Technician")]
    public async Task<IActionResult> Start(string id)
    {
        var task = await _maintenanceService.StartAsync(id);
        return Ok(task);
    }

    /// <summary>
    /// Hoàn thành công việc bảo dưỡng và đưa xe trở lại trạng thái sẵn sàng (Chỉ Admin hoặc Kỹ thuật viên)
    /// Phương thức: PUT /api/maintenance/{id}/complete
    /// </summary>
    [HttpPut("{id}/complete")]
    [Authorize(Roles = "Admin,Technician")]
    public async Task<IActionResult> Complete(string id, [FromBody] CompleteMaintenanceRequest request)
    {
        var task = await _maintenanceService.CompleteAsync(id, request);
        return Ok(task);
    }
}

/// <summary>
/// Controller quản lý đơn đặt xe trực tuyến từ trang website khách hàng.
/// Cho phép khách tạo đơn và tra cứu công khai, đồng thời bảo vệ thao tác quản trị, hủy đơn, xác nhận cọc và chuyển đổi sang hợp đồng bằng RBAC.
/// Tuyến đường: /api/bookings
/// </summary>
[ApiController]
[Route("api/[controller]")]
public class BookingsController : ControllerBase
{
    private readonly IBookingService _bookingService;
    private readonly IApplicationDbContext _context;

    // Khởi tạo Controller với dịch vụ đặt xe trực tuyến và DbContext
    public BookingsController(IBookingService bookingService, IApplicationDbContext context)
    {
        _bookingService = bookingService;
        _context = context;
    }

    /// <summary>
    /// Lấy toàn bộ danh sách đơn đặt xe trực tuyến từ website (Chỉ Admin hoặc Nhân viên Staff)
    /// Phương thức: GET /api/bookings
    /// </summary>
    [HttpGet]
    [Authorize(Roles = "Admin,Staff")]
    public async Task<IActionResult> GetAll([FromQuery] BookingStatus? status)
    {
        var bookings = await _bookingService.GetAllAsync(status);
        return Ok(bookings);
    }

    /// <summary>
    /// Lấy danh sách đơn đặt xe trực tuyến của chính tài khoản khách hàng đang đăng nhập (khớp số điện thoại trong JWT).
    /// Phương thức: GET /api/bookings/my
    /// </summary>
    [HttpGet("my")]
    [Authorize(Roles = "Customer")]
    [ResponseCache(NoStore = true, Location = ResponseCacheLocation.None)]
    public async Task<IActionResult> GetMyBookings()
    {
        var phoneDigits = NormalizePhone(User.FindFirst("phone")?.Value);
        if (string.IsNullOrWhiteSpace(phoneDigits))
        {
            return Ok(Array.Empty<object>());
        }

        // Lọc ngay tại PostgreSQL theo toàn bộ dãy số trong JWT, cho phép dấu cách và dấu phân cách.
        var phonePattern = @"^\D*" + string.Join(@"\D*", phoneDigits.ToCharArray()) + @"\D*$";
        var myBookings = await _context.OnlineBookings.AsNoTracking()
            .Where(b => Regex.IsMatch(b.CustomerPhone, phonePattern))
            .OrderByDescending(b => b.CreatedAt)
            .ToListAsync(HttpContext.RequestAborted);

        // Phản ánh thời hạn giữ chỗ khi đọc, không ghi đè trạng thái thanh toán trong CSDL.
        var now = DateTime.UtcNow;
        if (myBookings.Count == 0) return Ok(myBookings);
        var current = await _context.PickupPolicies.AsNoTracking().SingleAsync(p => p.Id == 1, HttpContext.RequestAborted);
        foreach (var booking in myBookings)
        {
            // Ưu tiên chính sách khách đã xác nhận, kể cả khi cửa hàng đổi cấu hình.
            var policy = booking.PickupPolicy ?? current;
            var due = booking.StartDate.AddMinutes(booking.ExtensionMinutes);
            booking.WarningAt = due.AddMinutes(policy.WarningMinutes);
            booking.NoShowAt = due.AddMinutes(policy.NoShowMinutes);
            if (booking.Status == BookingStatus.PendingPayment && booking.ExpiresAt <= now)
                booking.Status = BookingStatus.Expired;
        }

        return Ok(myBookings);
    }

    /// <summary>
    /// Tiếp nhận đơn đặt xe trực tuyến mới gửi từ biểu mẫu của khách hàng (Công khai, có kiểm tra trùng lịch xe)
    /// Phương thức: POST /api/bookings
    /// </summary>
    [HttpPost]
    [AllowAnonymous]
    public async Task<IActionResult> Create([FromBody] CreateBookingRequest request)
    {
        try
        {
            var booking = await _bookingService.CreateAsync(request);
            return Ok(booking);
        }
        catch (InvalidOperationException ex)
        {
            return Conflict(new { message = ex.Message });
        }
        catch (ArgumentException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }

    /// <summary>
    /// Tra cứu lịch sử và trạng thái đặt xe của khách hàng theo số điện thoại (Công khai)
    /// Phương thức: GET /api/bookings/lookup?phone=0905123456
    /// </summary>
    [HttpGet("lookup")]
    [AllowAnonymous]
    public async Task<IActionResult> Lookup([FromQuery] string phone)
    {
        if (string.IsNullOrWhiteSpace(phone)) return BadRequest(new { message = "Vui lòng nhập số điện thoại" });
        var bookings = await _bookingService.LookupByPhoneAsync(phone);
        return Ok(bookings);
    }

    /// <summary>
    /// Khách thông báo đã chuyển khoản cho đơn đang trong hạn.
    /// </summary>
    [HttpPut("{id}/notify-payment")]
    [AllowAnonymous]
    public async Task<IActionResult> NotifyPayment(string id, [FromBody] PaymentNotice request)
    {
        // Thông báo của khách không phải chứng từ xác nhận đã thu tiền.
        var booking = await _bookingService.GetByIdAsync(id);
        var phone = NormalizePhone(request.CustomerPhone);
        if (booking == null || phone.Length == 0 || NormalizePhone(booking.CustomerPhone) != phone)
            return NotFound(new { message = "Không tìm thấy đơn phù hợp." });
        if (booking.Status != BookingStatus.PendingPayment || booking.ExpiresAt <= DateTime.UtcNow)
            return Conflict(new { message = "Đơn đã hết hạn hoặc đã được xử lý." });
        booking.PaymentNotifiedAt = DateTime.UtcNow;
        booking.Status = BookingStatus.VerifyingPayment;
        await _context.SaveChangesAsync();
        return Ok(booking);
    }

    public record PaymentNotice(string CustomerPhone);

    /// <summary>Nhân viên đối soát và xác nhận tiền cọc thực thu.</summary>
    [HttpPut("{id}/confirm-payment")]
    [Authorize(Roles = "Admin,Staff")]
    public async Task<IActionResult> ConfirmPayment(string id)
    {
        try
        {
            var booking = await _bookingService.ConfirmPaymentAsync(id);
            return Ok(booking);
        }
        catch (KeyNotFoundException ex)
        {
            return NotFound(new { message = ex.Message });
        }
        catch (ArgumentException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }

    /// <summary>
    /// Hủy đơn đặt xe trực tuyến:
    /// - Admin / Staff hủy được mọi đơn; Khách hàng thành viên chỉ được hủy đơn khớp số điện thoại của chính mình.
    /// - Tự động chuyển sang RefundPending nếu đã đóng cọc, hoặc Cancelled nếu chưa đóng cọc.
    /// Phương thức: PUT /api/bookings/{id}/cancel
    /// </summary>
    [HttpPut("{id}/cancel")]
    [Authorize(Roles = "Admin,Staff,Customer")]
    public async Task<IActionResult> Cancel(string id, [FromBody] CancelBookingRequest? request)
    {
        var existing = await _bookingService.GetByIdAsync(id);
        if (existing == null)
            return NotFound(new { message = "Không tìm thấy đơn đặt xe cần hủy." });

        // Nếu người gọi là Customer thì phải khớp số điện thoại trong JWT với số điện thoại trên đơn đặt
        if (User.IsInRole(nameof(UserRole.Customer)))
        {
            var userPhone = NormalizePhone(User.FindFirst("phone")?.Value);
            var bookingPhone = NormalizePhone(existing.CustomerPhone);
            if (string.IsNullOrEmpty(userPhone) || userPhone != bookingPhone)
            {
                return StatusCode(StatusCodes.Status403Forbidden, new
                {
                    message = "Bạn chỉ có quyền hủy đơn đặt xe của chính mình."
                });
            }
        }

        try
        {
            var actor = User.FindFirst("full_name")?.Value ?? User.Identity?.Name ?? "Người dùng";
            var cancelled = await _bookingService.CancelAsync(id, request?.Reason, actor);
            return Ok(cancelled);
        }
        catch (KeyNotFoundException ex)
        {
            return NotFound(new { message = ex.Message });
        }
        catch (InvalidOperationException ex)
        {
            return Conflict(new { message = ex.Message });
        }
        catch (ArgumentException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }

    /// <summary>
    /// Chuyển đổi nhanh một đơn đặt xe trực tuyến thành Hợp đồng thuê xe chính thức chỉ với 1 thao tác (Chỉ Admin hoặc Staff).
    /// Tự động đồng bộ hồ sơ khách hàng, tiền cọc online đã đóng và liên kết mã hợp đồng vào đơn đặt.
    /// Phương thức: POST /api/bookings/{id}/convert-to-contract
    /// </summary>
    [HttpPost("{id}/convert-to-contract")]
    [Authorize(Roles = "Admin,Staff")]
    public async Task<IActionResult> ConvertToContract(string id, [FromBody] ConvertBookingToContractRequest? request)
    {
        try
        {
            var actor = User.FindFirst("full_name")?.Value ?? User.Identity?.Name ?? "Nhân viên";
            var result = await _bookingService.ConvertToContractAsync(id, request ?? new ConvertBookingToContractRequest(), actor);
            return StatusCode(StatusCodes.Status201Created, result);
        }
        catch (KeyNotFoundException ex)
        {
            return NotFound(new { message = ex.Message });
        }
        catch (InvalidOperationException ex)
        {
            return Conflict(new { message = ex.Message });
        }
        catch (ArgumentException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }

    // Chuẩn hóa số điện thoại chỉ giữ lại các chữ số
    private static string NormalizePhone(string? phone)
    {
        if (string.IsNullOrWhiteSpace(phone)) return string.Empty;
        return new string(phone.Where(char.IsDigit).ToArray());
    }
}

/// <summary>
/// Controller cung cấp số liệu thống kê tổng quan (Dashboard Summary) cho trang quản trị hệ thống.
/// Bảo vệ dữ liệu doanh thu & tiền cọc bằng phân quyền RBAC (Chỉ Admin hoặc Nhân viên Staff).
/// Tuyến đường: /api/dashboard
/// </summary>
[ApiController]
[Route("api/[controller]")]
[Authorize(Roles = "Admin,Staff")]
public class DashboardController : ControllerBase
{
    private readonly IApplicationDbContext _context;

    // Khởi tạo Controller với DbContext được tiêm phụ thuộc
    public DashboardController(IApplicationDbContext context)
    {
        _context = context;
    }

    /// <summary>
    /// Lấy số liệu KPI tổng quan của hệ thống trong thời gian thực:
    /// Số lượng xe theo trạng thái, doanh thu, tiền cọc đang giữ, số xe cần bảo dưỡng, số lượt giao/nhận xe trong ngày.
    /// Phương thức: GET /api/dashboard/summary
    /// </summary>
    [HttpGet("summary")]
    public async Task<IActionResult> GetSummary()
    {
        // 1. Thống kê số lượng xe theo các trạng thái
        var totalVehicles = await _context.Vehicles.CountAsync();
        var availableVehicles = await _context.Vehicles.CountAsync(v => v.Status == VehicleStatus.Available);
        var rentedVehicles = await _context.Vehicles.CountAsync(v => v.Status == VehicleStatus.Rented);
        var maintenanceVehicles = await _context.Vehicles.CountAsync(v => v.Status == VehicleStatus.Maintenance);

        // 2. Lấy danh sách hợp đồng hoạt động (không tính các hợp đồng đã hủy)
        var activeContracts = await _context.RentalContracts
            .Where(c => c.Status != ContractStatus.Cancelled)
            .ToListAsync();

        // 3. Tính tổng doanh thu dịch vụ (ưu tiên số tiền sau quyết toán thanh lý nếu có)
        var totalRevenue = activeContracts.Sum(c => c.FinalSettlement != null ? c.FinalSettlement.TotalServiceFee : c.TotalServiceFee);

        // 4. Tính tổng tiền đặt cọc tài sản đang được giữ an toàn (cho các hợp đồng đã xác nhận, đang thuê, hoặc chờ quyết toán)
        var depositsHeld = activeContracts
            .Where(c => c.Status == ContractStatus.Confirmed || c.Status == ContractStatus.Rented || c.Status == ContractStatus.PendingSettlement)
            .Sum(c => c.Deposit);

        // 5. Đếm số lượng xe cần bảo dưỡng khẩn cấp (quá hạn hoặc đang thực hiện)
        var urgentMaintenanceCount = await _context.MaintenanceTasks
            .CountAsync(m => m.Status == MaintenanceStatus.Overdue || m.Status == MaintenanceStatus.InProgress);

        // 6. Tính toán động số lượt giao xe và nhận xe trong ngày hôm nay dựa trên ngày thực tế (UTC)
        var today = DateTime.UtcNow.Date;
        var todayPickupsCount = activeContracts.Count(c => c.StartDate.Date == today && (c.Status == ContractStatus.Confirmed || c.Status == ContractStatus.Draft));
        var todayReturnsCount = activeContracts.Count(c => c.EndDate.Date == today && c.Status == ContractStatus.Rented);

        // 7. Tổng hợp gói DTO thống kê trả về cho Frontend
        var summary = new DashboardSummaryDto
        {
            TotalVehicles = totalVehicles,
            AvailableVehicles = availableVehicles,
            RentedVehicles = rentedVehicles,
            MaintenanceVehicles = maintenanceVehicles,
            TotalRevenue = totalRevenue,
            DepositsHeld = depositsHeld,
            UrgentMaintenanceCount = urgentMaintenanceCount,
            TodayPickupsCount = todayPickupsCount,
            TodayReturnsCount = todayReturnsCount
        };

        return Ok(summary);
    }
}
