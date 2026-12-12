using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using DriveRent.Application.Interfaces;
using DriveRent.Domain.Entities;
using Microsoft.IdentityModel.Tokens;

namespace DriveRent.WebApi.Services;

/// <summary>
/// Dịch vụ tạo mã JWT (JSON Web Token) sử dụng thuật toán ký đối xứng HMAC-SHA256.
/// Đính kèm đầy đủ các Claim phục vụ phân quyền RBAC theo vai trò (Admin, Staff, Technician, Customer).
/// </summary>
public class JwtTokenService : IJwtTokenService
{
    private readonly IConfiguration _configuration;

    // Khởi tạo dịch vụ với IConfiguration để đọc cấu hình từ mục Jwt trong appsettings.json
    public JwtTokenService(IConfiguration configuration)
    {
        _configuration = configuration;
    }

    /// <summary>
    /// Phát hành JWT Access Token hợp lệ cho người dùng sau khi đăng nhập hoặc đăng ký thành công
    /// </summary>
    public JwtTokenResult GenerateToken(User user, string? customerId = null)
    {
        // 1. Đọc khóa bí mật, đơn vị phát hành (Issuer), đối tượng sử dụng (Audience) và thời hạn token
        var secretKey = _configuration["Jwt:SecretKey"]
            ?? throw new InvalidOperationException("Chưa cấu hình Jwt:SecretKey trong appsettings.json.");
        var issuer = _configuration["Jwt:Issuer"] ?? "DriveRent.WebApi";
        var audience = _configuration["Jwt:Audience"] ?? "DriveRent.Client";
        var expirationMinutes = int.TryParse(_configuration["Jwt:ExpirationMinutes"], out var mins) && mins > 0
            ? mins
            : 1440; // Mặc định 24 giờ

        var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(secretKey));
        var credentials = new SigningCredentials(key, SecurityAlgorithms.HmacSha256);

        // 2. Xây dựng danh sách Claim nhúng bên trong payload của JWT
        var claims = new List<Claim>
        {
            new(JwtRegisteredClaimNames.Sub, user.Id),
            new(ClaimTypes.NameIdentifier, user.Id),
            new(JwtRegisteredClaimNames.UniqueName, user.Username),
            new(ClaimTypes.Name, user.Username),
            new(ClaimTypes.Role, user.Role.ToString()),
            new("full_name", user.Name ?? string.Empty),
            new("role_title", user.RoleTitle ?? string.Empty),
            new("phone", user.Phone ?? string.Empty),
            new(JwtRegisteredClaimNames.Jti, Guid.NewGuid().ToString("N"))
        };

        // Gắn thêm mã hồ sơ khách hàng nếu tài khoản có liên kết trong bảng customers
        if (!string.IsNullOrWhiteSpace(customerId))
        {
            claims.Add(new Claim("customer_id", customerId));
        }

        // 3. Tạo và ký token theo thời gian UTC
        var now = DateTime.UtcNow;
        var expiresAt = now.AddMinutes(expirationMinutes);

        var tokenDescriptor = new JwtSecurityToken(
            issuer: issuer,
            audience: audience,
            claims: claims,
            notBefore: now,
            expires: expiresAt,
            signingCredentials: credentials
        );

        var tokenString = new JwtSecurityTokenHandler().WriteToken(tokenDescriptor);
        return new JwtTokenResult(tokenString, expiresAt);
    }
}
