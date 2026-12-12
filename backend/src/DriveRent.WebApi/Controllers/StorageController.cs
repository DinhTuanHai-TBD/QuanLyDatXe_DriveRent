using System.Net.Http.Headers;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace DriveRent.WebApi.Controllers;

/// <summary>
/// Controller trung gian kết nối trực tiếp với Supabase Storage để lưu trữ và quản lý ảnh xe.
/// Mọi ảnh tải lên từ máy tính/điện thoại sẽ được đẩy thẳng lên Bucket trên Supabase Storage và trả về Public URL để lưu vào DB.
/// Yêu cầu xác thực JWT để chống tải lên hoặc xóa ảnh trái phép.
/// Tuyến đường: /api/storage
/// </summary>
[ApiController]
[Route("api/[controller]")]
[Authorize]
public class StorageController : ControllerBase
{
    private readonly IHttpClientFactory _httpClientFactory;
    private readonly IConfiguration _configuration;

    // Danh sách Bucket hợp lệ trên Supabase Storage (tương ứng tham số folder)
    private static readonly HashSet<string> AllowedBuckets = new(StringComparer.OrdinalIgnoreCase)
    {
        "vehicles",
        "handover",
        "general"
    };

    // Danh sách định dạng ảnh hợp lệ được phép tải lên
    private static readonly HashSet<string> AllowedExtensions = new(StringComparer.OrdinalIgnoreCase)
    {
        ".jpg", ".jpeg", ".png", ".webp"
    };

    // Giới hạn dung lượng tối đa cho mỗi ảnh tải lên (10 MB)
    private const long MaxFileSizeBytes = 10 * 1024 * 1024;

    // Khởi tạo Controller với IHttpClientFactory và cấu hình kết nối Supabase
    public StorageController(IHttpClientFactory httpClientFactory, IConfiguration configuration)
    {
        _httpClientFactory = httpClientFactory;
        _configuration = configuration;
    }

    /// <summary>
    /// Tải lên một file ảnh từ máy tính hoặc điện thoại thẳng lên Supabase Storage (Chỉ Admin, Staff hoặc Kỹ thuật viên).
    /// Phương thức: POST /api/storage/upload?folder=vehicles
    /// </summary>
    [HttpPost("upload")]
    [Authorize(Roles = "Admin,Staff,Technician")]
    [RequestSizeLimit(MaxFileSizeBytes)]
    public async Task<IActionResult> UploadImage(IFormFile? file, [FromQuery] string folder = "vehicles")
    {
        // 1. Kiểm tra file có được gửi lên hay không
        if (file == null || file.Length == 0)
        {
            return BadRequest(new { message = "Vui lòng chọn file ảnh hợp lệ để tải lên." });
        }

        // 2. Kiểm tra giới hạn dung lượng file (tối đa 10 MB)
        if (file.Length > MaxFileSizeBytes)
        {
            return BadRequest(new { message = "Dung lượng ảnh vượt quá giới hạn cho phép (tối đa 10 MB)." });
        }

        // 3. Kiểm tra phần mở rộng và Content-Type của ảnh
        var ext = Path.GetExtension(file.FileName).ToLowerInvariant();
        if (string.IsNullOrEmpty(ext) || !AllowedExtensions.Contains(ext))
        {
            return BadRequest(new { message = "Chỉ hỗ trợ định dạng ảnh JPG, JPEG, PNG hoặc WEBP." });
        }

        var contentType = ext switch
        {
            ".webp" => "image/webp",
            ".png" => "image/png",
            _ => "image/jpeg"
        };

        // 4. Đọc cấu hình Supabase Url và ServiceRoleKey từ appsettings.json
        var supabaseUrl = (_configuration["Supabase:Url"] ?? "").TrimEnd('/');
        var serviceRoleKey = _configuration["Supabase:ServiceRoleKey"] ?? "";
        if (string.IsNullOrWhiteSpace(supabaseUrl) || string.IsNullOrWhiteSpace(serviceRoleKey))
        {
            return StatusCode(500, new { message = "Chưa cấu hình Supabase Storage (Supabase:Url hoặc ServiceRoleKey)." });
        }

        // 5. Chuẩn hóa tên Bucket hợp lệ trên Supabase Storage và sinh tên file duy nhất
        var bucket = AllowedBuckets.Contains(folder) ? folder.ToLowerInvariant() : "vehicles";
        var uniqueFileName = $"{bucket}_{DateTime.UtcNow:yyyyMMddHHmmss}_{Guid.NewGuid():N}"[..36] + ext;

        // 6. Đẩy thẳng luồng dữ liệu file ảnh lên Supabase Storage REST API
        var uploadEndpoint = $"{supabaseUrl}/storage/v1/object/{bucket}/{uniqueFileName}";
        using var client = _httpClientFactory.CreateClient();
        await using var fileStream = file.OpenReadStream();
        using var content = new StreamContent(fileStream);
        content.Headers.ContentType = new MediaTypeHeaderValue(contentType);

        using var request = new HttpRequestMessage(HttpMethod.Post, uploadEndpoint)
        {
            Content = content
        };
        request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", serviceRoleKey);
        request.Headers.Add("apikey", serviceRoleKey);
        request.Headers.Add("x-upsert", "true");

        var response = await client.SendAsync(request);
        if (!response.IsSuccessStatusCode)
        {
            var errBody = await response.Content.ReadAsStringAsync();
            return StatusCode((int)response.StatusCode, new
            {
                message = "Lỗi khi đẩy ảnh lên Supabase Storage.",
                detail = errBody
            });
        }

        // 7. Trả về đường dẫn Public URL trên Supabase Storage để lưu vào Database và hiển thị trực tiếp
        var publicUrl = $"{supabaseUrl}/storage/v1/object/public/{bucket}/{uniqueFileName}";

        return Ok(new
        {
            fileName = uniqueFileName,
            relativePath = $"/storage/v1/object/public/{bucket}/{uniqueFileName}",
            url = publicUrl,
            bucket,
            size = file.Length
        });
    }

