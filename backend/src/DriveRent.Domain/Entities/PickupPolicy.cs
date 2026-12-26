using System.Text.Json.Serialization;

namespace DriveRent.Domain.Entities;

/// <summary>Điều kiện khách xác nhận trước khi thanh toán cọc giữ chỗ.</summary>
public sealed class PickupPolicy
{
    [JsonIgnore] public int Id { get; set; } = 1;
    public int Version { get; set; } = 1;
    public int WarningMinutes { get; set; } = 60;
    public int NoShowMinutes { get; set; } = 120;
    public int FullHours { get; set; } = 24;
    public int PartialHours { get; set; } = 12;
    public int FullPercent { get; set; } = 100;
    public int PartialPercent { get; set; } = 50;
    public int LatePercent { get; set; }

    /// <summary>Mốc chờ chung cho quản trị, lịch nhận xe và lịch sử khách hàng.</summary>
    public (DateTime WarningAt, DateTime NoShowAt) Deadlines(DateTime start, int extensionMinutes)
    {
        var due = start.AddMinutes(extensionMinutes);
        return (due.AddMinutes(WarningMinutes), due.AddMinutes(NoShowMinutes));
    }

    /// <summary>Ưu tiên điều kiện đã chốt khi đặt xe, dùng cấu hình cửa hàng cho hợp đồng trực tiếp.</summary>
    public PickupPolicy ForSnapshot(string? snapshot) => string.IsNullOrEmpty(snapshot)
        ? this : System.Text.Json.JsonSerializer.Deserialize<PickupPolicy>(snapshot) ?? this;

    /// <summary>Kiểm tra thứ tự các mốc và tỷ lệ hoàn cọc trước khi lưu.</summary>
    public bool IsValid() =>
        WarningMinutes >= 1 && WarningMinutes < NoShowMinutes && NoShowMinutes <= 1440 &&
        PartialHours >= 1 && PartialHours < FullHours && FullHours <= 720 &&
        LatePercent >= 0 && LatePercent <= PartialPercent && PartialPercent <= FullPercent && FullPercent <= 100;

    /// <summary>Tính trên số tiền giữ chỗ thực thu, làm tròn đến đồng.</summary>
    public decimal Refund(decimal paid, TimeSpan notice)
    {
        var percent = notice >= TimeSpan.FromHours(FullHours) ? FullPercent
            : notice >= TimeSpan.FromHours(PartialHours) ? PartialPercent : LatePercent;
        return Math.Round(paid * percent / 100m, MidpointRounding.AwayFromZero);
    }
}
