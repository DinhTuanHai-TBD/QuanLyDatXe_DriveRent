using DriveRent.Domain.Enums;

namespace DriveRent.Application.Services;

/// <summary>Quy tắc tính tiền dùng chung cho đặt xe và hợp đồng.</summary>
internal static class RentalPricing
{
    private const int DaysPerMonth = 30;

    /// <summary>Chốt giá gói mới. Giá tháng bằng 22 ngày, làm tròn đến 100.000 đồng như bảng giá khách hàng.</summary>
    public static (decimal Units, decimal Rate) Quote(TimeSpan duration, PricingType type, decimal dailyPrice)
    {
        var rate = type switch
        {
            PricingType.Daily => dailyPrice,
            PricingType.Monthly => Math.Round(dailyPrice * 22m / 100000m, MidpointRounding.AwayFromZero) * 100000m,
            _ => throw new ArgumentException("Chỉ hỗ trợ thuê theo ngày hoặc theo tháng.")
        };
        return (BillableUnits(duration, type), rate);
    }

    /// <summary>Làm tròn lên theo kỳ thuê, giữ cách tính theo giờ khi xử lý hợp đồng cũ.</summary>
    public static decimal BillableUnits(TimeSpan duration, PricingType type)
    {
        var ticksPerUnit = type switch
        {
            PricingType.Monthly => DaysPerMonth * TimeSpan.TicksPerDay,
            PricingType.Daily => TimeSpan.TicksPerDay,
            PricingType.Hourly => TimeSpan.TicksPerHour,
            _ => throw new ArgumentException("Gói thuê không hợp lệ.")
        };
        return Math.Max(1m, Math.Ceiling((decimal)duration.Ticks / ticksPerUnit));
    }
}
