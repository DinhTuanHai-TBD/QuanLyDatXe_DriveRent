using DriveRent.Application.DTOs;
using DriveRent.Application.Interfaces;
using DriveRent.Domain.Entities;
using DriveRent.Domain.Enums;
using Microsoft.EntityFrameworkCore;

namespace DriveRent.Application.Services;

/// <summary>
/// Giao diện định nghĩa các nghiệp vụ cốt lõi của quy trình vòng đời Hợp đồng thuê xe
/// </summary>
public interface IContractService
{
    /// <summary>Lấy danh sách hợp đồng (hỗ trợ lọc theo trạng thái)</summary>
    Task<List<RentalContract>> GetAllAsync(ContractStatus? status = null);

    /// <summary>Lấy thông tin chi tiết hợp đồng theo mã Id</summary>
    Task<RentalContract?> GetByIdAsync(string id);

    /// <summary>Tạo hợp đồng thuê xe mới</summary>
    Task<RentalContract> CreateAsync(CreateContractRequest request, string? performedBy = null);

    /// <summary>Lập biên bản bàn giao xe cho khách hàng</summary>
    Task<RentalContract> HandoverAsync(string contractId, HandoverRequest request);

    /// <summary>Lập biên bản nhận lại xe và kiểm tra hiện trạng</summary>
    Task<RentalContract> ReturnAsync(string contractId, ReturnRequest request);

    /// <summary>Quyết toán, tính tiền hoàn cọc / thu thêm và thanh lý hợp đồng</summary>
    Task<RentalContract> SettleAsync(string contractId, SettlementRequest request);

    /// <summary>Gia hạn thời gian thuê hợp đồng đang hiệu lực (kèm kiểm tra trùng lịch và tính lại cước phí)</summary>
    Task<RentalContract> ExtendAsync(string contractId, ExtendContractRequest request, string? performedBy = null);

    /// <summary>Hủy hợp đồng thuê xe chưa bàn giao và đồng bộ trạng thái phương tiện / đơn đặt liên kết</summary>
    Task<RentalContract> CancelAsync(string contractId, CancelContractRequest request, string? performedBy = null);
}

/// <summary>
/// Lớp triển khai nghiệp vụ Hợp đồng thuê xe
/// </summary>
public class ContractService : IContractService
{
    private readonly IApplicationDbContext _context;
    private readonly IVehicleService _vehicleService;

    // Khởi tạo dịch vụ với DbContext và VehicleService
    public ContractService(IApplicationDbContext context, IVehicleService vehicleService)
    {
        _context = context;
        _vehicleService = vehicleService;
    }

    /// <summary>
    /// Lấy danh sách hợp đồng, sắp xếp theo thứ tự mới nhất lên đầu
    /// </summary>
    public async Task<List<RentalContract>> GetAllAsync(ContractStatus? status = null)
    {
        var query = _context.RentalContracts.AsQueryable();
        if (status.HasValue)
            query = query.Where(c => c.Status == status.Value);

        var contracts = await query.AsNoTracking().OrderByDescending(c => c.CreatedAt).ToListAsync();
        await PopulatePickupDeadlinesAsync(contracts);
        return contracts;
    }

    /// <summary>
    /// Tìm kiếm hợp đồng theo mã định danh
    /// </summary>
    public async Task<RentalContract?> GetByIdAsync(string id)
    {
        var contract = await _context.RentalContracts.AsNoTracking().FirstOrDefaultAsync(c => c.Id == id);
        if (contract != null) await PopulatePickupDeadlinesAsync([contract]);
        return contract;
    }

    /// <summary>Đọc chính sách theo lô cho hợp đồng chờ nhận xe, tránh truy vấn riêng từng dòng.</summary>
    private async Task PopulatePickupDeadlinesAsync(IEnumerable<RentalContract> contracts)
    {
        var waiting = contracts.Where(c => c.Status == ContractStatus.Confirmed).ToArray();
        if (waiting.Length == 0) return;
        var ids = waiting.Select(c => c.Id).ToArray();
        var current = await _context.PickupPolicies.AsNoTracking().SingleAsync(p => p.Id == 1);
        var snapshots = await _context.OnlineBookings.AsNoTracking()
            .Where(b => b.ContractId != null && ids.Contains(b.ContractId) && b.PolicySnapshot != null)
            .Select(b => new { b.ContractId, b.PolicySnapshot })
            .ToDictionaryAsync(b => b.ContractId!, b => b.PolicySnapshot);
        foreach (var contract in waiting)
            contract.SetPickupDeadlines(current.ForSnapshot(snapshots.GetValueOrDefault(contract.Id)));
    }

