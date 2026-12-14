# Giai đoạn 1: Build mã nguồn ASP.NET Core (.NET 8.0) bằng SDK chính thức
FROM mcr.microsoft.com/dotnet/sdk:8.0 AS build
WORKDIR /src

# Sao chép các file .csproj trước để tận dụng Docker layer cache khi restore NuGet
COPY src/DriveRent.Domain/DriveRent.Domain.csproj src/DriveRent.Domain/
COPY src/DriveRent.Application/DriveRent.Application.csproj src/DriveRent.Application/
COPY src/DriveRent.Infrastructure/DriveRent.Infrastructure.csproj src/DriveRent.Infrastructure/
COPY src/DriveRent.WebApi/DriveRent.WebApi.csproj src/DriveRent.WebApi/
RUN dotnet restore src/DriveRent.WebApi/DriveRent.WebApi.csproj

# Sao chép toàn bộ mã nguồn backend và đóng gói bản Release
COPY src/ src/
RUN dotnet publish src/DriveRent.WebApi/DriveRent.WebApi.csproj -c Release -o /app/publish /p:UseAppHost=false

# Giai đoạn 2: Chạy ứng dụng bằng ASP.NET Core Runtime gọn nhẹ trên Render / Docker
FROM mcr.microsoft.com/dotnet/aspnet:8.0 AS final
WORKDIR /app
COPY --from=build /app/publish .

# Tự động lắng nghe theo biến môi trường PORT do Render cấp (mặc định 8080)
EXPOSE 8080
ENV ASPNETCORE_ENVIRONMENT=Production
ENTRYPOINT ["sh", "-c", "ASPNETCORE_URLS=http://0.0.0.0:${PORT:-8080} dotnet DriveRent.WebApi.dll"]
