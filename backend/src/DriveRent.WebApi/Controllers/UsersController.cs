using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;
using System.Text.RegularExpressions;
using DriveRent.Application.DTOs;
using DriveRent.Application.Interfaces;
using DriveRent.Domain.Entities;
using DriveRent.Domain.Enums;
using DriveRent.WebApi.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace DriveRent.WebApi.Controllers;

/// <summary>
/// Controller quản lý tài khoản người dùng, đăng ký thành viên, xác thực JWT và đổi mật khẩu (Admin, Staff, Technician, Customer)
/// Tuyến đường: /api/users
/// </summary>
[ApiController]
[Route("api/[controller]")]
public class UsersController : ControllerBase
{
    private readonly IApplicationDbContext _context;
    private readonly IJwtTokenService _jwtTokenService;

    // Quy tắc kiểm tra định dạng tên đăng nhập hợp lệ (3-50 ký tự chữ, số, dấu chấm, gạch dưới, gạch ngang)
    private static readonly Regex UsernameRegex = new("^[a-zA-Z0-9._-]{3,50}$", RegexOptions.Compiled);

    // Thông báo chuẩn khi mật khẩu đăng ký mới / đổi mật khẩu chưa đạt độ mạnh yêu cầu
    private const string StrongPasswordErrorMessage = "Mật khẩu phải có ít nhất 6 ký tự, bao gồm chữ in hoa và ký tự đặc biệt.";

    // Khởi tạo Controller với DbContext và dịch vụ phát hành JWT Token
    public UsersController(IApplicationDbContext context, IJwtTokenService jwtTokenService)
    {
        _context = context;
        _jwtTokenService = jwtTokenService;
    }

    /// <summary>
    /// Lấy danh sách tài khoản trong hệ thống (chỉ Quản trị viên Admin mới được phép truy cập).
    /// Trả về đối tượng an toàn UserDto (Đã ẩn hoàn toàn trường mật khẩu và password_hash).
    /// Phương thức: GET /api/users
    /// </summary>
    [HttpGet]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> GetAll()
    {
        var users = await _context.Users
            .Select(u => new UserDto
            {
                Id = u.Id,
                Username = u.Username,
                Name = u.Name,
                Role = u.Role,
                RoleTitle = u.RoleTitle,
                Phone = u.Phone
            })
            .ToListAsync();

        return Ok(users);
    }

    /// <summary>Ghi nhận thao tác trên giao diện cho đúng phiên đã xác thực, không cấp lại JWT.</summary>
    [HttpPost("me/activity")]
    [Authorize]
    public IActionResult RecordActivity([FromServices] SessionActivity sessions)
    {
        var sessionId = User.FindFirstValue("jti");
        if (sessionId == null || !long.TryParse(User.FindFirstValue("nbf"), out var validFrom))
            return Unauthorized();

        return sessions.Check(sessionId, DateTimeOffset.FromUnixTimeSeconds(validFrom).UtcDateTime, true)
            ? NoContent()
            : Unauthorized();
    }

    /// <summary>
    /// Lấy thông tin hồ sơ tài khoản hiện tại đang đăng nhập dựa trên JWT Access Token.
    /// Giúp Frontend xác thực và khôi phục phiên đăng nhập từ dữ liệu thật trong CSDL.
    /// Phương thức: GET /api/users/me
    /// </summary>
    [HttpGet("me")]
    [Authorize]
    [ResponseCache(NoStore = true, Location = ResponseCacheLocation.None)]
    public async Task<IActionResult> GetCurrentUser()
    {
        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (string.IsNullOrWhiteSpace(userId))
        {
            return Unauthorized(new { message = "Không thể xác định danh tính từ phiên đăng nhập." });
        }

        var user = await _context.Users.FirstOrDefaultAsync(u => u.Id == userId);
        if (user == null)
        {
            return Unauthorized(new { message = "Tài khoản không còn tồn tại trong hệ thống." });
        }

        var customer = await GetSessionCustomerAsync(user);
        return Ok(ToProfileDto(user, customer));
    }