    /// <summary>
    /// Xóa một file ảnh khỏi Supabase Storage khi người dùng thay thế hoặc gỡ bỏ ảnh (Chỉ Admin hoặc Nhân viên Staff).
    /// Phương thức: DELETE /api/storage/{folder}/{fileName}
    /// </summary>
    [HttpDelete("{folder}/{fileName}")]
    [Authorize(Roles = "Admin,Staff")]
    public async Task<IActionResult> DeleteImage(string folder, string fileName)
    {
        if (!AllowedBuckets.Contains(folder) || string.IsNullOrWhiteSpace(fileName) || fileName.Contains("..") || fileName.Contains('/') || fileName.Contains('\\'))
        {
            return BadRequest(new { message = "Tên bucket hoặc tên file cần xóa không hợp lệ." });
        }

        var supabaseUrl = (_configuration["Supabase:Url"] ?? "").TrimEnd('/');
        var serviceRoleKey = _configuration["Supabase:ServiceRoleKey"] ?? "";
        if (string.IsNullOrWhiteSpace(supabaseUrl) || string.IsNullOrWhiteSpace(serviceRoleKey))
        {
            return StatusCode(500, new { message = "Chưa cấu hình Supabase Storage." });
        }

        var bucket = folder.ToLowerInvariant();
        var deleteEndpoint = $"{supabaseUrl}/storage/v1/object/{bucket}/{fileName}";

        using var client = _httpClientFactory.CreateClient();
        using var request = new HttpRequestMessage(HttpMethod.Delete, deleteEndpoint);
        request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", serviceRoleKey);
        request.Headers.Add("apikey", serviceRoleKey);

        var response = await client.SendAsync(request);
        if (!response.IsSuccessStatusCode)
        {
            var errBody = await response.Content.ReadAsStringAsync();
            return StatusCode((int)response.StatusCode, new
            {
                message = "Không thể xóa file ảnh trên Supabase Storage.",
                detail = errBody
            });
        }

        return Ok(new { message = "Đã xóa file ảnh trên Supabase Storage thành công." });
    }
}
