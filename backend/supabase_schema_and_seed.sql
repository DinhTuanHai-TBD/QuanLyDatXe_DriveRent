-- ====================================================================
-- DRIVERENT - SUPABASE POSTGRESQL SCHEMA & INITIAL SEED DATA
-- Hệ thống Quản lý Cho thuê Xe máy & Ô tô Tự lái (DriveRent)
-- ====================================================================

-- 1. BẢNG PHƯƠNG TIỆN (VEHICLES)
CREATE TABLE IF NOT EXISTS vehicles (
    id VARCHAR(50) PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    plate_number VARCHAR(50) NOT NULL UNIQUE,
    type VARCHAR(20) NOT NULL DEFAULT 'Car', -- 'Car', 'Motorbike'
    category VARCHAR(100) NOT NULL,
    status VARCHAR(50) NOT NULL DEFAULT 'Available', -- 'Available', 'Rented', 'Maintenance'
    hourly_price NUMERIC(18, 2) NOT NULL DEFAULT 0,
    daily_price NUMERIC(18, 2) NOT NULL DEFAULT 0,
    current_odometer INT NOT NULL DEFAULT 0,
    fuel_level INT NOT NULL DEFAULT 8,
    image TEXT,
    interior_image TEXT NOT NULL DEFAULT '',
    trunk_image TEXT NOT NULL DEFAULT '',
    year INT NOT NULL,
    color VARCHAR(50),
    transmission VARCHAR(50),
    features TEXT,
    insurance_expiry TIMESTAMPTZ,
    registration_expiry TIMESTAMPTZ,
    last_maintenance_date TIMESTAMPTZ,
    last_maintenance_km INT,
    next_maintenance_date TIMESTAMPTZ,
    next_maintenance_km INT,
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

-- 2. BẢNG KHÁCH HÀNG (CUSTOMERS)
CREATE TABLE IF NOT EXISTS customers (
    id VARCHAR(50) PRIMARY KEY,
    full_name VARCHAR(255) NOT NULL,
    phone VARCHAR(50) NOT NULL,
    identity_number VARCHAR(50), -- CCCD / Hộ chiếu
    driver_license VARCHAR(50),  -- GPLX
    address TEXT,
    city VARCHAR(100) DEFAULT 'Đà Nẵng',
    rental_count INT NOT NULL DEFAULT 1,
    rating INT NOT NULL DEFAULT 5,
    notes TEXT,
    id_card_front_image TEXT,
    driver_license_image TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

-- 3. BẢNG HỢP ĐỒNG THUÊ XE (RENTAL CONTRACTS)
CREATE TABLE IF NOT EXISTS rental_contracts (
    id VARCHAR(50) PRIMARY KEY,
    vehicle_id VARCHAR(50) REFERENCES vehicles(id) ON DELETE RESTRICT,
    customer_id VARCHAR(50) REFERENCES customers(id) ON DELETE RESTRICT,
    pricing_type VARCHAR(20) NOT NULL DEFAULT 'Daily', -- Daily, Monthly (Hourly cho hợp đồng cũ)
    status VARCHAR(50) NOT NULL DEFAULT 'Confirmed',   -- 'PendingDeposit', 'Confirmed', 'Rented', 'PendingSettlement', 'Completed', 'Cancelled'
    start_date TIMESTAMPTZ NOT NULL,
    end_date TIMESTAMPTZ NOT NULL,
    rate NUMERIC(18, 2) NOT NULL DEFAULT 0,
    units NUMERIC(18, 2) NOT NULL DEFAULT 1,
    base_rental_fee NUMERIC(18, 2) NOT NULL DEFAULT 0,
    deposit NUMERIC(18, 2) NOT NULL DEFAULT 0,
    discount NUMERIC(18, 2) NOT NULL DEFAULT 0,
    pickup_location VARCHAR(500),
    return_location VARCHAR(500),
    delivery_fee NUMERIC(18, 2) NOT NULL DEFAULT 0,
    surcharges_total NUMERIC(18, 2) NOT NULL DEFAULT 0,
    total_service_fee NUMERIC(18, 2) NOT NULL DEFAULT 0,
    amount_paid NUMERIC(18, 2) NOT NULL DEFAULT 0,
    note TEXT,
    handover_record JSONB,
    return_record JSONB,
    final_settlement JSONB,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
    created_by VARCHAR(100) DEFAULT 'Hệ thống'
);

-- 4. BẢNG CÔNG VIỆC BẢO DƯỠNG (MAINTENANCE TASKS)
CREATE TABLE IF NOT EXISTS maintenance_tasks (
    id VARCHAR(50) PRIMARY KEY,
    vehicle_id VARCHAR(50) REFERENCES vehicles(id) ON DELETE CASCADE,
    title VARCHAR(255) NOT NULL,
    type VARCHAR(100) NOT NULL DEFAULT 'Bảo dưỡng định kỳ',
    status VARCHAR(50) NOT NULL DEFAULT 'Upcoming', -- 'Upcoming', 'InProgress', 'Completed', 'Overdue'
    due_date TIMESTAMPTZ NOT NULL,
    due_km INT NOT NULL DEFAULT 0,
    cost NUMERIC(18, 2) NOT NULL DEFAULT 0,
    assigned_to VARCHAR(100),
    notes TEXT,
    result TEXT,
    completed_at TIMESTAMPTZ,
    next_target_km INT,
    next_target_date TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

-- 5. BẢNG ĐẶT XE TRỰC TUYẾN (ONLINE BOOKINGS)
CREATE TABLE IF NOT EXISTS online_bookings (
    id VARCHAR(50) PRIMARY KEY,
    vehicle_id VARCHAR(50) REFERENCES vehicles(id) ON DELETE RESTRICT,
    customer_name VARCHAR(255) NOT NULL,
    customer_phone VARCHAR(50) NOT NULL,
    customer_email VARCHAR(100),
    pickup_location TEXT NOT NULL,
    start_date TIMESTAMPTZ NOT NULL,
    end_date TIMESTAMPTZ NOT NULL,
    pricing_type VARCHAR(20) NOT NULL DEFAULT 'Daily',
    units NUMERIC(18, 2) NOT NULL DEFAULT 1,
    rate NUMERIC(18, 2) NOT NULL DEFAULT 0,
    rental_fee NUMERIC(18, 2) NOT NULL DEFAULT 0,
    delivery_fee NUMERIC(18, 2) NOT NULL DEFAULT 0,
    total_estimated_amount NUMERIC(18, 2) NOT NULL DEFAULT 0,
    booking_deposit_required NUMERIC(18, 2) NOT NULL DEFAULT 0,
    booking_deposit_paid NUMERIC(18, 2) NOT NULL DEFAULT 0,
    remaining_amount_due NUMERIC(18, 2) NOT NULL DEFAULT 0,
    security_deposit_on_pickup NUMERIC(18, 2) NOT NULL DEFAULT 0,
    status VARCHAR(50) NOT NULL DEFAULT 'PendingPayment', -- 'PendingPayment', 'Confirmed', 'Cancelled', 'Completed', 'Expired'
    payment_method VARCHAR(50),
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
    expires_at TIMESTAMPTZ,
    verified_at TIMESTAMPTZ,
    contract_id VARCHAR(50)
);

-- 6. BẢNG NGƯỜI DÙNG QUẢN TRỊ (USERS)
CREATE TABLE IF NOT EXISTS users (
    id VARCHAR(50) PRIMARY KEY,
    username VARCHAR(100) NOT NULL UNIQUE,
    password_hash VARCHAR(255),
    name VARCHAR(255) NOT NULL,
    role VARCHAR(50) NOT NULL DEFAULT 'Staff', -- 'Admin', 'Staff'
    role_title VARCHAR(100) DEFAULT 'Nhân viên',
    phone VARCHAR(50),
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

-- ====================================================================
-- DỮ LIỆU MẪU (SEED DATA TỪ DỰ ÁN HIỆN TẠI)
-- ====================================================================

-- 1. Insert Vehicles
INSERT INTO vehicles (id, name, plate_number, type, category, status, hourly_price, daily_price, current_odometer, fuel_level, image, year, color, transmission, features, insurance_expiry, registration_expiry, last_maintenance_date, last_maintenance_km, next_maintenance_date, next_maintenance_km, notes)
VALUES 
('V-01', 'Toyota Vios 1.5G', '43A-582.19', 'Car', 'Sedan 5 chỗ', 'Available', 90000, 750000, 32450, 8, '/src/assets/images/car_toyota_vios_1791537588925.jpg', 2023, 'Trắng ngọc trai', 'Tự động (CVT)', 'Màn hình Android, Camera hành trình, Cảm biến lùi, Apple CarPlay, Điều hòa tự động', '2027-04-15', '2027-08-20', '2026-08-10', 30000, '2026-11-10', 35000, 'Xe chạy êm ái, bảo dưỡng định kỳ đầy đủ'),
('V-02', 'Mitsubishi Xpander', '43A-629.41', 'Car', 'MPV 7 chỗ', 'Rented', 120000, 950000, 48920, 7, '/src/assets/images/car_mitsubishi_xpander_1791537608474.jpg', 2023, 'Bạc ánh kim', 'Tự động', '7 chỗ rộng rãi, Cốp để hành lý lớn, Camera 360, Cruise Control, Cửa gió trần', '2027-02-18', '2027-06-12', '2026-07-22', 45000, '2026-10-22', 50000, 'Gia đình du lịch chuộng thuê nhất'),
('V-03', 'Honda Vision Smartkey', '43-D1 882.19', 'Motorbike', 'Xe ga 110cc', 'Available', 20000, 130000, 14200, 7, '/src/assets/images/scooter_honda_vision_1791537620987.jpg', 2023, 'Xanh đen', 'Tay ga', 'Khóa thông minh Smartkey, Cốp đựng đồ rộng, Cổng sạc USB, Tiết kiệm xăng', '2027-05-20', '2027-05-20', '2026-09-01', 12000, '2026-12-01', 15000, 'Khách nữ rất thích thuê dạo biển'),
('V-04', 'Honda Air Blade 125', '43-K2 918.42', 'Motorbike', 'Xe ga 125cc', 'Maintenance', 25000, 150000, 28450, 6, '/src/assets/images/scooter_honda_airblade_1791537634617.jpg', 2022, 'Đỏ đen thể thao', 'Tay ga', 'Động cơ eSP+ 125cc khỏe khoắn, Phanh CBS an toàn, Đèn pha LED đôi', '2027-01-10', '2027-01-10', '2026-06-15', 25000, '2026-09-15', 28000, 'Đang thay nhớt và kiểm tra má phanh')
ON CONFLICT (id) DO NOTHING;

-- 2. Insert Customers
INSERT INTO customers (id, full_name, phone, identity_number, driver_license, address, city, rental_count, rating, notes)
VALUES
('CUST-01', 'Nguyễn Hoàng Long', '0988 123 456', '048095001234', '790123456789', 'Số 45 Lê Duẩn, Quận Hải Châu, TP. Đà Nẵng', 'Đà Nẵng', 3, 5, 'Khách quen đi công tác thường xuyên, giữ xe rất sạch sẽ'),
('CUST-02', 'Trần Văn Nam', '0912 345 678', '001092008899', '010998877665', 'Khách sạn Sơn Trà, TP. Đà Nẵng', 'Đà Nẵng', 1, 5, 'Du khách từ Hà Nội đi cùng gia đình')
ON CONFLICT (id) DO NOTHING;

-- 3. Insert Maintenance Tasks
INSERT INTO maintenance_tasks (id, vehicle_id, title, type, status, due_date, due_km, cost, assigned_to, notes)
VALUES
('MT-01', 'V-04', 'Thay dầu nhớt máy & lọc dầu', 'Thay dầu nhớt & lọc', 'InProgress', timezone('utc', now() - INTERVAL '2 days'), 28000, 150000, 'Lê Hoàng Dũng', 'Đã quá hạn 450 km cần thay nhớt ngay để tránh xước xi-lanh'),
('MT-02', 'V-02', 'Bảo dưỡng động cơ mốc 50.000 km', 'Bảo dưỡng định kỳ', 'Upcoming', timezone('utc', now() + INTERVAL '10 days'), 50000, 950000, 'Lê Hoàng Dũng', 'Còn 1.080 km đến mốc kiểm tra bugi và nước làm mát')
ON CONFLICT (id) DO NOTHING;

-- 4. Insert Users
INSERT INTO users (id, username, name, role, role_title, phone)
VALUES
('user-1', 'admin', 'Nguyễn Văn Minh', 'Admin', 'Chủ cửa hàng / Quản lý', '0905 123 456'),
('user-2', 'sales', 'Trần Thị Thu Thảo', 'Staff', 'Nhân viên cho thuê', '0905 789 123')
ON CONFLICT (id) DO NOTHING;