    /// <summary>Cập nhật hồ sơ của khách đang đăng nhập, giữ nguyên số điện thoại liên kết đơn xe.</summary>
    [HttpPut("me")]
    [Authorize(Roles = "Customer")]
    public async Task<IActionResult> UpdateCurrentUser([FromBody] UpdateProfileRequest request)
    {
        // Chuẩn hóa dữ liệu trước khi kiểm tra giới hạn của biểu mẫu và cơ sở dữ liệu.
        var name = request.Name.Trim();
        var address = request.Address.Trim();
        var city = request.City.Trim();
        if (name.Length is 0 or > 255 || name.Any(char.IsControl))
            return BadRequest(new { message = "Vui lòng nhập họ tên hợp lệ, tối đa 255 ký tự." });
        if (address.Length > 500 || city.Length > 100 || address.Contains('\0') || city.Any(char.IsControl))
            return BadRequest(new { message = "Địa chỉ tối đa 500 ký tự và tỉnh/thành phố tối đa 100 ký tự." });

        // Xác định tài khoản và hồ sơ từ phiên đăng nhập, không nhận mã khách hàng từ trình duyệt.
        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier);
        var user = await _context.Users.SingleOrDefaultAsync(u => u.Id == userId);
        if (user == null || user.Role != UserRole.Customer)
            return Unauthorized(new { message = "Vui lòng đăng nhập lại." });

        var customer = await GetSessionCustomerAsync(user);
        if (customer == null)
            return Conflict(new { message = "Không xác định được hồ sơ liên kết. Vui lòng đăng nhập lại hoặc liên hệ cửa hàng." });

