using DriveRent.Application.DTOs;
using DriveRent.Application.Services;
using DriveRent.Domain.Enums;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace DriveRent.WebApi.Controllers;

/// <summary>
/// Controller điều khiển các API liên quan đến đội xe (Phương tiện ô tô và xe máy)
/// Tuyến đường: /api/vehicles
/// </summary>
[ApiController]
[Route("api/[controller]")]
public class VehiclesController : ControllerBase
{
    private readonly IVehicleService _vehicleService;

    // Khởi tạo Controller với dịch vụ quản lý phương tiện được tiêm phụ thuộc (Dependency Injection)
    public VehiclesController(IVehicleService vehicleService)
    {
        _vehicleService = vehicleService;
    }

    /// <summary>
    /// Lấy danh sách tất cả phương tiện (Công khai cho trang chủ & khách hàng tìm xe)
    /// Phương thức: GET /api/vehicles?type=Car&status=Available
    /// </summary>
    [HttpGet]
    [AllowAnonymous]
    public async Task<IActionResult> GetAll([FromQuery] VehicleType? type, [FromQuery] VehicleStatus? status)
    {
        var vehicles = await _vehicleService.GetAllAsync(type, status);
        return Ok(vehicles);
    }

    /// <summary>
    /// Tìm kiếm & lọc danh sách phương tiện còn trống lịch theo khoảng ngày, từ khóa, loại xe, nhiên liệu, khoảng giá và sắp xếp (Công khai).
    /// Phương thức: GET /api/vehicles/available?startDate=...&endDate=...&keyword=...&type=Car&fuel=electric&minPrice=500000&maxPrice=1500000&sortBy=price_asc
    /// </summary>
    [HttpGet("available")]
    [AllowAnonymous]
    public async Task<IActionResult> SearchAvailable([FromQuery] VehicleSearchFilter filter)
    {
        try
        {
            var result = await _vehicleService.SearchAvailableAsync(filter);
            return Ok(result);
        }
        catch (ArgumentException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }

    /// <summary>
    /// Lấy chi tiết thông tin của một xe theo mã định danh (Công khai cho khách xem chi tiết)
    /// Phương thức: GET /api/vehicles/{id}
    /// </summary>
    [HttpGet("{id}")]
    [AllowAnonymous]
    public async Task<IActionResult> GetById(string id)
    {
        var vehicle = await _vehicleService.GetByIdAsync(id);
        if (vehicle == null) return NotFound(new { message = "Không tìm thấy xe" });
        return Ok(vehicle);
    }

    /// <summary>
    /// Thêm phương tiện mới vào đội xe của hệ thống (Chỉ Admin hoặc Nhân viên Staff)
    /// Phương thức: POST /api/vehicles
    /// </summary>
    [HttpPost]
    [Authorize(Roles = "Admin,Staff")]
    public async Task<IActionResult> Create([FromBody] CreateVehicleRequest request)
    {
        try
        {
            var vehicle = await _vehicleService.CreateAsync(request);
            return CreatedAtAction(nameof(GetById), new { id = vehicle.Id }, vehicle);
        }
        catch (ArgumentException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
        catch (InvalidOperationException ex)
        {
            return Conflict(new { message = ex.Message });
        }
    }

    /// <summary>
    /// Cập nhật toàn bộ thông tin phương tiện (tên, biển số, giá thuê, số km, tiện nghi, hạn đăng kiểm/bảo hiểm...) (Chỉ Admin hoặc Staff)
    /// Phương thức: PUT /api/vehicles/{id}
    /// </summary>
    [HttpPut("{id}")]
    [Authorize(Roles = "Admin,Staff")]
    public async Task<IActionResult> Update(string id, [FromBody] UpdateVehicleRequest request)
    {
        try
        {
            var updated = await _vehicleService.UpdateAsync(id, request);
            if (updated == null) return NotFound(new { message = "Không tìm thấy xe cần cập nhật." });
            return Ok(updated);
        }
        catch (ArgumentException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
        catch (InvalidOperationException ex)
        {
            return Conflict(new { message = ex.Message });
        }
    }

    /// <summary>
    /// Xóa an toàn một phương tiện khỏi hệ thống (Chỉ Quản trị viên Admin; chặn xóa nếu xe đã có hợp đồng/đơn đặt/bảo dưỡng liên kết)
    /// Phương thức: DELETE /api/vehicles/{id}
    /// </summary>
    [HttpDelete("{id}")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> Delete(string id)
    {
        try
        {
            var deleted = await _vehicleService.DeleteAsync(id);
            if (!deleted) return NotFound(new { message = "Không tìm thấy xe cần xóa." });
            return Ok(new { message = "Đã xóa phương tiện khỏi hệ thống thành công.", id });
        }
        catch (InvalidOperationException ex)
        {
            return Conflict(new { message = ex.Message });
        }
    }

    /// <summary>
    /// Kiểm tra tính khả dụng của xe trong một khoảng thời gian (Công khai cho bước chọn ngày thuê)
    /// Phương thức: POST /api/vehicles/{id}/check-availability
    /// </summary>
    [HttpPost("{id}/check-availability")]
    [AllowAnonymous]
    public async Task<IActionResult> CheckAvailability(string id, [FromBody] CheckAvailabilityRequest request)
    {
        var result = await _vehicleService.CheckAvailabilityAsync(id, request.StartDate, request.EndDate);
        return Ok(result);
    }

    /// <summary>
    /// Cập nhật nhanh trạng thái vận hành của phương tiện (Chỉ Admin, Staff hoặc Kỹ thuật viên)
    /// Phương thức: PATCH /api/vehicles/{id}/status
    /// </summary>
    [HttpPatch("{id}/status")]
    [Authorize(Roles = "Admin,Staff,Technician")]
    public async Task<IActionResult> UpdateStatus(string id, [FromBody] VehicleStatus status)
    {
        var success = await _vehicleService.UpdateStatusAsync(id, status);
        if (!success) return NotFound();
        return NoContent();
    }

    /// <summary>
    /// Cập nhật đường dẫn URL ảnh ngoại thất, nội thất hoặc cốp xe từ Storage cho phương tiện (Chỉ Admin hoặc Staff)
    /// Phương thức: PATCH /api/vehicles/{id}/images
    /// </summary>
    [HttpPatch("{id}/images")]
    [Authorize(Roles = "Admin,Staff")]
    public async Task<IActionResult> UpdateImages(string id, [FromBody] UpdateVehicleImagesRequest request)
    {
        var updatedVehicle = await _vehicleService.UpdateImagesAsync(id, request);
        if (updatedVehicle == null) return NotFound(new { message = "Không tìm thấy xe" });
        return Ok(updatedVehicle);
    }
}