    /// <summary>
    /// Tạo hợp đồng thuê xe mới:
    /// - Kiểm tra tồn tại và tính khả dụng của phương tiện
    /// - Tạo mới hồ sơ khách hàng nếu là khách mới
    /// - Tính số ngày hoặc tháng thuê, tiền cọc và tổng tiền dịch vụ
    /// </summary>
    public async Task<RentalContract> CreateAsync(CreateContractRequest request, string? performedBy = null)
    {
        var startUtc = EnsureUtc(request.StartDate);
        var endUtc = EnsureUtc(request.EndDate);
        if (endUtc <= startUtc)
            throw new ArgumentException("Thời điểm kết thúc hợp đồng phải sau thời điểm bắt đầu.");

        // Hợp đồng từ ứng dụng cũ có thể bỏ qua cả hai địa điểm.
        var pickup = request.PickupLocation?.Trim();
        var dropoff = request.ReturnLocation?.Trim() ?? pickup;
        if (pickup is { Length: 0 or > 500 } || dropoff is { Length: 0 or > 500 } ||
            (pickup is null && (dropoff is not null || request.DeliveryFee > 0)))
            throw new ArgumentException("Vui lòng nhập đúng địa điểm nhận và trả xe (tối đa 500 ký tự).");

        // Kiểm tra trước khi tạo khách, không cộng phí giao nhận lần nữa khi quyết toán.
        if (request.DeliveryFee is < 0 or > 1_000_000_000 || request.DeliveryFee % 1 != 0 ||
            request.OtherSurcharges is < 0 or > 1_000_000_000 || request.OtherSurcharges % 1 != 0)
            throw new ArgumentException("Phí giao nhận và tổng phụ phí khác phải là số nguyên từ 0 đến 1 tỷ đồng.");
        var surcharges = request.DeliveryFee + request.OtherSurcharges;

        // 1. Kiểm tra xe có tồn tại không
        var vehicle = await _context.Vehicles.FirstOrDefaultAsync(v => v.Id == request.VehicleId)
            ?? throw new ArgumentException("Không tìm thấy phương tiện.");

        // Kiểm tra gói và tính phí trước khi tạo hồ sơ khách hàng.
        var (units, rate) = RentalPricing.Quote(endUtc - startUtc, request.PricingType, vehicle.DailyPrice);

        // 2. Kiểm tra xem xe có bị trùng lịch trong khoảng thời gian này không
        var avail = await _vehicleService.CheckAvailabilityAsync(request.VehicleId, startUtc, endUtc);
        if (!avail.Available)
            throw new InvalidOperationException(avail.ConflictReason ?? "Xe không khả dụng");

        // 3. Xử lý thông tin khách hàng: Dùng mã có sẵn hoặc tự động tạo khách mới
        string customerId = request.CustomerId ?? string.Empty;
        if (string.IsNullOrWhiteSpace(customerId))
        {
            customerId = $"CUST-{Guid.NewGuid().ToString("N")[..6].ToUpperInvariant()}";
            var newCustomer = new Customer
            {
                Id = customerId,
                FullName = request.CustomerName ?? "Khách hàng mới",
                Phone = request.CustomerPhone ?? "",
                IdentityNumber = request.IdentityNumber ?? "",
                DriverLicense = request.DriverLicense ?? "",
                Address = request.CustomerAddress ?? "Khách sạn nội thành"
            };
            _context.Customers.Add(newCustomer);
        }

        // 4. Tính tiền thuê theo đơn giá của gói đã chọn.
        var baseRentalFee = units * rate;
        // Tiền đặt cọc mặc định: 5.000.000đ cho ô tô, 1.000.000đ cho xe máy (nếu chưa chỉ định)
        var deposit = request.Deposit > 0 ? request.Deposit : (vehicle.Type == VehicleType.Car ? 5000000m : 1000000m);
        var totalServiceFee = Math.Max(0, baseRentalFee + surcharges - request.Discount);

        // 5. Khởi tạo thực thể hợp đồng và lưu vào CSDL
        var contract = new RentalContract
        {
            Id = $"HD-{DateTime.UtcNow:yyyy}-{Guid.NewGuid().ToString("N")[..6].ToUpperInvariant()}",
            VehicleId = request.VehicleId,
            CustomerId = customerId,
            PricingType = request.PricingType,
            Status = ContractStatus.Confirmed,
            StartDate = startUtc,
            EndDate = endUtc,
            Rate = rate,
            Units = units,
            BaseRentalFee = baseRentalFee,
            Deposit = deposit,
            Discount = request.Discount,
            PickupLocation = pickup,
            ReturnLocation = dropoff,
            DeliveryFee = request.DeliveryFee,
            SurchargesTotal = surcharges,
            TotalServiceFee = totalServiceFee,
            AmountPaid = request.InitialAmountPaid,
            Note = request.Note,
            CreatedAt = DateTime.UtcNow,
            CreatedBy = string.IsNullOrWhiteSpace(performedBy) ? "Hệ thống" : performedBy.Trim()
        };

        contract.SetPickupDeadlines(await _context.PickupPolicies.AsNoTracking().SingleAsync(p => p.Id == 1));
        _context.RentalContracts.Add(contract);
        await _context.SaveChangesAsync();
        return contract;
    }

