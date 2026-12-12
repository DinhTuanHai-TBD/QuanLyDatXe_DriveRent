using DriveRent.Domain.Entities;

namespace DriveRent.Application.Interfaces;

/// <summary>
/// Kết quả tạo mã thông báo JWT (Access Token và thời điểm hết hạn)
/// </summary>
public sealed record JwtTokenResult(string AccessToken, DateTime ExpiresAt);

/// <summary>
/// Giao diện dịch vụ phát hành JWT Access Token phục vụ xác thực và phân quyền RBAC
/// </summary>
public interface IJwtTokenService
{
    /// <summary>
    /// Tạo chuỗi JWT Access Token chứa thông tin định danh, vai trò (Role) và mã hồ sơ khách hàng (nếu có)
    /// </summary>
    JwtTokenResult GenerateToken(User user, string? customerId = null);
}
