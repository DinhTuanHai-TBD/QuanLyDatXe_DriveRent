using DriveRent.Application.Interfaces;
using DriveRent.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace DriveRent.Infrastructure.Data;

/// <summary>
/// Ngữ cảnh cơ sở dữ liệu chính của hệ thống DriveRent (Entity Framework Core DbContext)
/// Kết nối tới Supabase PostgreSQL hoặc In-Memory DB dự phòng
/// </summary>
public class ApplicationDbContext : DbContext, IApplicationDbContext
{
    // Khởi tạo DbContext với các tùy chọn kết nối
    public ApplicationDbContext(DbContextOptions<ApplicationDbContext> options)
        : base(options)
    {
    }

    /// <summary>Bảng phương tiện xe ô tô và xe máy</summary>
    public DbSet<PickupPolicy> PickupPolicies => Set<PickupPolicy>();
    public DbSet<Vehicle> Vehicles => Set<Vehicle>();

    /// <summary>Bảng hồ sơ khách hàng</summary>
    public DbSet<Customer> Customers => Set<Customer>();

    /// <summary>Bảng hợp đồng cho thuê xe</summary>
    public DbSet<RentalContract> RentalContracts => Set<RentalContract>();

    /// <summary>Bảng nhiệm vụ bảo trì bảo dưỡng xe</summary>
    public DbSet<MaintenanceTask> MaintenanceTasks => Set<MaintenanceTask>();

    /// <summary>Bảng đơn đặt xe trực tuyến từ website</summary>
    public DbSet<OnlineBooking> OnlineBookings => Set<OnlineBooking>();

    /// <summary>Bảng tài khoản người dùng nội bộ</summary>
    public DbSet<User> Users => Set<User>();

    /// <summary>
    /// Cấu hình ánh xạ lược đồ thực thể (Entity Mapping) và chuyển đổi kiểu dữ liệu
    /// </summary>
    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        // 1. Cấu hình bảng Vehicle
        modelBuilder.Entity<Vehicle>(entity =>
        {
            entity.HasKey(e => e.Id);
            // Lưu trữ Enum dưới dạng chuỗi (VARCHAR) trong cơ sở dữ liệu PostgreSQL
            entity.Property(e => e.Type).HasConversion<string>();
            entity.Property(e => e.Status).HasConversion<string>();
            // Định dạng độ chính xác tiền tệ cho đơn giá
            entity.Property(e => e.HourlyPrice).HasPrecision(18, 2);
            entity.Property(e => e.DailyPrice).HasPrecision(18, 2);
        });

        // 2. Cấu hình bảng Customer
        modelBuilder.Entity<Customer>(entity =>
        {
            entity.HasKey(e => e.Id);
        });