    /// <summary>
    /// Thực hiện Bàn giao xe:
    /// - Lưu thông tin biên bản giao xe (km, xăng, vật dụng, ảnh)
    /// - Cập nhật trạng thái hợp đồng và phương tiện sang "Rented" (Đang thuê)
    /// </summary>
    public async Task<RentalContract> HandoverAsync(string contractId, HandoverRequest request)
    {
        var contract = await _context.RentalContracts.FirstOrDefaultAsync(c => c.Id == contractId)
            ?? throw new ArgumentException("Hợp đồng không tồn tại");

        if (contract.Status != ContractStatus.Confirmed)
            throw new ArgumentException("Chỉ có thể giao xe cho hợp đồng đã xác nhận và chưa bàn giao.");

        // Đối chiếu giờ máy chủ với hạn đã cộng gia hạn, kể cả khi biểu mẫu mở từ trước.
        await PopulatePickupDeadlinesAsync([contract]);
        var now = DateTime.UtcNow;
        if (now >= EnsureUtc(contract.EndDate))
            throw new ArgumentException("Đã hết thời gian thuê. Không thể bàn giao xe.");
        if (contract.NoShowAt is not DateTime deadline || now >= EnsureUtc(deadline))
            throw new ArgumentException("Đã quá hạn nhận xe. Không thể bàn giao xe.");

        var vehicle = await _context.Vehicles.FirstOrDefaultAsync(v => v.Id == contract.VehicleId)
            ?? throw new ArgumentException("Phương tiện không tồn tại");

        contract.Status = ContractStatus.Rented;
        contract.HandoverRecord = new HandoverRecord
        {
            ActualTime = EnsureUtc(request.ActualTime),
            Odometer = request.Odometer > 0 ? request.Odometer : vehicle.CurrentOdometer,
            FuelLevel = request.FuelLevel,
            Accessories = request.Accessories,
            Notes = request.Notes,
            Photos = request.Photos,
            PerformedBy = request.PerformedBy
        };

        // Đồng bộ số km và mức xăng vào thông tin hiện tại của xe
        vehicle.Status = VehicleStatus.Rented;
        vehicle.CurrentOdometer = contract.HandoverRecord.Odometer;
        vehicle.FuelLevel = contract.HandoverRecord.FuelLevel;

        await _context.SaveChangesAsync();
        return contract;
    }

