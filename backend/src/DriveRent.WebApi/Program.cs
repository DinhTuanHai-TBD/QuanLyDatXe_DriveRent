using System.Text;
using System.Text.Json;
using System.Text.Json.Serialization;
using DriveRent.Application.Interfaces;
using DriveRent.Application.Services;
using DriveRent.Infrastructure.Data;
using DriveRent.WebApi.Services;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using Microsoft.OpenApi.Models;

// Khởi tạo đối tượng WebApplicationBuilder để cấu hình dịch vụ và ứng dụng
var builder = WebApplication.CreateBuilder(args);

// 1. Đăng ký các Controllers và cấu hình tuần tự hóa JSON (chuyển đổi Enum sang String, bỏ qua giá trị null)
builder.Services.AddControllers()
    .AddJsonOptions(options =>
    {
        // Chuyển đổi các Enum sang chuỗi (string) trong phản hồi JSON để Frontend dễ dàng xử lý
        options.JsonSerializerOptions.Converters.Add(new JsonStringEnumConverter());
        // Không ghi các trường có giá trị null ra chuỗi JSON nhằm tối ưu dung lượng truyền tải
        options.JsonSerializerOptions.DefaultIgnoreCondition = JsonIgnoreCondition.WhenWritingNull;
    });

// 2. Cấu hình DbContext kết nối cơ sở dữ liệu (Hỗ trợ PostgreSQL Supabase hoặc InMemory dự phòng)
var dbProvider = builder.Configuration["DatabaseProvider"] ?? "Supabase";
var supabaseConnection = builder.Configuration.GetConnectionString("SupabaseConnection");

builder.Services.AddDbContext<ApplicationDbContext>(options =>
{
    // Sử dụng PostgreSQL nếu nhà cung cấp là Supabase và có chuỗi kết nối hợp lệ
    if (dbProvider.Equals("Supabase", StringComparison.OrdinalIgnoreCase) && !string.IsNullOrWhiteSpace(supabaseConnection))
    {
        options.UseNpgsql(supabaseConnection)
               .UseSnakeCaseNamingConvention(); // Tự động ánh xạ PascalCase của C# sang snake_case của PostgreSQL
    }
    else
    {
        // Sử dụng In-Memory Database làm phương án dự phòng khi chưa có DB
        options.UseInMemoryDatabase("DriveRentDb");
    }
});

// Đăng ký interface IApplicationDbContext để Controller và Service có thể Inject DbContext mà không phụ thuộc trực tiếp vào tầng Infrastructure
builder.Services.AddScoped<IApplicationDbContext>(sp => sp.GetRequiredService<ApplicationDbContext>());

// 3. Đăng ký các dịch vụ nghiệp vụ, JWT Token Service và HttpClient để kết nối Supabase Storage
builder.Services.AddHttpClient();
builder.Services.AddScoped<IJwtTokenService, JwtTokenService>();         // Phát hành JWT Access Token cho đăng nhập / đăng ký
builder.Services.AddScoped<IVehicleService, VehicleService>();           // Quản lý nghiệp vụ phương tiện
builder.Services.AddScoped<IContractService, ContractService>();         // Quản lý hợp đồng, giao nhận xe, quyết toán
builder.Services.AddScoped<IMaintenanceService, MaintenanceService>();   // Quản lý bảo trì, bảo dưỡng xe
builder.Services.AddScoped<IBookingService, BookingService>();           // Quản lý đặt xe trực tuyến

// 4. Cấu hình xác thực JWT Bearer và phân quyền RBAC theo vai trò (Admin, Staff, Technician, Customer)
builder.Services.AddMemoryCache();
builder.Services.AddSingleton(TimeProvider.System);
builder.Services.AddSingleton<SessionActivity>();
var jwtSecretKey = builder.Configuration["Jwt:SecretKey"]
    ?? throw new InvalidOperationException("Chưa cấu hình Jwt:SecretKey trong appsettings.json.");
