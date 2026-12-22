using Microsoft.Extensions.Caching.Memory;

namespace DriveRent.WebApi.Services;

/// <summary>Theo dõi từng phiên JWT riêng biệt, không lưu mã truy cập hay dữ liệu người dùng.</summary>
public sealed class SessionActivity(IMemoryCache cache, TimeProvider clock)
{
    private static readonly TimeSpan IdleLimit = TimeSpan.FromMinutes(30);
    private readonly object _gate = new();

    /// <summary>Chỉ thao tác chủ động mới đặt lại thời gian chờ. Các yêu cầu nền chỉ kiểm tra phiên.</summary>
    public bool Check(string sessionId, DateTime validFromUtc, bool recordActivity = false)
    {
        if (string.IsNullOrWhiteSpace(sessionId)) return false;

        // Khi chưa có hoạt động hoặc máy chủ vừa khởi động lại, lấy mốc ban đầu từ JWT đã xác thực.
        var key = $"session-activity:{sessionId}";
        lock (_gate)
        {
            var now = clock.GetUtcNow();
            var last = cache.TryGetValue(key, out DateTimeOffset value)
                ? value
                : new DateTimeOffset(validFromUtc, TimeSpan.Zero);
            if (now - last >= IdleLimit) return false;

            if (recordActivity)
                cache.Set(key, now, IdleLimit);
            return true;
        }
    }
}