    /// <summary>
    /// Thực hiện Nhận trả xe:
    /// - Ghi nhận số km lúc trả, mức xăng còn lại, biên bản nghiệm thu hư tổn và phụ phí hư hỏng
    /// - Chuyển trạng thái hợp đồng sang "PendingSettlement" (Chờ quyết toán)
    /// </summary>
    public async Task<RentalContract> ReturnAsync(string contractId, ReturnRequest request)
    {
        var contract = await _context.RentalContracts.FirstOrDefaultAsync(c => c.Id == contractId)
            ?? throw new ArgumentException("Hợp đồng không tồn tại");

        // Không cho thao tác từ màn hình cũ khôi phục hợp đồng khách không đến.
        if (contract.Status == ContractStatus.Cancelled)
            throw new ArgumentException("Hợp đồng đã hủy.");

        var vehicle = await _context.Vehicles.FirstOrDefaultAsync(v => v.Id == contract.VehicleId)
            ?? throw new ArgumentException("Phương tiện không tồn tại");

        contract.Status = ContractStatus.PendingSettlement;
        contract.ReturnRecord = new ReturnRecord
        {
            ActualTime = EnsureUtc(request.ActualTime),
            Odometer = request.Odometer,
            FuelLevel = request.FuelLevel,
            Checklist = request.Checklist,
            DamageNotes = request.DamageNotes,
            DamageFee = request.DamageFee,
            Photos = request.Photos,
            PostStatus = request.PostStatus,
            PerformedBy = request.PerformedBy
        };

        // Cập nhật số km và xăng của xe sau khi nhận lại
        vehicle.CurrentOdometer = request.Odometer;
        vehicle.FuelLevel = request.FuelLevel;

        await _context.SaveChangesAsync();
        return contract;
    }

    /// <summary>
    /// Quyết toán và Thanh lý hợp đồng:
    /// - Tính toán thời gian thuê thực tế dựa trên thời điểm giao và nhận xe
    /// - Tính phụ phí, tiền thuê thực tế, tiền hư hỏng, tiền cọc khấu trừ, tiền hoàn lại hoặc thu thêm
    /// - Cập nhật trạng thái hợp đồng sang "Completed" và trả xe về trạng thái sẵn sàng
    /// </summary>
    public async Task<RentalContract> SettleAsync(string contractId, SettlementRequest request)
    {
        var contract = await _context.RentalContracts.FirstOrDefaultAsync(c => c.Id == contractId)
            ?? throw new ArgumentException("Hợp đồng không tồn tại");

        // Không cho thao tác từ màn hình cũ khôi phục hợp đồng khách không đến.
        if (contract.Status == ContractStatus.Cancelled)
            throw new ArgumentException("Hợp đồng đã hủy.");

        var vehicle = await _context.Vehicles.FirstOrDefaultAsync(v => v.Id == contract.VehicleId)
            ?? throw new ArgumentException("Phương tiện không tồn tại");

        // 1. Xác định mốc thời gian thực tế bắt đầu và kết thúc
        var actualStart = contract.HandoverRecord?.ActualTime ?? contract.StartDate;
        var actualEnd = contract.ReturnRecord?.ActualTime ?? DateTime.UtcNow;

        var actualUnits = RentalPricing.BillableUnits(actualEnd - actualStart, contract.PricingType);

        // 2. Tính toán tổng chi phí dịch vụ thực tế
        var actualRentalFee = actualUnits * contract.Rate;
        var damageFee = contract.ReturnRecord?.DamageFee ?? 0;
        var totalServiceFee = Math.Max(0, actualRentalFee + contract.SurchargesTotal + damageFee - contract.Discount);

        // 3. Xử lý bài toán tiền cọc: Tách bạch rõ ràng tiền cọc và tiền dịch vụ
        var depositHeld = contract.Deposit;
        var amountPaid = contract.AmountPaid;
        var remainingDue = totalServiceFee - amountPaid;

        decimal depositDeducted = 0;
        decimal additionalDue = 0;
        decimal refundAmount = 0;

        if (remainingDue > 0)
        {
            // Khách còn thiếu tiền dịch vụ
            if (request.DeductFromDeposit)
            {
                // Khấu trừ trực tiếp từ tiền cọc
                depositDeducted = Math.Min(depositHeld, remainingDue);
                additionalDue = Math.Max(0, remainingDue - depositHeld);
                refundAmount = Math.Max(0, depositHeld - remainingDue);
            }
            else
            {
                // Khách thanh toán riêng, hoàn trả nguyên vẹn tiền cọc
                depositDeducted = 0;
                additionalDue = remainingDue;
                refundAmount = depositHeld;
            }
        }
        else
        {
            // Khách đã trả đủ tiền dịch vụ trước đó
            depositDeducted = 0;
            additionalDue = 0;
            refundAmount = depositHeld + Math.Abs(remainingDue);
        }

        // 4. Lưu biên bản quyết toán hoàn tất (FinalSettlement)
        contract.FinalSettlement = new FinalSettlement
        {
            ActualUnitsBilled = actualUnits,
            PricingType = contract.PricingType,
            UnitRate = contract.Rate,
            ActualRentalFee = actualRentalFee,
            SurchargesTotal = contract.SurchargesTotal,
            DamageFee = damageFee,
            Discount = contract.Discount,
            TotalServiceFee = totalServiceFee,
            AmountPaid = amountPaid,
            DepositHeld = depositHeld,
            DepositDeducted = depositDeducted,
            AdditionalDue = additionalDue,
            RefundAmount = refundAmount,
            SettledAt = DateTime.UtcNow,
            SettledBy = request.SettledBy,
            PaymentMethod = request.PaymentMethod
        };

        contract.Status = ContractStatus.Completed;

        // 5. Cập nhật trạng thái xe sau trả (Sẵn sàng hoặc cần đưa đi bảo dưỡng)
        vehicle.Status = contract.ReturnRecord?.PostStatus ?? VehicleStatus.Available;

        await _context.SaveChangesAsync();
        return contract;
    }