        // 3. Cấu hình bảng RentalContract và các đối tượng sở hữu (Owned Entities)
        // Không để thao tác trễ ghi đè gia hạn, bàn giao hoặc hủy ở phiên khác.
        modelBuilder.Entity<PickupPolicy>().Property(x => x.Version).IsConcurrencyToken();
        modelBuilder.Entity<RentalContract>().Property(x => x.ExtensionMinutes).IsConcurrencyToken();
        modelBuilder.Entity<RentalContract>().Property(x => x.Status).IsConcurrencyToken();
        modelBuilder.Entity<OnlineBooking>().Property(x => x.ExtensionMinutes).IsConcurrencyToken();
        modelBuilder.Entity<OnlineBooking>().Property(x => x.ContractId).IsConcurrencyToken();
        modelBuilder.Entity<OnlineBooking>().Property(x => x.Status).IsConcurrencyToken();
        modelBuilder.Entity<RentalContract>(entity =>
        {
            entity.HasKey(e => e.Id);
            entity.Property(e => e.PricingType).HasConversion<string>();
            entity.Property(e => e.Status).HasConversion<string>();
            entity.Property(e => e.Rate).HasPrecision(18, 2);
            entity.Property(e => e.Units).HasPrecision(18, 2);
            entity.Property(e => e.BaseRentalFee).HasPrecision(18, 2);
            entity.Property(e => e.Deposit).HasPrecision(18, 2);
            entity.Property(e => e.Discount).HasPrecision(18, 2);
            entity.Property(e => e.PickupLocation).HasMaxLength(500);
            entity.Property(e => e.ReturnLocation).HasMaxLength(500);
            entity.Property(e => e.DeliveryFee).HasPrecision(18, 2);
            entity.Property(e => e.SurchargesTotal).HasPrecision(18, 2);
            entity.Property(e => e.TotalServiceFee).HasPrecision(18, 2);
            entity.Property(e => e.AmountPaid).HasPrecision(18, 2);

            // Khi chạy với cơ sở dữ liệu PostgreSQL (Npgsql), ánh xạ các bản ghi biên bản sang cột JSONB
            if (Database.IsNpgsql())
            {
                entity.OwnsOne(e => e.HandoverRecord, b => b.ToJson());
                entity.OwnsOne(e => e.ReturnRecord, b =>
                {
                    b.ToJson();
                    b.OwnsOne(x => x.Checklist);
                });
                entity.OwnsOne(e => e.FinalSettlement, b => b.ToJson());
            }
            else
            {
                // Khi chạy In-Memory Database phục vụ Unit Test
                entity.OwnsOne(e => e.HandoverRecord);
                entity.OwnsOne(e => e.ReturnRecord, r =>
                {
                    r.Property(x => x.DamageFee).HasPrecision(18, 2);
                    r.OwnsOne(x => x.Checklist);
                });
                entity.OwnsOne(e => e.FinalSettlement, s =>
                {
                    s.Property(x => x.ActualUnitsBilled).HasPrecision(18, 2);
                    s.Property(x => x.UnitRate).HasPrecision(18, 2);
                    s.Property(x => x.ActualRentalFee).HasPrecision(18, 2);
                    s.Property(x => x.SurchargesTotal).HasPrecision(18, 2);
                    s.Property(x => x.DamageFee).HasPrecision(18, 2);
                    s.Property(x => x.Discount).HasPrecision(18, 2);
                    s.Property(x => x.TotalServiceFee).HasPrecision(18, 2);
                    s.Property(x => x.AmountPaid).HasPrecision(18, 2);
                    s.Property(x => x.DepositHeld).HasPrecision(18, 2);
                    s.Property(x => x.DepositDeducted).HasPrecision(18, 2);
                    s.Property(x => x.AdditionalDue).HasPrecision(18, 2);
                    s.Property(x => x.RefundAmount).HasPrecision(18, 2);
                });
            }
        });

        // 4. Cấu hình bảng MaintenanceTask
        modelBuilder.Entity<MaintenanceTask>(entity =>
        {
            entity.HasKey(e => e.Id);
            entity.Property(e => e.Status).HasConversion<string>();
            entity.Property(e => e.Cost).HasPrecision(18, 2);
        });

        // 5. Cấu hình bảng OnlineBooking
        modelBuilder.Entity<OnlineBooking>(entity =>
        {
            entity.HasKey(e => e.Id);
            entity.Property(e => e.PricingType).HasConversion<string>();
            entity.Property(e => e.Status).HasConversion<string>();
            entity.Property(e => e.Units).HasPrecision(18, 2);
            entity.Property(e => e.Rate).HasPrecision(18, 2);
            entity.Property(e => e.RentalFee).HasPrecision(18, 2);
            entity.Property(e => e.DeliveryFee).HasPrecision(18, 2);
            entity.Property(e => e.TotalEstimatedAmount).HasPrecision(18, 2);
            entity.Property(e => e.BookingDepositRequired).HasPrecision(18, 2);
            entity.Property(e => e.BookingDepositPaid).HasPrecision(18, 2);
            entity.Property(e => e.RemainingAmountDue).HasPrecision(18, 2);
            entity.Property(e => e.SecurityDepositOnPickup).HasPrecision(18, 2);
        });

        // 6. Cấu hình bảng User
        modelBuilder.Entity<User>(entity =>
        {
            entity.HasKey(e => e.Id);
            entity.Property(e => e.Role).HasConversion<string>();
            // Cho phép PasswordHash nhận giá trị NULL để tương thích với Supabase Database
            entity.Property(e => e.PasswordHash).IsRequired(false);
        });
    }
}