var jwtIssuer = builder.Configuration["Jwt:Issuer"] ?? "DriveRent.WebApi";
var jwtAudience = builder.Configuration["Jwt:Audience"] ?? "DriveRent.Client";

builder.Services
    .AddAuthentication(options =>
    {
        options.DefaultAuthenticateScheme = JwtBearerDefaults.AuthenticationScheme;
        options.DefaultChallengeScheme = JwtBearerDefaults.AuthenticationScheme;
        options.DefaultScheme = JwtBearerDefaults.AuthenticationScheme;
    })
    .AddJwtBearer(options =>
    {
        options.RequireHttpsMetadata = false; // Cho phép chạy HTTP nội bộ ở môi trường phát triển
        options.SaveToken = true;
        options.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuer = true,
            ValidateAudience = true,
            ValidateLifetime = true,
            ValidateIssuerSigningKey = true,
            ValidIssuer = jwtIssuer,
            ValidAudience = jwtAudience,
            IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtSecretKey)),
            ClockSkew = TimeSpan.FromMinutes(1)
        };

        // Chuẩn hóa phản hồi JSON tiếng Việt cho lỗi 401 (chưa đăng nhập / token hết hạn) và 403 (không đủ quyền)
        options.Events = new JwtBearerEvents
        {
            // Chặn cả yêu cầu ghi nhận hoạt động nếu phiên đã quá 30 phút không thao tác.
            OnTokenValidated = context =>
            {
                var sessions = context.HttpContext.RequestServices.GetRequiredService<SessionActivity>();
                var token = context.SecurityToken;
                if (!sessions.Check(token.Id, token.ValidFrom))
                    context.Fail("Phiên đã hết hạn do không hoạt động.");
                return Task.CompletedTask;
            },
            OnChallenge = async context =>
            {
                context.HandleResponse();
                context.Response.StatusCode = StatusCodes.Status401Unauthorized;
                context.Response.ContentType = "application/json; charset=utf-8";
                var payload = JsonSerializer.Serialize(new
                {
                    message = "Phiên đăng nhập không hợp lệ hoặc đã hết hạn. Vui lòng đăng nhập lại."
                });
                await context.Response.WriteAsync(payload);
            },
            OnForbidden = async context =>
            {
                context.Response.StatusCode = StatusCodes.Status403Forbidden;
                context.Response.ContentType = "application/json; charset=utf-8";
                var payload = JsonSerializer.Serialize(new
                {
                    message = "Bạn không có quyền truy cập hoặc thực hiện thao tác này."
                });
                await context.Response.WriteAsync(payload);
            }
        };
    });

builder.Services.AddAuthorization();

// 5. Cấu hình CORS cho phép ứng dụng Frontend (React Vite / WordPress theme) gọi API
builder.Services.AddCors(options =>
{
    options.AddPolicy("AllowAll", policy =>
    {
        policy.AllowAnyOrigin()   // Cho phép tất cả các nguồn gửi yêu cầu
              .AllowAnyHeader()   // Cho phép tất cả các tiêu đề HTTP (bao gồm Authorization: Bearer)
              .AllowAnyMethod();  // Cho phép tất cả các phương thức HTTP (GET, POST, PUT, PATCH, DELETE, OPTIONS)
    });
});

// 6. Cấu hình tài liệu trực quan Swagger / OpenAPI kèm nút Authorize (Bearer JWT)
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen(c =>
{
    c.SwaggerDoc("v1", new OpenApiInfo
    {
        Title = "DriveRent Web API",
        Version = "v1",
        Description = "Hệ thống Quản lý Dịch vụ Cho thuê Xe máy & Ô tô Tự lái (Clean Architecture, JWT & RBAC)",
        Contact = new OpenApiContact
        {
            Name = "DriveRent Development Team",
            Email = "hotro@driverent.vn"
        }
    });

    // Khai báo chuẩn bảo mật Bearer JWT trên giao diện Swagger UI
    var securityScheme = new OpenApiSecurityScheme
    {
        Name = "Authorization",
        Description = "Nhập JWT Access Token theo định dạng: Bearer {token}",
        In = ParameterLocation.Header,
        Type = SecuritySchemeType.Http,
        Scheme = "bearer",
        BearerFormat = "JWT",
        Reference = new OpenApiReference
        {
            Type = ReferenceType.SecurityScheme,
            Id = "Bearer"
        }
    };
    c.AddSecurityDefinition("Bearer", securityScheme);
    c.AddSecurityRequirement(new OpenApiSecurityRequirement
    {
        { securityScheme, Array.Empty<string>() }
    });
});

