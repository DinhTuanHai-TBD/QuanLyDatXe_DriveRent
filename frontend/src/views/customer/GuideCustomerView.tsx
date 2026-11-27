import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useApp } from '../../context/AppContext';
import {
  Car,
  Plane,
  RotateCcw,
  Clock,
  CheckCircle2,
  ChevronDown,
  PhoneCall,
  MapPin,
  FileCheck2,
  CalendarCheck,
  ShieldCheck,
  Building2,
  Video,
  Gauge,
  Wrench,
  FileSignature,
  LifeBuoy,
  ArrowRight,
  Eye,
  X,
  Zap,
  Navigation,
  AlertTriangle
} from 'lucide-react';

import nhaTrangCoastalBay from '../../assets/images/nha_trang_coastal_bay.jpg';

type PickupTabId = 'airport' | 'hotel' | 'showroom';
type DetailModalType = 'inspection' | 'incident' | null;

export const GuideCustomerView: React.FC = () => {
  const { setCustomerTab, settings } = useApp();
  const brandName = settings?.brandTitle || settings?.storeName || 'DriveRent Nha Trang';
  const hotline = settings?.hotline || '0905 888 999';

  // Progressive Disclosure: Tab chọn điểm giao nhận
  const [activePickupTab, setActivePickupTab] = useState<PickupTabId>('airport');

  // Progressive Disclosure: Modal xem chi tiết chuyên sâu (Checklist 360° / Quy trình cứu hộ)
  const [activeModal, setActiveModal] = useState<DetailModalType>(null);

  // Progressive Disclosure: FAQ Accordion (mở sẵn 1 câu quan trọng nhất)
  const [openFaqs, setOpenFaqs] = useState<number[]>([0]);
  const toggleFaq = (idx: number) => {
    setOpenFaqs((prev) =>
      prev.includes(idx) ? prev.filter((i) => i !== idx) : [...prev, idx]
    );
  };

  // Đóng modal bằng phím Escape & khóa cuộn nền
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && activeModal) setActiveModal(null);
    };
    if (activeModal) {
      document.body.style.overflow = 'hidden';
      window.addEventListener('keydown', onKeyDown);
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [activeModal]);

  // 1. 4 ĐIỂM NHẤN DỊCH VỤ NỔI BẬT (ĐỒNG BỘ 100% THIẾT KẾ & BỐ CỤC VỚI TRANG QUY ĐỊNH)
  const keyMetrics = [
    {
      metric: 'Nhanh chóng',
      label: 'Đặt & Khóa xe online',
      sub: 'Thao tác dễ dàng trong 2 phút, xác nhận lịch trình nhanh chóng.',
      icon: CalendarCheck,
      accent: 'text-sky-800 bg-sky-100'
    },
    {
      metric: 'Linh hoạt',
      label: 'Giao tận nơi 24/7',
      sub: 'Đón trả xe tại sân bay Cam Ranh, ga tàu và khách sạn nội thành.',
      icon: Plane,
      accent: 'text-cyan-800 bg-cyan-100'
    },
    {
      metric: 'Minh bạch',
      label: 'Kiểm tra 360° & Hoàn cọc',
      sub: 'Quay video hiện trạng rõ ràng, hoàn cọc nhanh chóng qua VietQR.',
      icon: RotateCcw,
      accent: 'text-emerald-800 bg-emerald-100'
    },
    {
      metric: 'Kịp thời',
      label: 'Cứu hộ lưu động 24/7',
      sub: 'Kỹ thuật viên hỗ trợ nhanh chóng trên mọi cung đường Khánh Hòa.',
      icon: LifeBuoy,
      accent: 'text-amber-800 bg-amber-100'
    }
  ];

  // 2. INFOGRAPHIC SƠ ĐỒ 4 BƯỚC (TINH GỌN THEO QUY TẮC 50% + BULLET IN ĐẬM)
  const rentalSteps = [
    {
      num: '01',
      metric: 'Nhanh gọn',
      title: 'Chọn xe & Khóa chỗ',
      summary: 'Khóa giữ mẫu xe bạn chọn nhanh chóng.',
      bullets: [
        { lead: 'Cọc 20%:', text: 'Chuyển khoản VietQR xác nhận đơn đặt xe.' },
        { lead: 'Nhận mã vé:', text: 'Gửi mã QR điện tử qua Zalo trong thời gian sớm nhất.' }
      ],
      icon: CalendarCheck,
      badgeBg: 'bg-sky-800'
    },
    {
      num: '02',
      metric: 'Linh hoạt',
      title: 'Hẹn giao tận nơi',
      summary: 'Hỗ trợ đón theo giờ bay hoặc sảnh khách sạn.',
      bullets: [
        { lead: 'Theo sát chuyến bay:', text: 'Linh hoạt dời giờ đón nếu máy bay delay.' },
        { lead: 'Giao tận nơi:', text: 'Hỗ trợ giao nhận nội thành & ga đến Cam Ranh.' }
      ],
      icon: Plane,
      badgeBg: 'bg-cyan-800'
    },
    {
      num: '03',
      metric: 'Minh bạch',
      title: 'Kiểm tra & Lăn bánh',
      summary: 'Đối chiếu 360° rõ ràng, không giữ giấy tờ gốc.',
      bullets: [
        { lead: 'Quay clip 360°:', text: 'Lưu mốc thân vỏ, mức xăng/pin rõ ràng.' },
        { lead: 'Ký hợp đồng số:', text: 'Xác nhận nhanh gọn ngay trên điện thoại.' }
      ],
      icon: FileCheck2,
      badgeBg: 'bg-teal-800'
    },
    {
      num: '04',
      metric: 'Nhanh chóng',
      title: 'Trả xe & Hoàn cọc',
      summary: 'Kiểm tra xe và hỗ trợ hoàn cọc nhanh chóng khi trả chìa.',
      bullets: [
        { lead: 'Đối chiếu nhanh:', text: 'So khớp trực tiếp với clip lúc nhận xe.' },
        { lead: 'Hoàn qua VietQR:', text: 'Hỗ trợ chuyển khoản nhanh chóng sau bàn giao.' }
      ],
      icon: RotateCcw,
      badgeBg: 'bg-slate-900'
    }
  ];

  // 3. DỮ LIỆU TAB 3 ĐIỂM GIAO NHẬN (PROGRESSIVE DISCLOSURE + BẢNG SO SÁNH NHANH)
  const pickupTabs: Record<
    PickupTabId,
    {
      id: PickupTabId;
      tabLabel: string;
      shortBadge: string;
      title: string;
      benefit: string;
      fee: string;
      hours: string;
      waitTime: string;
      bullets: { lead: string; text: string }[];
      icon: typeof Plane;
      mapHint: string;
    }
  > = {
    airport: {
      id: 'airport',
      tabLabel: 'Sân bay Cam Ranh',
      shortBadge: 'Phổ biến nhất',
      title: 'Đón trực tiếp tại Cột 3–5 Ga Đến (CXR)',
      benefit: 'Hỗ trợ đón nhận xe thuận tiện theo lịch trình chuyến bay thực tế.',
      fee: 'Hỗ trợ linh hoạt',
      hours: 'Theo lịch chuyến bay',
      waitTime: 'Đón nhanh tại ga đến',
      bullets: [
        { lead: 'Gửi mã chuyến bay:', text: 'Điều phối cập nhật giờ đáp thực tế để sắp xếp đón.' },
        { lead: 'Đón tại ga đến:', text: 'Nhân viên hẹn đón tại cửa ra Ga Quốc Nội/Quốc Tế.' },
        { lead: 'Bàn giao bãi đỗ:', text: 'Hỗ trợ chất hành lý, kiểm tra và nhận xe nhanh gọn.' }
      ],
      icon: Plane,
      mapHint: 'Bãi đỗ xe đối diện Cột 3–5, Sảnh đến Sân bay Cam Ranh'
    },
    hotel: {
      id: 'hotel',
      tabLabel: 'Khách sạn / Resort',
      shortBadge: 'Giao tận sảnh',
      title: 'Giao chìa khóa tận sảnh lễ tân Nha Trang',
      benefit: 'Không cần di chuyển ra bãi — tài xế mang xe đến tận khu vực nghỉ dưỡng.',
      fee: 'Hỗ trợ nội thành',
      hours: '06:00 – 23:00 hằng ngày',
      waitTime: 'Linh hoạt theo giờ hẹn',
      bullets: [
        { lead: 'Nhắn tên khách sạn:', text: 'Báo sớm qua Zalo để điều phối sắp xếp tài xế kịp thời.' },
        { lead: 'Đỗ ngay sảnh lễ tân:', text: 'Tài xế gọi điện mời bạn xuống kiểm tra xe.' },
        { lead: 'Ký biên bản tại chỗ:', text: 'Nhận chìa khóa và khởi hành du lịch nhanh gọn.' }
      ],
      icon: Building2,
      mapHint: 'Phục vụ tuyến Trần Phú, Phạm Văn Đồng & Bãi Dài'
    },
    showroom: {
      id: 'showroom',
      tabLabel: 'Showroom 25 Lê Lợi',
      shortBadge: 'Nhận nhanh gọn',
      title: 'Xem & lái thử trực tiếp tại trung tâm thành phố',
      benefit: 'Chọn tận mắt nhiều mẫu xe sẵn sàng, cách biển Trần Phú khoảng 300m.',
      fee: 'Có bãi gửi xe',
      hours: '07:00 – 21:00 cả tuần',
      waitTime: 'Thủ tục nhanh gọn',
      bullets: [
        { lead: 'Địa chỉ trung tâm:', text: '25 Lê Lợi, P. Xương Huân, TP. Nha Trang.' },
        { lead: 'Xe chuẩn gara:', text: 'Vệ sinh sạch sẽ, kiểm tra lốp và nhiên liệu trước khi giao.' },
        { lead: 'Nhận nhanh chóng:', text: 'Đối chiếu CCCD/VNeID và bàn giao chìa khóa nhanh gọn.' }
      ],
      icon: MapPin,
      mapHint: '25 Lê Lợi, Xương Huân, Nha Trang (cách biển 300m)'
    }
  };

  const currentPickup = pickupTabs[activePickupTab];

  // 4. CHECKLIST BÀN GIAO 360° (SIÊU GỌN - CHI TIẾT ĐẨY VÀO MODAL)
  const inspectionCards = [
    {
      step: '01',
      tag: 'Lưu Zalo',
      title: 'Quay clip 360°',
      brief: 'Lưu hình thân vỏ, mâm lốp & kính lái làm mốc chung.',
      detail: 'Cả hai bên cùng quay 1 vòng quanh xe (4 góc cản, kính chắn gió, 4 mâm lốp) và gửi vào nhóm Zalo để làm cơ sở đối chiếu khách quan.',
      icon: Video
    },
    {
      step: '02',
      tag: 'Ghi nhận vạch',
      title: 'Chụp ODO & Xăng/Pin',
      brief: 'Ghi nhận mức xăng/pin rõ ràng khi nhận để đối chiếu khi trả.',
      detail: 'Chụp rõ đồng hồ công-tơ-mét (ODO) và vạch nhiên liệu/pin trên taplo để hai bên thống nhất mức trả tương đương.',
      icon: Gauge
    },
    {
      step: '03',
      tag: 'Đủ phụ kiện',
      title: 'Kiểm phụ kiện xe',
      brief: 'Kiểm tra lốp dự phòng, bộ kích & giấy tờ lưu hành theo xe.',
      detail: 'Kiểm tra nhanh cốp sau (lốp dự phòng, kích nâng, tam giác phản quang) và hộc taplo (bản sao công chứng đăng ký, đăng kiểm, bảo hiểm).',
      icon: Wrench
    },
    {
      step: '04',
      tag: 'Nhanh gọn',
      title: 'Ký biên bản số',
      brief: 'Ký điện tử nhanh gọn trên điện thoại — không giữ CCCD gốc.',
      detail: 'Xác nhận bàn giao trực tiếp trên màn hình điện thoại. Bản sao biên bản gửi qua Zalo/Email và gửi lại bản gốc giấy tờ tùy thân cho khách.',
      icon: FileSignature
    }
  ];

  // 5. XỬ LÝ SỰ CỐ 3 BƯỚC SIÊU GỌN (KHÔNG CAM KẾT CỨNG MỐC THỜI GIAN)
  const incidentSteps = [
    {
      num: '1',
      metric: 'An toàn',
      title: 'Đỗ an toàn & Bật cảnh báo',
      action: 'Tấp lề phải, bật đèn Hazard và đặt tam giác cảnh báo phía sau xe.'
    },
    {
      num: '2',
      metric: 'Liên hệ',
      title: 'Gọi Hotline & Gửi GPS',
      action: `Gọi ${hotline}, nhắn biển số và chia sẻ vị trí hiện tại qua Zalo kỹ thuật.`
    },
    {
      num: '3',
      metric: 'Kịp thời',
      title: 'Hỗ trợ cứu hộ tận nơi',
      action: 'Kỹ thuật viên di chuyển hỗ trợ xử lý tại chỗ (vá lốp, kích bình) hoặc hỗ trợ đổi xe khi cần.'
    }
  ];

  // 6. FAQ NGẮN GỌN THEO KIM TỰ THÁP NGƯỢC (KHÔNG CAM KẾT CỨNG)
  const conciseFaqs = [
    {
      q: 'Hạ cánh tối muộn tại Cam Ranh có hỗ trợ giao xe không?',
      lead: 'Có — Hỗ trợ giao nhận linh hoạt theo giờ bay thực tế.',
      detail: 'Nhân viên sắp xếp đón khách tại khu vực sảnh đến nhanh chóng theo mã chuyến bay.'
    },
    {
      q: 'Chuyến bay bị delay thì xử lý thế nào?',
      lead: 'Hỗ trợ dời giờ giao xe linh hoạt.',
      detail: 'Bạn chỉ cần gửi mã chuyến bay để điều phối viên cập nhật lại lịch hạ cánh mới.'
    },
    {
      q: 'Quy trình trả xe và hoàn cọc diễn ra thế nào?',
      lead: 'Đối chiếu nhanh gọn và hoàn cọc nhanh chóng qua VietQR.',
      detail: 'Hai bên kiểm tra lại theo clip 360° lúc nhận rồi làm thủ tục chuyển khoản hoàn cọc sớm nhất.'
    },
    {
      q: 'Có cần để lại CCCD hoặc Hộ chiếu bản gốc không?',
      lead: 'Không — Không giữ giấy tờ bản gốc của khách.',
      detail: 'Nhân viên chỉ chụp ảnh đối chiếu nhanh gọn rồi gửi lại ngay để bạn check-in khách sạn.'
    },
    {
      q: 'Muốn gia hạn thêm ngày thuê làm sao?',
      lead: 'Nhắn Zalo báo sớm — Không cần quay lại showroom.',
      detail: 'Tổng đài hỗ trợ cập nhật hợp đồng điện tử trực tuyến nhanh gọn theo bảng giá hiện hành.'
    },
    {
      q: 'Xe thủng lốp trên đường đèo thì liên hệ hỗ trợ thế nào?',
      lead: 'Đội cứu hộ lưu động hỗ trợ kịp thời toàn Khánh Hòa.',
      detail: 'Gọi hotline và gửi vị trí GPS để kỹ thuật viên di chuyển hỗ trợ bạn trong thời gian sớm nhất.'
    }
  ];

  return (
    <div className="w-full bg-slate-50 min-h-screen text-slate-900 pb-20 sm:pb-16">
      <div className="max-w-[1520px] mx-auto px-4 sm:px-8 space-y-10 sm:space-y-14">

        {/* ========================================================================= */}
        {/* 1. HERO KIM TỰ THÁP NGƯỢC + 4 ĐIỂM NHẤN CHIẾM TRỌN 1 MÀN HÌNH ĐẦU TIÊN     */}
        {/* ========================================================================= */}
        <section className="min-h-[calc(100vh-7.5rem)] flex flex-col justify-between py-2 sm:py-3 pb-4 sm:pb-6">
          {/* BANNER BO GÓC TỰ ĐỘNG CO GIÃN ĐẦY KHÔNG GIAN CÒN LẠI CỦA MÀN HÌNH */}
          <div className="relative flex-1 min-h-[220px] sm:min-h-[250px] lg:min-h-[270px] rounded-3xl overflow-hidden border border-sky-200/80 shadow-md bg-gradient-to-br from-sky-950 via-sky-900 to-slate-900 text-white p-5 sm:p-7 lg:p-9 xl:p-10 flex flex-col justify-center">
            <div
              className="absolute inset-0 opacity-20 bg-cover bg-center pointer-events-none mix-blend-overlay"
              style={{ backgroundImage: `url(${nhaTrangCoastalBay})` }}
            />
            <div className="relative z-10 flex flex-col lg:flex-row lg:items-end justify-between gap-5 sm:gap-6">
              <div className="max-w-[65ch] space-y-2 sm:space-y-2.5">
                <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black tracking-tight leading-tight text-white">
                  <span className="inline-block whitespace-nowrap">Hướng dẫn</span>{' '}
                  <span className="inline-block whitespace-nowrap">Thuê xe tự lái</span>{' '}
                  <span className="inline-block whitespace-nowrap">Tại Nha Trang</span>
                </h1>
                <p className="text-xs sm:text-sm lg:text-base text-sky-100 leading-relaxed text-pretty">
                  Đặt online nhanh chóng. Hỗ trợ giao nhận tận nơi linh hoạt. Kiểm tra minh bạch và hoàn cọc nhanh gọn qua VietQR.
                </p>
              </div>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 sm:gap-3 shrink-0 w-full sm:w-auto">
                <button
                  type="button"
                  onClick={() => setCustomerTab('vehicles')}
                  className="btn-sheen group w-full sm:w-auto min-h-[42px] sm:min-h-[46px] px-5 py-2 sm:py-2.5 rounded-xl sm:rounded-2xl bg-white hover:bg-sky-50 text-slate-900 font-black text-xs sm:text-sm shadow-md flex items-center justify-center gap-2 transition-all cursor-pointer active:scale-[0.98]"
                >
                  <Car className="w-4 h-4 text-sky-800" />
                  <span>Chọn xe &amp; Đặt ngay</span>
                  <ArrowRight className="w-4 h-4 text-sky-800 transition-transform duration-200 group-hover:translate-x-1" />
                </button>
                <a
                  href={`tel:${hotline.replace(/\s+/g, '')}`}
                  className="w-full sm:w-auto min-h-[42px] sm:min-h-[46px] px-5 py-2 sm:py-2.5 rounded-xl sm:rounded-2xl bg-sky-500/25 hover:bg-sky-500/35 text-white font-bold text-xs sm:text-sm border border-sky-400/50 flex items-center justify-center gap-2 transition-all"
                >
                  <PhoneCall className="w-4 h-4 text-sky-300" />
                  <span>{hotline}</span>
                </a>
              </div>
            </div>
          </div>

          {/* 4 ĐIỂM NHẤN DỊCH VỤ NẰM Ở ĐÁY MÀN HÌNH ĐẦU TIÊN (ĐỒNG BỘ 100% VỚI TRANG QUY ĐỊNH) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3.5 lg:gap-4 mt-3 sm:mt-4 shrink-0">
            {keyMetrics.map((item, idx) => {
              const IconComp = item.icon;
              return (
                <motion.div
                  key={item.label}
                  initial={{ opacity: 0, y: 18 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.15 }}
                  transition={{ duration: 0.42, delay: idx * 0.07, ease: [0.22, 1, 0.36, 1] }}
                  className="bg-white rounded-2xl sm:rounded-3xl border border-slate-200/90 p-3.5 sm:p-4 lg:p-4.5 shadow-2xs hover:border-sky-400 hover:shadow-md hover:-translate-y-0.5 transition-all flex flex-col justify-between gap-2 sm:gap-2.5"
                >
                  <div className="flex items-center justify-between gap-2.5">
                    <span className="text-base sm:text-xl lg:text-2xl font-black tracking-tight text-slate-900 leading-tight">
                      {item.metric}
                    </span>
                    <div className={`w-9 h-9 sm:w-10 sm:h-10 rounded-xl sm:rounded-2xl flex items-center justify-center shrink-0 ${item.accent}`}>
                      <IconComp className="w-4.5 h-4.5 sm:w-5 sm:h-5 stroke-[2.2]" />
                    </div>
                  </div>
                  <div className="space-y-0.5 sm:space-y-1">
                    <h2 className="font-black text-xs sm:text-sm lg:text-[15px] text-slate-900 text-balance">{item.label}</h2>
                    <p className="text-xs lg:text-[13px] text-slate-600 leading-snug sm:leading-relaxed text-pretty">{item.sub}</p>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </section>

        {/* ========================================================================= */}
        {/* 2. INFOGRAPHIC SƠ ĐỒ NGANG 4 BƯỚC (1 Ý MỖI ĐOẠN + BULLET IN ĐẬM)        */}
        {/* ========================================================================= */}
        <section className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b-2 border-slate-300 pb-4">
            <div className="space-y-1 max-w-[62ch]">
              <h2 className="text-xl sm:text-3xl font-black text-slate-900 tracking-tight text-balance">
                4 Bước Nhận &amp; Trả Xe Tinh Gọn
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 leading-[1.6] text-pretty">
                Mọi thủ tục đều số hóa tinh gọn — dễ dàng theo dõi từ lúc đặt xe đến khi hoàn cọc.
              </p>
            </div>
            <div className="inline-flex items-center gap-2 text-xs font-extrabold text-sky-900 bg-sky-100 px-3.5 py-2 rounded-full border border-slate-200/90 shrink-0 self-start sm:self-auto">
              <Clock className="w-4 h-4 text-sky-800" />
              <span>Thủ tục nhanh gọn</span>
            </div>
          </div>

          {/* Connected Visual Flow 4 Cột */}
          <div className="relative">
            {/* Thanh kết nối trực quan trên desktop */}
            <div className="hidden lg:block absolute top-11 left-[12%] right-[12%] h-0.5 bg-sky-200 pointer-events-none" />

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 relative z-10">
              {rentalSteps.map((step, idx) => {
                const IconComp = step.icon;
                return (
                  <motion.div
                    key={step.num}
                    initial={{ opacity: 0, y: 22 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.15 }}
                    transition={{ duration: 0.45, delay: idx * 0.08, ease: [0.22, 1, 0.36, 1] }}
                    className="bg-white rounded-3xl border border-slate-200/90 hover:border-sky-400 p-6 shadow-2xs hover:shadow-md hover:-translate-y-1 transition-all duration-200 flex flex-col justify-between space-y-5"
                  >
                    <div className="space-y-4">
                      {/* Header số bước + con số thời gian phóng to */}
                      <div className="flex items-center justify-between gap-2">
                        <div className={`w-12 h-12 rounded-2xl ${step.badgeBg} text-white flex items-center justify-center shadow-xs shrink-0`}>
                          <IconComp className="w-6 h-6 stroke-[2.2]" />
                        </div>
                        <div className="text-right">
                          <div className="text-xs font-black font-mono text-slate-600">
                            BƯỚC {step.num}
                          </div>
                          <div className="text-lg font-black text-sky-800 tabular-nums leading-tight">
                            {step.metric}
                          </div>
                        </div>
                      </div>

                      {/* Kim tự tháp ngược: Tiêu đề + 1 câu kết luận cốt lõi */}
                      <div className="space-y-1.5">
                        <h3 className="text-base sm:text-lg font-black text-slate-900 leading-snug text-balance">
                          {step.title}
                        </h3>
                        <p className="text-xs sm:text-sm font-semibold text-sky-900 leading-[1.55] text-pretty">
                          {step.summary}
                        </p>
                      </div>

                      {/* Bullet points in đậm 2–3 từ đầu */}
                      <ul className="space-y-2.5 pt-3 border-t border-slate-100 text-xs sm:text-sm text-slate-600 leading-[1.55]">
                        {step.bullets.map((b, bIdx) => (
                          <li key={bIdx} className="flex items-start gap-2">
                            <CheckCircle2 className="w-4 h-4 text-sky-700 shrink-0 mt-0.5" />
                            <span className="text-pretty">
                              <strong className="text-slate-900">{b.lead}</strong> {b.text}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          </div>
        </section>

        {/* ========================================================================= */}
        {/* 3. PROGRESSIVE DISCLOSURE: CHỌN ĐIỂM GIAO NHẬN DẠNG TABS + SO SÁNH NHANH */}
        {/* ========================================================================= */}
        <section className="space-y-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-slate-200 pb-4">
            <div className="space-y-1 max-w-[62ch]">
              <h2 className="text-xl sm:text-3xl font-black text-slate-900 tracking-tight text-balance">
                3 Điểm Giao Nhận Xe Tại Nha Trang
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 leading-[1.6] text-pretty">
                Chọn điểm đón thuận tiện nhất để xem quy trình nhận xe chi tiết.
              </p>
            </div>

            {/* Segmented Tabs >= 44px touch target */}
            <div
              role="tablist"
              aria-label="Chọn điểm giao nhận xe"
              className="flex items-center gap-1.5 bg-slate-200/70 p-1.5 rounded-2xl overflow-x-auto no-scrollbar touch-pan-x"
            >
              {(Object.keys(pickupTabs) as PickupTabId[]).map((tabId) => {
                const tab = pickupTabs[tabId];
                const IconComp = tab.icon;
                const isActive = activePickupTab === tabId;
                return (
                  <button
                    key={tabId}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setActivePickupTab(tabId)}
                    className={`relative min-h-[44px] px-4 py-2 rounded-xl text-xs sm:text-sm font-bold flex items-center gap-2 whitespace-nowrap transition-colors cursor-pointer select-none ${
                      isActive
                        ? 'text-white'
                        : 'text-slate-700 hover:text-slate-900 hover:bg-white/70'
                    }`}
                  >
                    {isActive && (
                      <motion.span
                        layoutId="guide-pickup-tab-pill"
                        transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                        className="absolute inset-0 rounded-xl bg-sky-800 shadow-xs"
                      />
                    )}
                    <IconComp className="w-4 h-4 shrink-0 relative z-10" />
                    <span className="relative z-10">{tab.tabLabel}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Nội dung Tab đang chọn (Layout 2 cột thoáng mắt, không lồng thẻ) */}
          <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={`pickup-tab-${activePickupTab}`}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch"
          >
            {/* Cột trái (7/12): Quy trình nhận tại điểm đang chọn */}
            <div className="lg:col-span-7 bg-white rounded-3xl border border-slate-200/90 p-6 sm:p-8 shadow-2xs flex flex-col justify-between space-y-6">
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-3 flex-wrap">
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 rounded-2xl bg-sky-800 text-white flex items-center justify-center shrink-0">
                      <currentPickup.icon className="w-5 h-5" />
                    </div>
                    <h3 className="text-lg sm:text-xl font-black text-slate-900 text-balance">
                      {currentPickup.title}
                    </h3>
                  </div>
                  <span className="text-xs font-extrabold text-sky-900 bg-sky-100 px-3 py-1 rounded-full border border-sky-200">
                    {currentPickup.shortBadge}
                  </span>
                </div>

                {/* Kim tự tháp ngược: Lợi ích cốt lõi ngay câu đầu */}
                <p className="text-sm sm:text-base font-bold text-sky-900 leading-[1.6] max-w-[60ch] text-pretty">
                  {currentPickup.benefit}
                </p>

                {/* 3 gạch đầu dòng ngắn gọn, in đậm đầu ý */}
                <ul className="space-y-3 pt-4 border-t border-slate-100 text-xs sm:text-sm text-slate-700 leading-[1.6]">
                  {currentPickup.bullets.map((item, idx) => (
                    <li key={idx} className="flex items-start gap-2.5">
                      <span className="w-6 h-6 rounded-full bg-sky-100 text-sky-900 font-mono font-black text-xs flex items-center justify-center shrink-0 mt-0.5">
                        {idx + 1}
                      </span>
                      <span className="max-w-[58ch] text-pretty">
                        <strong className="text-slate-900">{item.lead}</strong> {item.text}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="pt-4 border-t border-slate-100 flex items-center gap-2 text-xs font-bold text-slate-700">
                <Navigation className="w-4 h-4 text-sky-700 shrink-0" />
                <span>{currentPickup.mapHint}</span>
              </div>
            </div>

            {/* Cột phải (5/12): Bảng so sánh nhanh 3 thông số trực quan */}
            <div className="lg:col-span-5 bg-white rounded-3xl border border-slate-200/90 p-6 sm:p-8 shadow-2xs flex flex-col justify-between space-y-6">
              <div className="space-y-4">
                <h3 className="text-base sm:text-lg font-black text-slate-900 text-balance">
                  Thông Số Nhanh — {currentPickup.tabLabel}
                </h3>

                <div className="divide-y divide-slate-100 text-xs sm:text-sm">
                  <div className="py-3.5 flex items-center justify-between gap-4 first:pt-0">
                    <span className="text-slate-600 font-medium">Phí giao nhận</span>
                    <span className="font-black text-emerald-800 text-right">{currentPickup.fee}</span>
                  </div>
                  <div className="py-3.5 flex items-center justify-between gap-4">
                    <span className="text-slate-600 font-medium">Khung giờ phục vụ</span>
                    <span className="font-bold text-slate-900 text-right">{currentPickup.hours}</span>
                  </div>
                  <div className="py-3.5 flex items-center justify-between gap-4 last:pb-0">
                    <span className="text-slate-600 font-medium">Thời gian nhận xe</span>
                    <span className="font-bold text-sky-800 text-right">{currentPickup.waitTime}</span>
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100 space-y-3">
                <p className="text-xs text-slate-600 leading-[1.55] text-pretty">
                  Cần đổi điểm đón? Vui lòng nhắn Zalo sớm để điều phối hỗ trợ điều chỉnh linh hoạt.
                </p>
                <button
                  type="button"
                  onClick={() => setCustomerTab('vehicles')}
                  className="btn-sheen group w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-sky-800 hover:bg-sky-900 text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-2 transition-all cursor-pointer"
                >
                  <span>Đặt xe nhận tại {currentPickup.tabLabel}</span>
                  <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1" />
                </button>
              </div>
            </div>
          </motion.div>
          </AnimatePresence>
        </section>

        {/* ========================================================================= */}
        {/* 4. QUY CHUẨN KIỂM TRA 360° & CỨU HỘ 24/7 (2 KHỐI TRỰC QUAN + MODAL SÂU)  */}
        {/* ========================================================================= */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          
          {/* Cột Trái (7/12): 4 Điểm kiểm tra 360° siêu gọn + Nút xem chi tiết Modal */}
          <div className="lg:col-span-7 flex flex-col gap-5">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-slate-200 pb-4 lg:min-h-[76px]">
              <div className="space-y-1 min-w-0">
                <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight whitespace-nowrap">
                  4 Điểm Kiểm Tra 360°
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 leading-snug lg:truncate">
                  Bảo vệ quyền lợi khách hàng — minh bạch hiện trạng khi bàn giao.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveModal('inspection')}
                className="h-10 px-3.5 rounded-xl bg-white hover:bg-sky-50 text-sky-900 font-bold text-xs border border-sky-300 flex items-center gap-1.5 transition-all cursor-pointer shrink-0 self-start sm:self-auto whitespace-nowrap"
              >
                <Eye className="w-4 h-4 text-sky-800" />
                <span>Xem checklist</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 flex-1">
              {inspectionCards.map((item, idx) => {
                const IconComp = item.icon;
                return (
                  <motion.div
                    key={item.step}
                    initial={{ opacity: 0, y: 20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.15 }}
                    transition={{ duration: 0.42, delay: idx * 0.07, ease: [0.22, 1, 0.36, 1] }}
                    className="bg-white rounded-3xl border border-slate-200/90 hover:border-sky-300 hover:shadow-md p-5 shadow-2xs space-y-3 transition-all"
                  >
                    <div className="flex items-center justify-between">
                      <div className="w-10 h-10 rounded-xl bg-sky-100 text-sky-800 flex items-center justify-center">
                        <IconComp className="w-5 h-5" />
                      </div>
                      <span className="text-xs font-bold text-sky-900 bg-sky-50 px-2.5 py-0.5 rounded-full border border-sky-200/80">
                        {item.tag}
                      </span>
                    </div>
                    <h3 className="text-sm sm:text-base font-black text-slate-900 text-balance">
                      {item.title}
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-600 leading-[1.55] text-pretty">
                      {item.brief}
                    </p>
                  </motion.div>
                );
              })}
            </div>
          </div>

          {/* Cột Phải (5/12): 3 Bước xử lý sự cố & cứu hộ */}
          <div className="lg:col-span-5 flex flex-col gap-5">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-slate-200 pb-4 lg:min-h-[76px]">
              <div className="space-y-1 min-w-0">
                <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight whitespace-nowrap">
                  Xử Lý Sự Cố &amp; Cứu Hộ
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 leading-snug lg:truncate">
                  Hỗ trợ kỹ thuật lưu động toàn Khánh Hòa.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveModal('incident')}
                className="h-10 px-3.5 rounded-xl bg-white hover:bg-rose-50 text-rose-800 font-bold text-xs border border-rose-200 flex items-center gap-1.5 transition-all cursor-pointer shrink-0 self-start sm:self-auto whitespace-nowrap"
              >
                <AlertTriangle className="w-4 h-4 text-rose-700" />
                <span>Mẹo an toàn</span>
              </button>
            </div>

            <div className="bg-white rounded-3xl border border-slate-200/90 p-6 shadow-2xs flex-1 flex flex-col justify-between gap-5">
              <div className="divide-y divide-slate-100">
                {incidentSteps.map((inc) => (
                  <div key={inc.num} className="py-4 first:pt-0 last:pb-0 flex items-start gap-3.5">
                    <div className="w-20 shrink-0 text-center">
                      <div className="text-sm font-black text-rose-700 leading-tight whitespace-nowrap">
                        {inc.metric}
                      </div>
                      <div className="text-xs font-bold text-slate-600 mt-0.5">
                        Bước {inc.num}
                      </div>
                    </div>
                    <div className="space-y-1 min-w-0">
                      <h3 className="text-sm sm:text-base font-black text-slate-900 leading-snug text-balance">
                        {inc.title}
                      </h3>
                      <p className="text-xs sm:text-sm text-slate-600 leading-[1.55] text-pretty">
                        {inc.action}
                      </p>
                    </div>
                  </div>
                ))}
              </div>

              <a
                href={`tel:${hotline.replace(/\s+/g, '')}`}
                className="btn-sheen w-full min-h-[48px] px-5 py-3 rounded-2xl bg-rose-700 hover:bg-rose-800 text-white font-black text-xs sm:text-sm flex items-center justify-center gap-2 shadow-xs transition-all"
              >
                <PhoneCall className="w-4 h-4" />
                <span>Gọi cứu hộ khẩn cấp: {hotline}</span>
              </a>
            </div>
          </div>

        </section>

        {/* ========================================================================= */}
        {/* 5. FAQ ACCORDION 2 CỘT (PROGRESSIVE DISCLOSURE - KẾT LUẬN ĐẦU CÂU)       */}
        {/* ========================================================================= */}
        <section className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 border-b border-slate-200 pb-4">
            <div className="space-y-1 max-w-[62ch]">
              <h2 className="text-xl sm:text-3xl font-black text-slate-900 tracking-tight text-balance">
                Giải Đáp Nhanh Trước Khi Đặt Xe
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 leading-[1.6] text-pretty">
                Nhấp vào từng câu hỏi để xem câu trả lời ngắn gọn trong 2 dòng.
              </p>
            </div>
            <span className="text-xs font-bold text-slate-600">
              {conciseFaqs.length} câu hỏi phổ biến nhất
            </span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
            {conciseFaqs.map((faq, idx) => {
              const isOpen = openFaqs.includes(idx);
              return (
                <div
                  key={idx}
                  className={`rounded-3xl border transition-all duration-200 overflow-hidden bg-white ${
                    isOpen ? 'border-sky-300 shadow-xs' : 'border-slate-200/90 hover:border-sky-200'
                  }`}
                >
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => toggleFaq(idx)}
                    className="w-full min-h-[56px] p-5 flex items-center justify-between text-left text-xs sm:text-sm font-bold text-slate-900 gap-3 cursor-pointer focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-sky-700 select-none"
                  >
                    <span className="flex items-center gap-3">
                      <span
                        className={`w-7 h-7 rounded-xl text-xs font-mono font-bold flex items-center justify-center shrink-0 ${
                          isOpen ? 'bg-sky-800 text-white' : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        0{idx + 1}
                      </span>
                      <span className="leading-snug text-pretty">{faq.q}</span>
                    </span>
                    <ChevronDown
                      className={`w-4 h-4 text-slate-600 shrink-0 transition-transform duration-200 ${
                        isOpen ? 'rotate-180 text-sky-800' : ''
                      }`}
                    />
                  </button>

                  <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      key={`guide-faq-${idx}`}
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
                      className="overflow-hidden"
                    >
                      <div className="px-5 pb-5 pt-2 text-xs sm:text-sm text-slate-600 leading-[1.6] border-t border-slate-100 space-y-1">
                        <p className="font-extrabold text-sky-900 max-w-[60ch] text-pretty">
                          {faq.lead}
                        </p>
                        <p className="max-w-[60ch] text-pretty">
                          {faq.detail}
                        </p>
                      </div>
                    </motion.div>
                  )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        </section>

        {/* ========================================================================= */}
        {/* 6. CTA CHỐT ĐƠN SIÊU GỌN                                                  */}
        {/* ========================================================================= */}
        <section className="rounded-3xl bg-sky-950 text-white p-6 sm:p-10 flex flex-col md:flex-row items-center justify-between gap-6 border border-sky-900">
          <div className="space-y-1.5 text-center md:text-left max-w-[58ch]">
            <h2 className="text-xl sm:text-2xl font-black text-white text-balance">
              Sẵn Sàng Khởi Hành Tại Nha Trang?
            </h2>
            <p className="text-xs sm:text-sm text-sky-100 leading-[1.6] text-pretty">
              Xem bảng giá công khai và chọn xe có sẵn ngay hôm nay cùng {brandName}.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setCustomerTab('vehicles')}
              className="btn-sheen group min-h-[48px] px-6 py-3 rounded-2xl bg-white hover:bg-sky-50 text-slate-900 font-black text-xs sm:text-sm flex items-center gap-2 shadow-md transition-all cursor-pointer active:scale-[0.98]"
            >
              <Zap className="w-4 h-4 text-sky-800" />
              <span>Xem xe và đặt ngay</span>
              <ArrowRight className="w-4 h-4 text-sky-800 transition-transform duration-200 group-hover:translate-x-1" />
            </button>
          </div>
        </section>

      </div>

      {/* ========================================================================= */}
      {/* MODAL PROGRESSIVE DISCLOSURE (CHI TIẾT CHECKLIST 360° / AN TOÀN SỰ CỐ)    */}
      {/* ========================================================================= */}
      <AnimatePresence>
      {activeModal && (
        <motion.div
          key="guide-modal-bg"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
          onClick={() => setActiveModal(null)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="guide-detail-modal-title"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 10 }}
            transition={{ type: 'spring', stiffness: 380, damping: 30 }}
            className="max-w-2xl w-full bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className={`w-10 h-10 rounded-xl text-white flex items-center justify-center shrink-0 ${activeModal === 'inspection' ? 'bg-sky-800' : 'bg-rose-700'}`}>
                  {activeModal === 'inspection' ? <ShieldCheck className="w-5 h-5" /> : <LifeBuoy className="w-5 h-5" />}
                </div>
                <h3 id="guide-detail-modal-title" className="text-base sm:text-lg font-black text-slate-900">
                  {activeModal === 'inspection'
                    ? 'Checklist Chi Tiết Bàn Giao Xe 360°'
                    : 'Hướng Dẫn An Toàn & Cứu Hộ Trên Đường'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                aria-label="Đóng hộp thoại"
                className="min-h-[44px] min-w-[44px] rounded-full text-slate-600 hover:text-slate-900 hover:bg-slate-200/70 flex items-center justify-center transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4 max-h-[65vh] overflow-y-auto">
              {activeModal === 'inspection' ? (
                <div className="divide-y divide-slate-100">
                  {inspectionCards.map((item) => (
                    <div key={item.step} className="py-3.5 first:pt-0 last:pb-0 space-y-1">
                      <div className="font-extrabold text-sm text-slate-900 flex items-center gap-2">
                        <span className="text-xs font-mono font-black text-sky-800 bg-sky-100 px-2 py-0.5 rounded-md">
                          #{item.step}
                        </span>
                        <span>{item.title}</span>
                      </div>
                      <p className="text-xs sm:text-sm text-slate-600 leading-[1.6] text-pretty">
                        {item.detail}
                      </p>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="space-y-4 text-xs sm:text-sm text-slate-700 leading-[1.6]">
                  <p className="font-bold text-slate-900 text-pretty">
                    Ưu tiên số 1 là an toàn của hành khách — luôn giữ bình tĩnh và không tự ý sửa chữa sâu khi chưa báo kỹ thuật.
                  </p>
                  <ul className="space-y-2.5">
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-rose-700 shrink-0 mt-0.5" />
                      <span><strong>Đỗ đúng vị trí:</strong> Đưa xe sát lề phải, bật đèn khẩn cấp, tránh đỗ ngay góc cua đèo Lương Sơn hoặc Vĩnh Hy.</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-rose-700 shrink-0 mt-0.5" />
                      <span><strong>Chụp hiện trường:</strong> Nếu có va chạm giao thông, chụp 3–4 góc tổng thể để làm hồ sơ bảo hiểm 2 chiều.</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-rose-700 shrink-0 mt-0.5" />
                      <span><strong>Gửi định vị Zalo:</strong> Chia sẻ trực tiếp tọa độ GPS cho tổng đài {hotline} để xe cứu hộ tiếp cận nhanh nhất.</span>
                    </li>
                  </ul>
                </div>
              )}
            </div>

            <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex justify-end">
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                className="min-h-[44px] px-6 py-2 rounded-xl bg-sky-800 hover:bg-sky-900 text-white font-bold text-xs sm:text-sm cursor-pointer transition-colors"
              >
                Đã hiểu
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
      </AnimatePresence>
    </div>
  );
};
