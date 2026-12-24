using System.Security.Claims;
using System.Text.RegularExpressions;
using DriveRent.Application.DTOs;
using DriveRent.Application.Interfaces;
using DriveRent.Application.Services;
using DriveRent.Domain.Enums;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace DriveRent.WebApi.Controllers;

/// <summary>
/// Controller điều khiển toàn bộ quy trình vòng đời của Hợp đồng thuê xe:
/// Tạo hợp đồng -> Gia hạn / Hủy -> Bàn giao xe (Handover) -> Nhận trả xe (Return) -> Quyết toán thanh lý (Settle)
/// Tất cả endpoint đều yêu cầu xác thực JWT và phân quyền theo vai trò (RBAC).
/// Tuyến đường: /api/contracts
/// </summary>
[ApiController]
[Route("api/[controller]")]
[Authorize]
public class ContractsController : ControllerBase
{
    private readonly IContractService _contractService;
    private readonly IApplicationDbContext _context;

    // Khởi tạo Controller với dịch vụ quản lý hợp đồng và DbContext để tra cứu hợp đồng cá nhân
    public ContractsController(IContractService contractService, IApplicationDbContext context)
    {
        _contractService = contractService;
        _context = context;
    }

    /// <summary>
    /// Lấy danh sách hợp đồng thuê xe (Chỉ nội bộ: Admin, Staff, Technician)
    /// Phương thức: GET /api/contracts?status=Rented
    /// </summary>
    [HttpGet]
    [Authorize(Roles = "Admin,Staff,Technician")]
    public async Task<IActionResult> GetAll([FromQuery] ContractStatus? status)
    {
        var contracts = await _contractService.GetAllAsync(status);
        return Ok(contracts);
    }

    /// <summary>Lấy thông tin hợp đồng cần cho lịch sử của khách, không trả hồ sơ và ghi chú nội bộ.</summary>
    [HttpGet("my/history")]
    [Authorize(Roles = "Customer")]
    [ResponseCache(NoStore = true, Location = ResponseCacheLocation.None)]
    public async Task<IActionResult> GetContractHistory(CancellationToken cancellationToken)
    {
        // Đối chiếu tài khoản hiện tại để phiên cũ không đọc được dữ liệu khi đổi số.
        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier);
        var phone = NormalizePhone(User.FindFirstValue("phone"));
        if (string.IsNullOrEmpty(userId) || phone.Length == 0) return Forbid();
        var currentPhone = await _context.Users.AsNoTracking()
            .Where(u => u.Id == userId && u.Role == UserRole.Customer)
            .Select(u => u.Phone).SingleOrDefaultAsync(cancellationToken);
        if (NormalizePhone(currentPhone) != phone) return Forbid();

