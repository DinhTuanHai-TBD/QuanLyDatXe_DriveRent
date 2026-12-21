using DriveRent.Application.Interfaces;
using DriveRent.Domain.Entities;
using DriveRent.Domain.Enums;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace DriveRent.WebApi.Controllers;

/// <summary>
/// Controller quản lý thông tin khách hàng thuê xe (Hồ sơ, CCCD, GPLX, Lịch sử thuê).
/// Bảo vệ dữ liệu cá nhân nhạy cảm bằng xác thực JWT và kiểm soát quyền sở hữu hồ sơ (RBAC + Ownership).
/// Tuyến đường: /api/customers
/// </summary>
[ApiController]
[Route("api/[controller]")]
[Authorize]
public class CustomersController : ControllerBase
{
    private readonly IApplicationDbContext _context;

    // Khởi tạo Controller với DbContext được tiêm phụ thuộc
    public CustomersController(IApplicationDbContext context)
    {
        _context = context;
    }

    /// <summary>
    /// Lấy danh sách toàn bộ khách hàng trong cơ sở dữ liệu (Chỉ Admin hoặc Nhân viên Staff)
    /// Phương thức: GET /api/customers
    /// </summary>
    [HttpGet]
    [Authorize(Roles = "Admin,Staff")]
    public async Task<IActionResult> GetAll()
    {
        var customers = await _context.Customers.ToListAsync();
        return Ok(customers);
    }

    /// <summary>Danh sách chọn khách khi lập hợp đồng, không tải giấy tờ hay ghi chú của cả danh bạ.</summary>
    [HttpGet("options")]
    [Authorize(Roles = "Admin,Staff")]
    [ResponseCache(NoStore = true, Location = ResponseCacheLocation.None)]
    public async Task<IActionResult> GetOptions(CancellationToken cancellationToken)
    {
        // Sắp xếp ổn định cả khi nhiều khách trùng tên hoặc số điện thoại.
        var options = await _context.Customers.AsNoTracking()
            .OrderBy(c => c.FullName)
            .ThenBy(c => c.Phone)
            .ThenBy(c => c.Id)
            .Select(c => new { c.Id, c.FullName, c.Phone })
            .ToListAsync(cancellationToken);

        return Ok(options);
    }

    /// <summary>
    /// Lấy thông tin chi tiết một khách hàng theo mã định danh (Id).
    /// Admin/Staff xem được tất cả; Khách hàng chỉ xem được đúng hồ sơ của chính mình.
    /// Phương thức: GET /api/customers/{id}
    /// </summary>
    [HttpGet("{id}")]
    [Authorize(Roles = "Admin,Staff,Customer")]
    [ResponseCache(NoStore = true, Location = ResponseCacheLocation.None)]
    public async Task<IActionResult> GetById(string id)
    {
        if (!CanAccessCustomerRecord(id))
        {
            return StatusCode(StatusCodes.Status403Forbidden, new
            {
                message = "Bạn chỉ có quyền truy cập hồ sơ khách hàng của chính mình."
            });
        }

        var customer = await _context.Customers.FirstOrDefaultAsync(c => c.Id == id);
        if (customer == null) return NotFound(new { message = "Không tìm thấy khách hàng" });
        return Ok(customer);
    }

    /// <summary>
    /// Tạo mới một khách hàng vào cơ sở dữ liệu (Chỉ Admin hoặc Nhân viên Staff)
    /// Phương thức: POST /api/customers
    /// </summary>
    [HttpPost]
    [Authorize(Roles = "Admin,Staff")]
    public async Task<IActionResult> Create([FromBody] Customer customer)
    {
        // Nếu mã khách hàng chưa được truyền, tự động sinh mã theo định dạng CUST-XXXX
        if (string.IsNullOrWhiteSpace(customer.Id))
        {
            customer.Id = $"CUST-{DateTime.UtcNow.Ticks % 10000:D4}";
        }

        // Kiểm tra trùng lặp mã khách hàng
        var existing = await _context.Customers.AnyAsync(c => c.Id == customer.Id);
        if (existing)
        {
            return Conflict(new { message = "Mã khách hàng đã tồn tại" });
        }

        _context.Customers.Add(customer);
        await _context.SaveChangesAsync();
        return CreatedAtAction(nameof(GetById), new { id = customer.Id }, customer);
    }

    /// <summary>
    /// Cập nhật thông tin khách hàng (Họ tên, SĐT, CCCD, GPLX, Địa chỉ...).
    /// Admin/Staff cập nhật đầy đủ; Khách hàng chỉ cập nhật được hồ sơ cá nhân của mình (không thể tự sửa điểm đánh giá hay số lần thuê).
    /// Phương thức: PUT /api/customers/{id}
    /// </summary>
    [HttpPut("{id}")]
    [Authorize(Roles = "Admin,Staff,Customer")]
    public async Task<IActionResult> Update(string id, [FromBody] Customer updated)
    {
        if (!CanAccessCustomerRecord(id))
        {
            return StatusCode(StatusCodes.Status403Forbidden, new
            {
                message = "Bạn chỉ có quyền chỉnh sửa hồ sơ cá nhân của chính mình."
            });
        }

        var customer = await _context.Customers.FirstOrDefaultAsync(c => c.Id == id);
        if (customer == null) return NotFound(new { message = "Không tìm thấy khách hàng" });

        // Cập nhật các trường thông tin cơ bản của khách hàng
        customer.FullName = updated.FullName;
        customer.Phone = updated.Phone;
        customer.IdentityNumber = updated.IdentityNumber;
        customer.DriverLicense = updated.DriverLicense;
        customer.Address = updated.Address;
        customer.City = updated.City;
        customer.Notes = updated.Notes;

        // Chỉ Admin/Staff mới được phép thay đổi điểm đánh giá uy tín và số lượt thuê
        if (User.IsInRole(nameof(UserRole.Admin)) || User.IsInRole(nameof(UserRole.Staff)))
        {
            customer.Rating = updated.Rating;
            customer.RentalCount = updated.RentalCount;
        }

        await _context.SaveChangesAsync();
        return Ok(customer);
    }

    // Kiểm tra quyền truy cập hồ sơ khách hàng: Admin/Staff toàn quyền, Customer chỉ khớp customer_id trong JWT
    private bool CanAccessCustomerRecord(string targetCustomerId)
    {
        if (User.IsInRole(nameof(UserRole.Admin)) || User.IsInRole(nameof(UserRole.Staff)))
            return true;

        var ownCustomerId = User.FindFirst("customer_id")?.Value;
        return !string.IsNullOrWhiteSpace(ownCustomerId)
            && string.Equals(ownCustomerId, targetCustomerId, StringComparison.OrdinalIgnoreCase);
    }
}
