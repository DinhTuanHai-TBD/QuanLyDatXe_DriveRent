-- Nâng cấp tại chỗ một lần cho mỗi CSDL. Không áp chính sách mới lên đơn cũ.
DO $$
BEGIN
    IF to_regclass('public.pickup_policies') IS NULL THEN
        ALTER TABLE public.online_bookings
          ADD COLUMN IF NOT EXISTS policy_snapshot text,
          ADD COLUMN IF NOT EXISTS policy_accepted_at timestamptz,
          ADD COLUMN IF NOT EXISTS extension_minutes integer NOT NULL DEFAULT 0,
          ADD COLUMN IF NOT EXISTS no_show boolean NOT NULL DEFAULT false,
          ADD COLUMN IF NOT EXISTS refund_amount numeric(18,2);
        ALTER TABLE public.rental_contracts
          ADD COLUMN IF NOT EXISTS extension_minutes integer NOT NULL DEFAULT 0,
          ADD COLUMN IF NOT EXISTS no_show boolean NOT NULL DEFAULT false;
        CREATE TABLE public.pickup_policies (
          id integer PRIMARY KEY CHECK (id = 1), version integer NOT NULL,
          warning_minutes integer NOT NULL, no_show_minutes integer NOT NULL,
          full_hours integer NOT NULL, partial_hours integer NOT NULL,
          full_percent integer NOT NULL, partial_percent integer NOT NULL, late_percent integer NOT NULL
        );
        ALTER TABLE public.pickup_policies ENABLE ROW LEVEL SECURITY;
        INSERT INTO public.pickup_policies VALUES (1,1,60,120,24,12,100,50,0);
    END IF;
    -- Chỉ lưu các sự kiện mới. Không suy diễn thời điểm từ lịch thuê cũ.
    IF (SELECT count(*) FROM information_schema.columns WHERE table_schema = 'public'
        AND ((table_name = 'online_bookings' AND column_name IN ('payment_notified_at','cancelled_at'))
          OR (table_name = 'rental_contracts' AND column_name = 'cancelled_at'))) < 3 THEN
        ALTER TABLE public.online_bookings
            ADD COLUMN IF NOT EXISTS payment_notified_at timestamptz,
            ADD COLUMN IF NOT EXISTS cancelled_at timestamptz;
        ALTER TABLE public.rental_contracts ADD COLUMN IF NOT EXISTS cancelled_at timestamptz;
    END IF;
END $$;
