-- =============================================
-- DATABASE SCHEMA - QUẢN LÝ PHÒNG TRỌ (NEXUS)
-- =============================================

-- 1. Rooms
CREATE TABLE IF NOT EXISTS public.rooms (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  ma_phong TEXT UNIQUE NOT NULL,
  ten_phong TEXT NOT NULL,
  gia_thue_mac_dinh NUMERIC DEFAULT 0,
  trang_thai TEXT DEFAULT 'available', -- available, occupied, maintenance
  mo_ta TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 2. Tenants
CREATE TABLE IF NOT EXISTS public.tenants (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  room_id UUID REFERENCES public.rooms(id),
  ho_ten TEXT NOT NULL,
  so_dien_thoai TEXT,
  ngay_bat_dau DATE DEFAULT CURRENT_DATE,
  da_roi_di BOOLEAN DEFAULT false,
  ghi_chu TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 3. Services (Pricing per room)
CREATE TABLE IF NOT EXISTS public.services (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  room_id UUID REFERENCES public.rooms(id) UNIQUE,
  gia_dien NUMERIC DEFAULT 3500,
  gia_nuoc NUMERIC DEFAULT 15000,
  gia_internet NUMERIC DEFAULT 0,
  gia_rac NUMERIC DEFAULT 0,
  gia_dich_vu_khac NUMERIC DEFAULT 0,
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- 4. Invoices
CREATE TABLE IF NOT EXISTS public.invoices (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  so_hoa_don TEXT UNIQUE NOT NULL,
  room_id UUID REFERENCES public.rooms(id),
  thang_nam DATE NOT NULL,
  tien_phong NUMERIC DEFAULT 0,
  chi_so_dien_cu NUMERIC DEFAULT 0,
  chi_so_dien_moi NUMERIC DEFAULT 0,
  so_dien_dung NUMERIC DEFAULT 0,
  tien_dien NUMERIC DEFAULT 0,
  chi_so_nuoc_cu NUMERIC DEFAULT 0,
  chi_so_nuoc_moi NUMERIC DEFAULT 0,
  so_nuoc_dung NUMERIC DEFAULT 0,
  tien_nuoc NUMERIC DEFAULT 0,
  tien_internet NUMERIC DEFAULT 0,
  tien_rac NUMERIC DEFAULT 0,
  tien_dich_vu_khac NUMERIC DEFAULT 0,
  tong_tien NUMERIC DEFAULT 0,
  trang_thai TEXT DEFAULT 'unpaid', -- paid, unpaid
  ngay_thanh_toan DATE,
  ghi_chu TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 5. Meter Readings (History for accurate tracking)
CREATE TABLE IF NOT EXISTS public.meter_readings (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  room_id UUID REFERENCES public.rooms(id),
  thang_nam DATE NOT NULL,
  chi_so_dien_cu NUMERIC DEFAULT 0,
  chi_so_dien_moi NUMERIC DEFAULT 0,
  chi_so_nuoc_cu NUMERIC DEFAULT 0,
  chi_so_nuoc_moi NUMERIC DEFAULT 0,
  ghi_chu TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 6. Payments
CREATE TABLE IF NOT EXISTS public.payments (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  invoice_id UUID REFERENCES public.invoices(id),
  ngay_thanh_toan TIMESTAMPTZ DEFAULT now(),
  so_tien NUMERIC DEFAULT 0,
  phuong_thuc TEXT, -- cash, transfer
  ghi_chu TEXT
);

-- RLS (Row Level Security) - Example setup
ALTER TABLE public.rooms ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tenants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.invoices ENABLE ROW LEVEL SECURITY;

-- Allow authenticated access for now
CREATE POLICY "Allow all for authenticated" ON public.rooms FOR ALL TO authenticated USING (true);
CREATE POLICY "Allow all for authenticated" ON public.tenants FOR ALL TO authenticated USING (true);
CREATE POLICY "Allow all for authenticated" ON public.invoices FOR ALL TO authenticated USING (true);
