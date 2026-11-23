using DriveRent.Domain.Enums;

namespace DriveRent.Application.DTOs;

public class LoginRequest
{
    public string Username { get; set; } = string.Empty;
    public string Password { get; set; } = string.Empty;
}

public class UserDto
{
    public string Id { get; set; } = string.Empty;
    public string Username { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public UserRole Role { get; set; }
    public string RoleTitle { get; set; } = string.Empty;
    public string Phone { get; set; } = string.Empty;
}