        // Đồng bộ tên hiển thị và hồ sơ thuê xe trong cùng một lần lưu.
        user.Name = customer.FullName = name;
        customer.Address = address;
        customer.City = city;
        await _context.SaveChangesAsync(HttpContext.RequestAborted);
        return Ok(ToProfileDto(user, customer));
    }

    // Chỉ dùng hồ sơ có mã trong JWT và số điện thoại vẫn khớp với tài khoản hiện tại.
    private async Task<Customer?> GetSessionCustomerAsync(User user)
    {
        var id = User.FindFirstValue("customer_id");
        var phone = NormalizePhone(user.Phone);
        if (user.Role != UserRole.Customer || string.IsNullOrWhiteSpace(id) || phone.Length == 0)
            return null;

        var customer = await _context.Customers.SingleOrDefaultAsync(c => c.Id == id);
        return customer != null && NormalizePhone(customer.Phone) == phone ? customer : null;
    }

    /// <summary>
    /// Kiểm tra nhanh tên đăng nhập đã được sử dụng hay chưa (dùng cho validation realtime ở Frontend).
    /// Phương thức: GET /api/users/check-username?username=...
    /// </summary>
    [HttpGet("check-username")]
    [AllowAnonymous]
    public async Task<IActionResult> CheckUsername([FromQuery] string username)
    {
        if (string.IsNullOrWhiteSpace(username))
        {
            return BadRequest(new { available = false, message = "Vui lòng nhập tên đăng nhập." });
        }

        var normalized = username.Trim().ToLowerInvariant();
        var exists = await _context.Users.AnyAsync(u => u.Username.ToLower() == normalized);
        return Ok(new { available = !exists });
    }

    /// <summary>
    /// Đăng ký tài khoản mới cho Khách hàng từ Website.
    /// Tự động băm mật khẩu bằng PBKDF2-SHA256 kèm Salt ngẫu nhiên, tạo/liên kết hồ sơ khách hàng và trả kèm JWT Access Token.
    /// Phương thức: POST /api/users/register
    /// </summary>
    [HttpPost("register")]
    [AllowAnonymous]
    public async Task<IActionResult> Register([FromBody] RegisterRequest request)
    {
        var username = (request.Username ?? string.Empty).Trim();
        var name = (request.Name ?? string.Empty).Trim();
        var phone = (request.Phone ?? string.Empty).Trim();
        var password = request.Password ?? string.Empty;

        // 1. Kiểm tra tính hợp lệ của các trường bắt buộc
        if (!UsernameRegex.IsMatch(username))
        {
            return BadRequest(new { message = "Tên đăng nhập từ 3-50 ký tự, chỉ gồm chữ cái, số hoặc ký tự . _ - và không chứa khoảng trắng." });
        }

        // Kiểm tra mật khẩu khi đăng ký mới: tối thiểu 6 ký tự, có ít nhất 1 chữ in hoa (A-Z) và 1 ký tự đặc biệt
        if (!IsStrongPassword(password))
        {
            return BadRequest(new { message = StrongPasswordErrorMessage });
        }

        if (request.ConfirmPassword != null && request.ConfirmPassword != password)
        {
            return BadRequest(new { message = "Mật khẩu xác nhận không khớp." });
        }

        if (string.IsNullOrWhiteSpace(name))
        {
            return BadRequest(new { message = "Vui lòng nhập họ và tên đầy đủ." });
        }

        var digitsOnlyPhone = NormalizePhone(phone);
        if (digitsOnlyPhone.Length < 9 || digitsOnlyPhone.Length > 12)
        {
            return BadRequest(new { message = "Số điện thoại không hợp lệ (cần 9-12 chữ số)." });
        }

        // 2. Kiểm tra trùng tên đăng nhập (không phân biệt chữ hoa, chữ thường)
        var normalizedUsername = username.ToLowerInvariant();
        var usernameExists = await _context.Users.AnyAsync(u => u.Username.ToLower() == normalizedUsername);
        if (usernameExists)
        {
            return Conflict(new { message = "Tên đăng nhập đã được sử dụng, vui lòng chọn tên khác." });
        }

        // 3. Kiểm tra trùng số điện thoại trong bảng tài khoản
        var existingPhones = await _context.Users
            .Where(u => !string.IsNullOrEmpty(u.Phone))
            .Select(u => u.Phone)
            .ToListAsync();
        if (existingPhones.Any(p => NormalizePhone(p) == digitsOnlyPhone))
        {
            return Conflict(new { message = "Số điện thoại này đã được đăng ký tài khoản." });
        }

        // 4. Tạo tài khoản mới với vai trò cố định Customer để chống leo thang đặc quyền
        var newUser = new User
        {
            Id = $"user-{Guid.NewGuid().ToString("N")[..8]}",
            Username = username,
            PasswordHash = HashPassword(password),
            Name = name,
            Role = UserRole.Customer,
            RoleTitle = "Khách hàng thành viên",
            Phone = phone
        };

        _context.Users.Add(newUser);

        // 5. Tìm hoặc tự động tạo mới hồ sơ khách hàng đồng bộ trong bảng customers theo SĐT
        var existingCustomers = await _context.Customers.ToListAsync();
        var linkedCustomer = existingCustomers.FirstOrDefault(c => NormalizePhone(c.Phone) == digitsOnlyPhone);
        if (linkedCustomer == null)
        {
            linkedCustomer = new Customer
            {
                Id = $"CUST-{Guid.NewGuid().ToString("N")[..6].ToUpperInvariant()}",
                FullName = name,
                Phone = phone,
                Address = (request.Address ?? string.Empty).Trim(),
                City = string.IsNullOrWhiteSpace(request.City) ? "Nha Trang" : request.City.Trim(),
                RentalCount = 0,
                Rating = 5,
                Notes = "Tài khoản tự đăng ký qua Website"
            };
            _context.Customers.Add(linkedCustomer);
        }

        await _context.SaveChangesAsync();

        // 6. Phát hành JWT Access Token và trả về AuthResponseDto an toàn để Frontend tự đăng nhập ngay sau khi đăng ký
        var tokenResult = _jwtTokenService.GenerateToken(newUser, linkedCustomer.Id);
        var dto = ToAuthResponseDto(newUser, tokenResult, linkedCustomer.Id);
        return CreatedAtAction(nameof(GetCurrentUser), null, dto);
    }

    /// <summary>
    /// Xác thực đăng nhập cho nhân viên, quản trị viên và khách hàng thành viên.
    /// Hỗ trợ đăng nhập bằng Tên đăng nhập hoặc Số điện thoại, kiểm tra mật khẩu đã băm và phát hành JWT Access Token.
    /// Phương thức: POST /api/users/login
    /// </summary>
    [HttpPost("login")]
    [AllowAnonymous]
    public async Task<IActionResult> Login([FromBody] LoginRequest request)
    {
        // 1. Kiểm tra dữ liệu đầu vào
        if (string.IsNullOrWhiteSpace(request.Username) || string.IsNullOrWhiteSpace(request.Password))
        {
            return BadRequest(new { message = "Vui lòng nhập đầy đủ tên đăng nhập và mật khẩu." });
        }

        var loginInput = request.Username.Trim();
        var lowerInput = loginInput.ToLowerInvariant();
        var digitsInput = NormalizePhone(loginInput);

        // 2. Tìm tài khoản theo username (ưu tiên) hoặc theo số điện thoại đã đăng ký
        var user = await _context.Users
            .FirstOrDefaultAsync(u => u.Username.ToLower() == lowerInput);

        if (user == null && digitsInput.Length >= 9)
        {
            var allUsers = await _context.Users.ToListAsync();
            user = allUsers.FirstOrDefault(u => NormalizePhone(u.Phone) == digitsInput);
        }

        // 3. Kiểm tra tài khoản tồn tại và đối chiếu mật khẩu đã băm (không siết độ phức tạp khi đăng nhập để tương thích tài khoản cũ)
        if (user == null || !VerifyPassword(request.Password, user.PasswordHash))
        {
            return Unauthorized(new { message = "Tên đăng nhập hoặc mật khẩu không chính xác." });
        }

        // 4. Nếu là khách hàng thành viên, tìm mã hồ sơ Customer liên kết theo SĐT và phát hành JWT Access Token
        var customerId = await FindLinkedCustomerIdAsync(user);
        var tokenResult = _jwtTokenService.GenerateToken(user, customerId);

        return Ok(ToAuthResponseDto(user, tokenResult, customerId));
    }

    /// <summary>
    /// Cho phép người dùng đã đăng nhập (mọi vai trò) tự đổi mật khẩu của chính mình.
    /// Bắt buộc xác minh mật khẩu hiện tại và áp dụng chính sách mật khẩu mạnh cho mật khẩu mới.
    /// Phương thức: PUT /api/users/change-password
    /// </summary>
    [HttpPut("change-password")]
    [Authorize]
    public async Task<IActionResult> ChangePassword([FromBody] ChangePasswordRequest request)
    {
        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (string.IsNullOrWhiteSpace(userId))
        {
            return Unauthorized(new { message = "Phiên đăng nhập không hợp lệ." });
        }

        if (string.IsNullOrWhiteSpace(request.CurrentPassword))
        {
            return BadRequest(new { message = "Vui lòng nhập mật khẩu hiện tại." });
        }

        var newPassword = request.NewPassword ?? string.Empty;
        if (!IsStrongPassword(newPassword))
        {
            return BadRequest(new { message = StrongPasswordErrorMessage });
        }

        if (request.ConfirmNewPassword != null && request.ConfirmNewPassword != newPassword)
        {
            return BadRequest(new { message = "Mật khẩu mới xác nhận không khớp." });
        }

        if (request.CurrentPassword == newPassword)
        {
            return BadRequest(new { message = "Mật khẩu mới không được trùng với mật khẩu hiện tại." });
        }

        var user = await _context.Users.FirstOrDefaultAsync(u => u.Id == userId);
        if (user == null)
        {
            return Unauthorized(new { message = "Tài khoản không tồn tại." });
        }

        // Đối chiếu mật khẩu hiện tại với chuỗi băm lưu trong CSDL
        if (!VerifyPassword(request.CurrentPassword, user.PasswordHash))
        {
            return BadRequest(new { message = "Mật khẩu hiện tại không chính xác." });
        }

        // Cập nhật mật khẩu mới bằng PBKDF2-SHA256 kèm Salt ngẫu nhiên
        user.PasswordHash = HashPassword(newPassword);
        await _context.SaveChangesAsync();

        return Ok(new { message = "Đổi mật khẩu thành công." });
    }

    // Tìm mã hồ sơ khách hàng (CustomerId) liên kết theo số điện thoại nếu tài khoản có vai trò Customer
    private async Task<string?> FindLinkedCustomerIdAsync(User user)
    {
        if (user.Role != UserRole.Customer || string.IsNullOrWhiteSpace(user.Phone))
            return null;

        var userPhoneNorm = NormalizePhone(user.Phone);
        if (string.IsNullOrEmpty(userPhoneNorm))
            return null;

        var customers = await _context.Customers.ToListAsync();
        return customers.FirstOrDefault(c => NormalizePhone(c.Phone) == userPhoneNorm)?.Id;
    }

    // Kiểm tra mật khẩu có đáp ứng quy chuẩn bảo mật (tối thiểu 6 ký tự, có chữ in hoa A-Z và ký tự đặc biệt)
    private static bool IsStrongPassword(string? password)
    {
        if (string.IsNullOrWhiteSpace(password) || password.Length < 6)
            return false;

        var hasUppercase = password.Any(c => c is >= 'A' and <= 'Z');
        var hasSpecialChar = password.Any(c => !char.IsLetterOrDigit(c) && !char.IsWhiteSpace(c));
        return hasUppercase && hasSpecialChar;
    }

    // Chỉ trả về các trường cần hiển thị trong hồ sơ cá nhân.
    private static ProfileDto ToProfileDto(User user, Customer? customer) => new()
    {
        Id = user.Id,
        Username = user.Username,
        Name = user.Name,
        Role = user.Role,
        RoleTitle = user.RoleTitle,
        Phone = user.Phone,
        CustomerId = customer?.Id,
        Address = customer?.Address ?? string.Empty,
        City = customer?.City ?? string.Empty
    };

    // Chuyển đổi Entity User kèm JWT Token sang AuthResponseDto an toàn
    private static AuthResponseDto ToAuthResponseDto(User user, JwtTokenResult tokenResult, string? customerId = null) => new()
    {
        Id = user.Id,
        Username = user.Username,
        Name = user.Name,
        Role = user.Role,
        RoleTitle = user.RoleTitle,
        Phone = user.Phone,
        CustomerId = customerId,
        AccessToken = tokenResult.AccessToken,
        TokenType = "Bearer",
        ExpiresAt = tokenResult.ExpiresAt
    };

    // Chuẩn hóa số điện thoại chỉ giữ lại các chữ số để so sánh chính xác
    private static string NormalizePhone(string? phone)
    {
        if (string.IsNullOrWhiteSpace(phone)) return string.Empty;
        return new string(phone.Where(char.IsDigit).ToArray());
    }

    // Băm mật khẩu an toàn bằng thuật toán PBKDF2-SHA256 kèm Salt ngẫu nhiên 16 byte
    private static string HashPassword(string password)
    {
        var salt = RandomNumberGenerator.GetBytes(16);
        var hash = Rfc2898DeriveBytes.Pbkdf2(password, salt, 100_000, HashAlgorithmName.SHA256, 32);
        return $"PBKDF2${Convert.ToBase64String(salt)}${Convert.ToBase64String(hash)}";
    }

    // Kiểm tra mật khẩu khớp với chuỗi băm trong DB (hỗ trợ cả PBKDF2 mới và SHA-256 hex của tài khoản seed cũ)
    private static bool VerifyPassword(string password, string? storedHash)
    {
        if (string.IsNullOrWhiteSpace(storedHash)) return false;

        if (storedHash.StartsWith("PBKDF2$", StringComparison.Ordinal))
        {
            var parts = storedHash.Split('$');
            if (parts.Length != 3) return false;
            try
            {
                var salt = Convert.FromBase64String(parts[1]);
                var expectedHash = Convert.FromBase64String(parts[2]);
                var actualHash = Rfc2898DeriveBytes.Pbkdf2(password, salt, 100_000, HashAlgorithmName.SHA256, expectedHash.Length);
                return CryptographicOperations.FixedTimeEquals(actualHash, expectedHash);
            }
            catch
            {
                return false;
            }
        }

        // Tương thích ngược với các tài khoản mẫu đã lưu bằng SHA-256 hex 64 ký tự trong Database
        var shaBytes = SHA256.HashData(Encoding.UTF8.GetBytes(password));
        var shaHex = Convert.ToHexString(shaBytes).ToLowerInvariant();
        return CryptographicOperations.FixedTimeEquals(
            Encoding.UTF8.GetBytes(shaHex),
            Encoding.UTF8.GetBytes(storedHash.Trim().ToLowerInvariant())
        );
    }
}
