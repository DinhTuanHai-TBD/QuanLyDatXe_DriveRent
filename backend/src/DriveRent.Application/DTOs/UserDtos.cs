using DriveRent.Domain.Enums;

namespace DriveRent.Application.DTOs;

/// <summary>Chỉ nhận các trường khách hàng được phép sửa trên hồ sơ cá nhân.</summary>
public class UpdateProfileRequest
{
    public string Name { get; set; } = string.Empty;
    public string Address { get; set; } = string.Empty;
    public string City { get; set; } = string.Empty;
}

/// <summary>Thông tin tự phục vụ, không kèm giấy tờ, ghi chú nội bộ hay mã đăng nhập.</summary>
public class ProfileDto : UserDto
{
    public string Address { get; set; } = string.Empty;
    public string City { get; set; } = string.Empty;
}

/// <summary>
/// Yêu cầu đăng nhập gửi từ Frontend (Tên đăng nhập và Mật khẩu)
/// </summary>
public class LoginRequest
{
    /// <summary>Tên tài khoản đăng nhập</summary>
    public string Username { get; set; } = string.Empty;

    /// <summary>Mật khẩu người dùng</summary>
    public string Password { get; set; } = string.Empty;
}

/// <summary>
/// Yêu cầu đăng ký tài khoản mới dành cho Khách hàng từ Website
/// </summary>
public class RegisterRequest
{
    /// <summary>Tên tài khoản đăng nhập (viết liền không dấu, từ 3-50 ký tự)</summary>
    public string Username { get; set; } = string.Empty;

    /// <summary>Mật khẩu đăng nhập (tối thiểu 6 ký tự)</summary>
    public string Password { get; set; } = string.Empty;

    /// <summary>Xác nhận lại mật khẩu (tùy chọn, nếu truyền phải khớp Password)</summary>
    public string? ConfirmPassword { get; set; }

    /// <summary>Họ và tên đầy đủ của khách hàng</summary>
    public string Name { get; set; } = string.Empty;

    /// <summary>Số điện thoại liên hệ</summary>
    public string Phone { get; set; } = string.Empty;

    /// <summary>Địa chỉ lưu trú / thường trú (tùy chọn)</summary>
    public string? Address { get; set; }

    /// <summary>Tỉnh / Thành phố (tùy chọn, mặc định Nha Trang)</summary>
    public string? City { get; set; }
}

/// <summary>
/// DTO truyền dữ liệu người dùng ra bên ngoài (Bảo mật: Không chứa password_hash)
/// </summary>
public class UserDto
{
    /// <summary>Mã định danh người dùng</summary>
    public string Id { get; set; } = string.Empty;

    /// <summary>Tên đăng nhập</summary>
    public string Username { get; set; } = string.Empty;

    /// <summary>Họ và tên đầy đủ</summary>
    public string Name { get; set; } = string.Empty;

    /// <summary>Vai trò người dùng (Admin, Staff, Technician, Customer)</summary>
    public UserRole Role { get; set; }

    /// <summary>Chức danh hiển thị (Ví dụ: Chủ cửa hàng, Nhân viên cho thuê, Khách hàng thành viên)</summary>
    public string RoleTitle { get; set; } = string.Empty;

    /// <summary>Số điện thoại liên lạc</summary>
    public string Phone { get; set; } = string.Empty;

    /// <summary>Mã hồ sơ khách hàng liên kết (chỉ có khi tài khoản là Customer)</summary>
    public string? CustomerId { get; set; }
}

/// <summary>
/// Phản hồi xác thực trả về sau khi Đăng nhập hoặc Đăng ký thành công.
/// Kế thừa toàn bộ trường của UserDto để tương thích ngược và bổ sung chuỗi JWT Access Token.
/// </summary>
public class AuthResponseDto : UserDto
{
    /// <summary>Chuỗi JWT Access Token dùng gắn vào Header: Authorization: Bearer &lt;token&gt;</summary>
    public string AccessToken { get; set; } = string.Empty;

    /// <summary>Loại Token xác thực (mặc định: Bearer)</summary>
    public string TokenType { get; set; } = "Bearer";

    /// <summary>Thời điểm hết hạn của Access Token (UTC)</summary>
    public DateTime ExpiresAt { get; set; }
}

/// <summary>
/// Yêu cầu tự đổi mật khẩu của người dùng đã đăng nhập (PUT /api/users/change-password)
/// </summary>
public class ChangePasswordRequest
{
    /// <summary>Mật khẩu hiện tại để xác minh chính chủ</summary>
    public string CurrentPassword { get; set; } = string.Empty;

    /// <summary>Mật khẩu mới (tối thiểu 6 ký tự, có chữ in hoa và ký tự đặc biệt)</summary>
    public string NewPassword { get; set; } = string.Empty;

    /// <summary>Xác nhận lại mật khẩu mới (tùy chọn, nếu truyền phải khớp NewPassword)</summary>
    public string? ConfirmNewPassword { get; set; }
}
