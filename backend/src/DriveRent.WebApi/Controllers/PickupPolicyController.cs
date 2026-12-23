using DriveRent.Application.DTOs;
using DriveRent.Application.Interfaces;
using DriveRent.Application.Services;
using DriveRent.Domain.Entities;
using DriveRent.Domain.Enums;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace DriveRent.WebApi.Controllers;

/// <summary>Quản lý điều kiện giữ chỗ và các lượt chưa bàn giao xe.</summary>
[ApiController, Route("api/pickup-policy"), Authorize(Roles = "Admin,Staff")]
[ResponseCache(NoStore = true, Location = ResponseCacheLocation.None)]
public class PickupPolicyController(IApplicationDbContext db, IBookingService bookings,
    IContractService contracts) : ControllerBase
{
    /// <summary>Công khai phiên bản hiện hành cho khách trước khi đặt xe.</summary>
    [HttpGet, AllowAnonymous]
    public Task<PickupPolicy> Get() => db.PickupPolicies.AsNoTracking().SingleAsync(p => p.Id == 1);

    /// <summary>Chặn cấu hình sai và cập nhật đồng thời từ hai quản trị viên.</summary>
    [HttpPut, Authorize(Roles = "Admin")]
    public async Task<IActionResult> Update(PickupPolicy input)
    {
        if (!input.IsValid()) return BadRequest(new { message = "Kiểm tra các mốc thời gian và tỷ lệ hoàn cọc." });
        var policy = await db.PickupPolicies.SingleAsync(p => p.Id == 1);
        if (policy.Version != input.Version)
            return Conflict(new { message = "Chính sách đã thay đổi, vui lòng tải lại." });
        policy.WarningMinutes = input.WarningMinutes;
        policy.NoShowMinutes = input.NoShowMinutes;
        policy.FullHours = input.FullHours;
        policy.PartialHours = input.PartialHours;
        policy.FullPercent = input.FullPercent;
        policy.PartialPercent = input.PartialPercent;
        policy.LatePercent = input.LatePercent;
        policy.Version++;
        await db.SaveChangesAsync();
        return Ok(policy);
    }

    /// <summary>Chỉ một dòng cho mỗi lượt, ưu tiên hợp đồng nếu đã chuyển đổi.</summary>
    [HttpGet("queue")]
    public async Task<IActionResult> Queue()
    {
        var current = await Get();
        var now = DateTime.UtcNow;
        var rows = await (
            from b in db.OnlineBookings.AsNoTracking()
            where b.Status == BookingStatus.Confirmed && b.ContractId == null
            join v in db.Vehicles on b.VehicleId equals v.Id
            select new Waiting(b.Id, "booking", b.CustomerName, b.CustomerPhone, v.Name,
                b.StartDate, b.ExtensionMinutes, b)).ToListAsync();
        rows.AddRange(await (
            from c in db.RentalContracts.AsNoTracking()
            where c.Status == ContractStatus.Confirmed
            join customer in db.Customers on c.CustomerId equals customer.Id
            join v in db.Vehicles on c.VehicleId equals v.Id
            join b in db.OnlineBookings on c.Id equals b.ContractId into linked
            from b in linked.DefaultIfEmpty()
            select new Waiting(c.Id, "contract", customer.FullName, customer.Phone, v.Name,
                c.StartDate, c.ExtensionMinutes, b)).ToListAsync());

        return Ok(rows.OrderBy(r => r.StartDate.AddMinutes(r.ExtensionMinutes)).Select(r =>
        {
            var agreed = r.Booking?.PickupPolicy;
            var policy = agreed ?? current;
            var due = r.StartDate.AddMinutes(r.ExtensionMinutes);
            var noShowAt = due.AddMinutes(policy.NoShowMinutes);
            var paid = r.Booking?.BookingDepositPaid ?? 0;
            return new
            {
                r.Id, r.Kind, r.CustomerName, r.CustomerPhone, r.VehicleName, r.StartDate,
                r.ExtensionMinutes, WarningAt = due.AddMinutes(policy.WarningMinutes), NoShowAt = noShowAt,
                CanMarkNoShow = now >= noShowAt, BookingDepositPaid = paid,
                RefundIfNoShow = agreed?.Refund(paid, TimeSpan.Zero) ?? paid
            };
        }));
    }

    private record Waiting(string Id, string Kind, string CustomerName, string CustomerPhone,
        string VehicleName, DateTime StartDate, int ExtensionMinutes, OnlineBooking? Booking);

    public record Decision(int Minutes = 0, bool Unreachable = false);

    /// <summary>Gia hạn mốc chờ, hoặc xác nhận không đến sau khi đã liên hệ không thành công.</summary>
    [HttpPost("{kind}/{id}/{actionName}")]
    public async Task<IActionResult> Decide(string kind, string id, string actionName, Decision request)
    {
        if (kind is not ("booking" or "contract") || actionName is not ("extend" or "no-show"))
            return NotFound();
        var contract = kind == "contract"
            ? await db.RentalContracts.SingleOrDefaultAsync(c => c.Id == id && c.Status == ContractStatus.Confirmed)
            : null;
        var booking = kind == "booking"
            ? await db.OnlineBookings.SingleOrDefaultAsync(b => b.Id == id &&
                b.ContractId == null && b.Status == BookingStatus.Confirmed)
            : await db.OnlineBookings.FirstOrDefaultAsync(b => b.ContractId == id);
        if (kind == "contract" ? contract == null : booking == null)
            return Conflict(new { message = "Lượt nhận xe không còn chờ bàn giao." });

        var start = contract?.StartDate ?? booking!.StartDate;
        var end = contract?.EndDate ?? booking!.EndDate;
        var extension = contract?.ExtensionMinutes ?? booking!.ExtensionMinutes;
        var policy = booking?.PickupPolicy ?? await Get();
        var now = DateTime.UtcNow;
        var deadline = start.AddMinutes(extension + policy.NoShowMinutes);
        if (actionName == "extend")
        {
            // Khi hạn đã qua, cho khách đủ số phút gia hạn kể từ lúc nhân viên xác nhận.
            var overdueMinutes = (int)Math.Ceiling(Math.Max(0, (now - deadline).TotalMinutes));
            if (request.Minutes is < 1 or > 1440 || now >= end ||
                deadline.AddMinutes(overdueMinutes + request.Minutes) > end)
                return BadRequest(new { message = "Gia hạn từ 1 đến 1.440 phút và không vượt giờ trả xe." });
            var added = overdueMinutes + request.Minutes;
            if (contract != null) contract.ExtensionMinutes += added;
            else booking!.ExtensionMinutes += added;
            await db.SaveChangesAsync();
        }
        else
        {
            if (!request.Unreachable || now < deadline)
                return Conflict(new { message = "Chưa đến hạn hoặc chưa xác nhận không liên hệ được khách." });
            const string reason = "Khách không đến nhận xe, đã liên hệ không thành công.";
            var actor = User.FindFirst("full_name")?.Value ?? User.Identity?.Name;
            // Dùng chung nghiệp vụ hủy để lưu trạng thái, tiền hoàn và giải phóng xe cùng lúc.
            if (contract != null)
            {
                contract.NoShow = true;
                await contracts.CancelAsync(id, new CancelContractRequest { Reason = reason }, actor);
            }
            else
            {
                booking!.NoShow = true;
                await bookings.CancelAsync(id, reason, actor);
            }
        }
        return Ok(new { id, refundAmount = booking?.RefundAmount });
    }
}