// Xây dựng ứng dụng từ cấu hình đã thiết lập
var app = builder.Build();

// Tự động khởi tạo và nạp dữ liệu mẫu ban đầu nếu cơ sở dữ liệu còn trống
using (var scope = app.Services.CreateScope())
{
    try
    {
        var context = scope.ServiceProvider.GetRequiredService<ApplicationDbContext>();
        // Bổ sung cột cho Supabase đã triển khai, giữ nguyên hợp đồng cũ.
        if (context.Database.IsNpgsql())
        {
            await context.Database.ExecuteSqlRawAsync("""
                DO $$
                BEGIN
                    IF (SELECT count(*) FROM information_schema.columns
                        WHERE table_schema = 'public' AND table_name = 'rental_contracts'
                        AND column_name IN ('pickup_location', 'return_location', 'delivery_fee')) < 3 THEN
                        ALTER TABLE public.rental_contracts
                            ADD COLUMN IF NOT EXISTS pickup_location varchar(500),
                            ADD COLUMN IF NOT EXISTS return_location varchar(500),
                            ADD COLUMN IF NOT EXISTS delivery_fee numeric(18,2) NOT NULL DEFAULT 0;
                    END IF;
                END $$;
                """);
        }
        // Khởi tạo chính sách trước khi tiếp nhận đơn, kể cả khi đã có dữ liệu xe.
        if (context.Database.IsNpgsql())
        {
            using var sql = new StreamReader(typeof(Program).Assembly.GetManifestResourceStream("PickupPolicy.sql")!);
            await context.Database.ExecuteSqlRawAsync(await sql.ReadToEndAsync());
        }
        else if (!await context.PickupPolicies.AnyAsync())
        {
            context.PickupPolicies.Add(new DriveRent.Domain.Entities.PickupPolicy());
            await context.SaveChangesAsync();
        }
        await DbInitializer.SeedAsync(context);
    }
    catch (Exception ex)
    {
        Console.WriteLine($"[Thông báo khởi tạo CSDL] {ex.Message}");
    }
}

// Cấu hình quy trình xử lý yêu cầu HTTP (HTTP Request Pipeline)
// Bật giao diện Swagger UI để kiểm thử và xem tài liệu API
app.UseSwagger();
app.UseSwaggerUI(c =>
{
    c.SwaggerEndpoint("/swagger/v1/swagger.json", "DriveRent API v1");
    c.RoutePrefix = "swagger";
});

// Kích hoạt chính sách CORS
app.UseCors("AllowAll");

// Kích hoạt xác thực JWT trước rồi mới đến phân quyền RBAC
app.UseAuthentication();
app.UseAuthorization();

// Ánh xạ các tuyến đường (routes) đến các Controller tương ứng
// Báo xung đột khi hai phiên cùng sửa trạng thái, tránh ghi đè kết quả mới hơn.
app.Use(async (ctx, next) =>
{
    try { await next(); }
    catch (DbUpdateConcurrencyException) when (!ctx.Response.HasStarted)
    {
        ctx.Response.StatusCode = StatusCodes.Status409Conflict;
        await ctx.Response.WriteAsJsonAsync(new { message = "Dữ liệu đã thay đổi. Vui lòng tải lại." });
    }
});
app.MapControllers();

// Khởi động lắng nghe và phục vụ các yêu cầu API
app.Run();
