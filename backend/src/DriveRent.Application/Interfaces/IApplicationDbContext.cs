using DriveRent.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace DriveRent.Application.Interfaces;

/// <summary>
/// Giao diện trừu tượng hóa ngữ cảnh cơ sở dữ liệu (DbContext Interface)
/// Tuân thủ nguyên lý Dependency Inversion trong Clean Architecture, giúp tầng Application không phụ thuộc vào tầng Infrastructure
/// </summary>
public interface IApplicationDbContext
{
    /// <summary>Tập hợp dữ liệu phương tiện (Xe ô tô và xe máy)</summary>
    DbSet<PickupPolicy> PickupPolicies { get; }
    DbSet<Vehicle> Vehicles { get; }

    /// <summary>Tập hợp dữ liệu hồ sơ khách hàng thuê xe</summary>
    DbSet<Customer> Customers { get; }

    /// <summary>Tập hợp dữ liệu hợp đồng cho thuê xe</summary>
    DbSet<RentalContract> RentalContracts { get; }

    /// <summary>Tập hợp dữ liệu công việc bảo trì, bảo dưỡng xe</summary>
    DbSet<MaintenanceTask> MaintenanceTasks { get; }

    /// <summary>Tập hợp dữ liệu đơn đặt xe trực tuyến từ website</summary>
    DbSet<OnlineBooking> OnlineBookings { get; }

    /// <summary>Tập hợp dữ liệu người dùng và phân quyền nhân sự</summary>
    DbSet<User> Users { get; }

    /// <summary>Lưu các thay đổi vào cơ sở dữ liệu bất đồng bộ</summary>
    Task<int> SaveChangesAsync(CancellationToken cancellationToken = default);
}