    /// <summary>
    /// Gia hạn hợp đồng thuê xe đang hiệu lực (Confirmed hoặc Rented):
    /// - Kiểm tra trùng lịch cho khoảng thời gian kéo dài [EndDate cũ -> NewEndDate]
    /// - Tự động tính lại số đơn vị thuê (giờ/ngày), cước thuê cơ bản và tổng tiền dịch vụ
    /// </summary>
    public async Task<RentalContract> ExtendAsync(string contractId, ExtendContractRequest request, string? performedBy = null)
    {
        var contract = await _context.RentalContracts.FirstOrDefaultAsync(c => c.Id == contractId)
            ?? throw new KeyNotFoundException("Không tìm thấy hợp đồng cần gia hạn.");

        if (contract.Status != ContractStatus.Confirmed && contract.Status != ContractStatus.Rented)
        {
            throw new ArgumentException("Chỉ có thể gia hạn hợp đồng đang ở trạng thái Đã xác nhận (Confirmed) hoặc Đang thuê (Rented).");
        }

        var newEndUtc = EnsureUtc(request.NewEndDate);
        var currentEndUtc = EnsureUtc(contract.EndDate);
        if (newEndUtc <= currentEndUtc)
        {
            throw new ArgumentException("Thời điểm trả xe mới phải muộn hơn thời điểm trả xe hiện tại của hợp đồng.");
        }

        if (request.AdditionalDiscount < 0 || request.AdditionalPayment < 0)
        {
            throw new ArgumentException("Số tiền giảm giá bổ sung và số tiền thanh toán thêm không được âm.");
        }

        // Kiểm tra trùng lịch trong khung thời gian gia hạn (bỏ qua chính hợp đồng hiện tại)
        var avail = await _vehicleService.CheckAvailabilityAsync(
            contract.VehicleId,
            currentEndUtc,
            newEndUtc,
            excludeContractId: contract.Id);

        if (!avail.Available)
        {
            throw new InvalidOperationException(avail.ConflictReason ?? "Không thể gia hạn vì xe đã có lịch đặt khác trong khoảng thời gian này.");
        }

        // Tính lại số đơn vị tính phí và tổng cước dịch vụ theo thời lượng tổng mới
        var startUtc = EnsureUtc(contract.StartDate);
        var duration = newEndUtc - startUtc;
        var newUnits = RentalPricing.BillableUnits(duration, contract.PricingType);

        var newBaseFee = newUnits * contract.Rate;
        await PopulatePickupDeadlinesAsync([contract]);
        contract.EndDate = newEndUtc;
        contract.Units = newUnits;
        contract.BaseRentalFee = newBaseFee;
        contract.Discount += request.AdditionalDiscount;
        contract.TotalServiceFee = Math.Max(0, newBaseFee + contract.SurchargesTotal - contract.Discount);
        contract.AmountPaid += request.AdditionalPayment;

        var actor = string.IsNullOrWhiteSpace(performedBy) ? "Nhân viên" : performedBy.Trim();
        var reasonPart = string.IsNullOrWhiteSpace(request.Reason) ? string.Empty : $" - Lý do: {request.Reason.Trim()}";
        var extendLog = $"[Gia hạn {currentEndUtc:dd/MM HH:mm} -> {newEndUtc:dd/MM HH:mm} bởi {actor}{reasonPart}]";
        contract.Note = string.IsNullOrWhiteSpace(contract.Note) ? extendLog : $"{contract.Note}\n{extendLog}";

        await _context.SaveChangesAsync();
        return contract;
    }