        // Bao gồm hồ sơ cũ do cửa hàng lập trước khi khách đăng ký, chỉ khớp toàn bộ số.
        var pattern = @"^\D*" + string.Join(@"\D*", phone.ToCharArray()) + @"\D*$";
        var history = await (
            from contract in _context.RentalContracts.AsNoTracking()
            join customer in _context.Customers on contract.CustomerId equals customer.Id
            where Regex.IsMatch(customer.Phone, pattern)
            join vehicle in _context.Vehicles on contract.VehicleId equals vehicle.Id into vehicles
            from vehicle in vehicles.DefaultIfEmpty()
            join b in _context.OnlineBookings on contract.Id equals b.ContractId into linked
            from booking in linked.DefaultIfEmpty()
            orderby contract.CreatedAt descending
            select new
            {
                Snapshot = booking == null ? null : booking.PolicySnapshot,
                contract.ExtensionMinutes, contract.CancelledAt,
                HandedOverAt = contract.HandoverRecord == null ? (DateTime?)null : contract.HandoverRecord!.ActualTime,
                ReturnedAt = contract.ReturnRecord == null ? (DateTime?)null : contract.ReturnRecord!.ActualTime,
                SettledAt = contract.FinalSettlement == null ? (DateTime?)null : contract.FinalSettlement!.SettledAt,
                contract.Id, contract.VehicleId,
                VehicleName = vehicle == null ? null : vehicle.Name,
                PlateNumber = vehicle == null ? null : vehicle.PlateNumber,
                Image = vehicle == null ? null : vehicle.Image,
                contract.PricingType, contract.Status, contract.StartDate, contract.EndDate,
                contract.Units, contract.Rate, contract.Deposit,
                contract.PickupLocation, contract.ReturnLocation, contract.CreatedAt, contract.NoShow,
                // Khi đã quyết toán, hiển thị tổng thực tế thay cho báo giá ban đầu.
                TotalServiceFee = contract.FinalSettlement == null
                    ? contract.TotalServiceFee : contract.FinalSettlement!.TotalServiceFee
            }).ToListAsync(cancellationToken);
        if (history.Count == 0) return Ok(Array.Empty<object>());
        var current = await _context.PickupPolicies.AsNoTracking().SingleAsync(p => p.Id == 1, cancellationToken);
        // Dùng cùng mốc với danh sách chờ của nhân viên. Không tự chuyển trạng thái bàn giao.
        return Ok(history.Select(h =>
        {
            var policy = h.Snapshot == null ? current :
                System.Text.Json.JsonSerializer.Deserialize<DriveRent.Domain.Entities.PickupPolicy>(h.Snapshot) ?? current;
            var due = h.StartDate.AddMinutes(h.ExtensionMinutes);
            return new
            {
                h.Id, h.VehicleId, h.VehicleName, h.PlateNumber, h.Image, h.PricingType, h.Status,
                h.StartDate, h.EndDate, h.Units, h.Rate, h.Deposit, h.PickupLocation, h.ReturnLocation,
                h.CreatedAt, h.NoShow, h.TotalServiceFee, h.ExtensionMinutes, h.CancelledAt,
                h.HandedOverAt, h.ReturnedAt, h.SettledAt,
                WarningAt = due.AddMinutes(policy.WarningMinutes),
                NoShowAt = due.AddMinutes(policy.NoShowMinutes)
            };
        }));
    }

    /// <summary>
    /// Lấy danh sách hợp đồng thuê xe của chính khách hàng đang đăng nhập (dựa theo customer_id hoặc SĐT trong JWT).
    /// Phương thức: GET /api/contracts/my
    /// </summary>
    [HttpGet("my")]
    [Authorize]
    public async Task<IActionResult> GetMyContracts()
    {
        var customerId = User.FindFirst("customer_id")?.Value;

        // Nếu token chưa gắn customer_id, đối chiếu theo số điện thoại trong claim
        if (string.IsNullOrWhiteSpace(customerId))
        {
            var phoneDigits = NormalizePhone(User.FindFirst("phone")?.Value);
            if (!string.IsNullOrEmpty(phoneDigits))
            {
                var customers = await _context.Customers.ToListAsync();
                customerId = customers.FirstOrDefault(c => NormalizePhone(c.Phone) == phoneDigits)?.Id;
            }
        }

        if (string.IsNullOrWhiteSpace(customerId))
        {
            return Ok(Array.Empty<object>());
        }

        var myContracts = await _context.RentalContracts
            .Where(c => c.CustomerId == customerId)
            .OrderByDescending(c => c.CreatedAt)
            .ToListAsync();

        return Ok(myContracts);
    }

    /// <summary>
    /// Lấy chi tiết thông tin một hợp đồng theo mã hợp đồng (Nội bộ xem mọi hợp đồng; Khách hàng chỉ xem hợp đồng của mình)
    /// Phương thức: GET /api/contracts/{id}
    /// </summary>
    [HttpGet("{id}")]
    [Authorize]
    public async Task<IActionResult> GetById(string id)
    {
        var contract = await _contractService.GetByIdAsync(id);
        if (contract == null) return NotFound(new { message = "Không tìm thấy hợp đồng" });

        // Nếu là khách hàng, chỉ cho phép xem hợp đồng gắn với chính mã khách hàng của họ
        if (User.IsInRole(nameof(UserRole.Customer)))
        {
            var customerId = User.FindFirst("customer_id")?.Value;
            if (string.IsNullOrWhiteSpace(customerId) || !string.Equals(contract.CustomerId, customerId, StringComparison.OrdinalIgnoreCase))
            {
                return StatusCode(StatusCodes.Status403Forbidden, new
                {
                    message = "Bạn chỉ có quyền xem hợp đồng thuê xe của chính mình."
                });
            }
        }

        return Ok(contract);
    }

    /// <summary>
    /// Tạo hợp đồng thuê xe mới (Chỉ Admin hoặc Nhân viên Staff)
    /// Phương thức: POST /api/contracts
    /// </summary>
    [HttpPost]
    [Authorize(Roles = "Admin,Staff")]
    public async Task<IActionResult> Create([FromBody] CreateContractRequest request)
    {
        try
        {
            var actor = GetCurrentActorName();
            var contract = await _contractService.CreateAsync(request, actor);
            return CreatedAtAction(nameof(GetById), new { id = contract.Id }, contract);
        }
        catch (InvalidOperationException ex)
        {
            return Conflict(new { message = ex.Message });
        }
        catch (Exception ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }

    /// <summary>
    /// Gia hạn thời gian thuê của một hợp đồng đang hiệu lực (Confirmed hoặc Rented), có kiểm tra trùng lịch và tính lại cước phí.
    /// Chỉ Admin hoặc Nhân viên Staff được phép thực hiện.
    /// Phương thức: POST /api/contracts/{id}/extend
    /// </summary>
    [HttpPost("{id}/extend")]
    [Authorize(Roles = "Admin,Staff")]
    public async Task<IActionResult> Extend(string id, [FromBody] ExtendContractRequest request)
    {
        try
        {
            var actor = GetCurrentActorName();
            var contract = await _contractService.ExtendAsync(id, request, actor);
            return Ok(contract);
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
    /// Hủy hợp đồng thuê xe chưa bàn giao (Draft hoặc Confirmed) và giải phóng lịch xe (Chỉ Admin hoặc Nhân viên Staff).
    /// Phương thức: POST /api/contracts/{id}/cancel
    /// </summary>
    [HttpPost("{id}/cancel")]
    [Authorize(Roles = "Admin,Staff")]
    public async Task<IActionResult> Cancel(string id, [FromBody] CancelContractRequest? request)
    {
        try
        {
            var actor = GetCurrentActorName();
            var contract = await _contractService.CancelAsync(id, request ?? new CancelContractRequest(), actor);
            return Ok(contract);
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
    /// Nghiệp vụ Bàn giao xe cho khách hàng (Chỉ Admin, Staff hoặc Kỹ thuật viên)
    /// Chuyển trạng thái hợp đồng sang: Rented (Đang thuê)
    /// Phương thức: POST /api/contracts/{id}/handover
    /// </summary>
    [HttpPost("{id}/handover")]
    [Authorize(Roles = "Admin,Staff,Technician")]
    public async Task<IActionResult> Handover(string id, [FromBody] HandoverRequest request)
    {
        try
        {
            var contract = await _contractService.HandoverAsync(id, request);
            return Ok(contract);
        }
        catch (Exception ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }

    /// <summary>
    /// Nghiệp vụ Nhận trả xe từ khách hàng (Chỉ Admin, Staff hoặc Kỹ thuật viên)
    /// Chuyển trạng thái hợp đồng sang: PendingSettlement (Chờ quyết toán)
    /// Phương thức: POST /api/contracts/{id}/return
    /// </summary>
    [HttpPost("{id}/return")]
    [Authorize(Roles = "Admin,Staff,Technician")]
    public async Task<IActionResult> Return(string id, [FromBody] ReturnRequest request)
    {
        try
        {
            var contract = await _contractService.ReturnAsync(id, request);
            return Ok(contract);
        }
        catch (Exception ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }

    /// <summary>
    /// Nghiệp vụ Quyết toán & Thanh lý hợp đồng (Chỉ Admin hoặc Nhân viên Staff)
    /// Chuyển trạng thái hợp đồng sang: Completed (Đã hoàn tất)
    /// Phương thức: POST /api/contracts/{id}/settle
    /// </summary>
    [HttpPost("{id}/settle")]
    [Authorize(Roles = "Admin,Staff")]
    public async Task<IActionResult> Settle(string id, [FromBody] SettlementRequest request)
    {
        try
        {
            var contract = await _contractService.SettleAsync(id, request);
            return Ok(contract);
        }
        catch (Exception ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }

    // Lấy tên hiển thị của người dùng hiện tại từ JWT Claim để ghi vết thao tác
    private string GetCurrentActorName()
    {
        var fullName = User.FindFirst("full_name")?.Value;
        return !string.IsNullOrWhiteSpace(fullName) ? fullName : (User.Identity?.Name ?? "Nhân viên");
    }

    // Chuẩn hóa số điện thoại chỉ giữ lại các chữ số
    private static string NormalizePhone(string? phone)
    {
        if (string.IsNullOrWhiteSpace(phone)) return string.Empty;
        return new string(phone.Where(char.IsDigit).ToArray());
    }
}
