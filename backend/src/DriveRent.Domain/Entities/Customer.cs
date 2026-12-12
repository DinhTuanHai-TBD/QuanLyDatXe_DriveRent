namespace DriveRent.Domain.Entities;

/// <summary>
/// Thực thể Khách hàng thuê xe trong cơ sở dữ liệu
/// </summary>
public class Customer
{
    /// <summary>Mã định danh duy nhất của khách hàng (ví dụ: CUST-01)</summary>
    public string Id { get; set; } = string.Empty;

    /// <summary>Họ và tên đầy đủ của khách hàng</summary>
    public string FullName { get; set; } = string.Empty;

    /// <summary>Số điện thoại liên hệ</summary>
    public string Phone { get; set; } = string.Empty;

    /// <summary>Số Căn cước công dân (CCCD) hoặc Hộ chiếu</summary>
    public string IdentityNumber { get; set; } = string.Empty;

    /// <summary>Số Giấy phép lái xe (GPLX)</summary>
    public string DriverLicense { get; set; } = string.Empty;

    /// <summary>Địa chỉ thường trú hoặc địa chỉ khách sạn lưu trú</summary>
    public string Address { get; set; } = string.Empty;

    /// <summary>Tỉnh / Thành phố</summary>
    public string City { get; set; } = "Nha Trang";

    /// <summary>Tổng số lần khách đã thuê xe tại cửa hàng</summary>
    public int RentalCount { get; set; } = 1;

    /// <summary>Điểm uy tín đánh giá khách hàng (thang 1 - 5 sao)</summary>
    public int Rating { get; set; } = 5;

    /// <summary>Ghi chú riêng về thói quen, độ cẩn thận của khách hàng</summary>
    public string? Notes { get; set; }

    /// <summary>Ảnh chụp mặt trước CCCD / Hộ chiếu</summary>
    public string? IdCardFrontImage { get; set; }

    /// <summary>Ảnh chụp Giấy phép lái xe</summary>
    public string? DriverLicenseImage { get; set; }
}