    /// <summary>
    /// Hủy hợp đồng thuê xe chưa bàn giao (Draft hoặc Confirmed):
    /// - Từ chối hủy nếu xe đã bàn giao (Rented), chờ quyết toán hoặc đã hoàn tất
    /// - Đồng bộ lại trạng thái đơn đặt online liên kết (nếu có) và giải phóng xe
    /// </summary>
    public async Task<RentalContract> CancelAsync(string contractId, CancelContractRequest request, string? performedBy = null)
    {
        var contract = await _context.RentalContracts.FirstOrDefaultAsync(c => c.Id == contractId)
            ?? throw new KeyNotFoundException("Không tìm thấy hợp đồng cần hủy.");

        if (contract.Status == ContractStatus.Cancelled)
        {
            throw new ArgumentException("Hợp đồng này đã được hủy trước đó.");
        }

        if (contract.Status != ContractStatus.Draft && contract.Status != ContractStatus.Confirmed)
        {
            throw new ArgumentException("Không thể hủy hợp đồng đã bàn giao xe hoặc đã quyết toán. Vui lòng thực hiện quy trình nhận trả xe.");
        }

        // Dùng chung thời điểm cho hợp đồng và đơn liên kết, kể cả khi sát mốc hoàn cọc.
        var cancelledAt = DateTime.UtcNow;
        contract.CancelledAt = cancelledAt;
        contract.Status = ContractStatus.Cancelled;

        var actor = string.IsNullOrWhiteSpace(performedBy) ? "Nhân viên" : performedBy.Trim();
        var reasonText = string.IsNullOrWhiteSpace(request.Reason) ? "Không nêu lý do" : request.Reason.Trim();
        var cancelLog = $"[Hủy hợp đồng lúc {DateTime.UtcNow:dd/MM/yyyy HH:mm} UTC bởi {actor} - Lý do: {reasonText}]";
        contract.Note = string.IsNullOrWhiteSpace(contract.Note) ? cancelLog : $"{contract.Note}\n{cancelLog}";

        // Đồng bộ trạng thái đơn đặt online liên kết với hợp đồng này (nếu có)
        var linkedBooking = await _context.OnlineBookings.FirstOrDefaultAsync(b => b.ContractId == contract.Id);
        if (linkedBooking != null && linkedBooking.Status != BookingStatus.Cancelled && linkedBooking.Status != BookingStatus.Refunded)
        {
            linkedBooking.NoShow = contract.NoShow;
            linkedBooking.ApplyCancellation(cancelledAt);
            linkedBooking.Notes = string.IsNullOrWhiteSpace(linkedBooking.Notes)
                ? cancelLog
                : $"{linkedBooking.Notes}\n{cancelLog}";
        }

        // Giải phóng xe nếu xe không nằm trong hợp đồng Rented khác và không đang bảo dưỡng
        var vehicle = await _context.Vehicles.FirstOrDefaultAsync(v => v.Id == contract.VehicleId);
        if (vehicle != null && vehicle.Status != VehicleStatus.Maintenance)
        {
            var hasOtherRented = await _context.RentalContracts
                .AnyAsync(c => c.VehicleId == vehicle.Id && c.Id != contract.Id && c.Status == ContractStatus.Rented);
            if (!hasOtherRented)
            {
                vehicle.Status = VehicleStatus.Available;
            }
        }

        await _context.SaveChangesAsync();
        return contract;
    }

    // Chuẩn hóa DateTime sang UTC để tương thích an toàn với PostgreSQL timestamptz
    private static DateTime EnsureUtc(DateTime dt) => dt.Kind switch
    {
        DateTimeKind.Utc => dt,
        DateTimeKind.Local => dt.ToUniversalTime(),
        _ => DateTime.SpecifyKind(dt, DateTimeKind.Utc)
    };
}
