import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useApp } from '../../context/AppContext';
import {
  MapPin,
  Phone,
  Clock,
  CheckCircle2,
  Send,
  Sparkles,
  ExternalLink,
  MessageSquare,
  User,
  PhoneCall,
  ChevronDown,
  Navigation,
  LocateFixed,
  Building2,
  QrCode,
  Plane,
  Train,
  FileText,
  Users,
  LifeBuoy,
  ArrowRight,
  Mail,
  Car,
  Bike
} from 'lucide-react';

import nhaTrangCoastalBay from '../../assets/images/nha_trang_coastal_bay.jpg';

type StationId = 'showroom' | 'airport' | 'train';

export const ContactCustomerView: React.FC = () => {
  const { settings, showToast } = useApp();

  const hotline = settings?.hotline || '0905 888 999';
  const email = settings?.email || 'hotro@driverent.vn';

  // Form state
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [vehicleInterest, setVehicleInterest] = useState<'car' | 'motorbike' | 'chauffeur'>('car');
  const [message, setMessage] = useState('');
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [selectedTag, setSelectedTag] = useState<string | null>(null);

  // GPS Geolocation state
  const [isLocating, setIsLocating] = useState(false);
  const [gpsLocation, setGpsLocation] = useState<{ lat: number; lng: number } | null>(null);

  // Progressive Disclosure: Tab 3 trạm bàn giao
  const [selectedStation, setSelectedStation] = useState<StationId>('showroom');

  // Progressive Disclosure: FAQ Accordion
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);

  // Submitted ticket summary
  const [lastSubmittedInfo, setLastSubmittedInfo] = useState<{
    name: string;
    phone: string;
    category: 'car' | 'motorbike' | 'chauffeur';
    tagLabel?: string;
    gps?: { lat: number; lng: number };
  } | null>(null);

  // 1. 4 ĐIỂM NHẤN DỊCH VỤ NỔI BẬT (ĐỒNG BỘ 100% VỚI TRANG QUY ĐỊNH VÀ HƯỚNG DẪN)
  const contactMetrics = [
    {
      metric: '24/7',
      label: 'Tổng đài cứu hộ SOS',
      sub: 'Trực ban xuyên suốt ngày đêm, tiếp nhận và hỗ trợ xử lý tức thì.',
      icon: PhoneCall,
      accent: 'text-rose-800 bg-rose-100'
    },
    {
      metric: 'Kịp thời',
      label: 'Cứu hộ lưu động toàn tỉnh',
      sub: 'Kỹ thuật viên hỗ trợ nhanh chóng vá vỏ, kích bình, sự cố trên đường.',
      icon: LifeBuoy,
      accent: 'text-sky-800 bg-sky-100'
    },
    {
      metric: 'Phản hồi sớm',
      label: 'Tư vấn Zalo & WhatsApp',
      sub: 'Giải đáp thắc mắc, gửi ảnh thực tế và báo giá minh bạch nhanh chóng.',
      icon: MessageSquare,
      accent: 'text-emerald-800 bg-emerald-100'
    },
    {
      metric: 'Linh hoạt',
      label: 'Giao nhận Sân bay CXR',
      sub: 'Hẹn gặp tại sảnh đến Cam Ranh theo đúng số hiệu chuyến bay thực tế.',
      icon: Plane,
      accent: 'text-cyan-800 bg-cyan-100'
    }
  ];

  // 2. 3 TRẠM BÀN GIAO TRỌNG ĐIỂM (TINH GỌN BULLET IN ĐẬM)
  const stations = [
    {
      id: 'showroom' as const,
      tabLabel: 'Showroom 25 Lê Lợi',
      name: 'Showroom Trung Tâm Lê Lợi',
      badge: 'Trạm chính',
      benefit: 'Xem xe trực tiếp, làm thủ tục và nhận chìa khóa nhanh gọn.',
      address: '25 Lê Lợi, P. Xương Huân, TP. Nha Trang',
      hours: '06:00 – 22:00 hằng ngày',
      bullets: [
        { lead: 'Vị trí trung tâm:', text: 'Ngã 4 Lê Lợi – Phan Chu Trinh, cách biển khoảng 400m.' },
        { lead: 'Bãi đỗ thuận tiện:', text: 'Không gian rộng rãi để khách đến xem và nhận xe.' }
      ],
      icon: Building2,
      mapQuery: '25%20L%C3%AA%20L%E1%BB%A3i%2C%20X%C6%B0%C6%A1ng%20Hu%C3%A2n%2C%20Nha%20Trang%2C%20Kh%C3%A1nh%20H%C3%B2a',
      directionsUrl: 'https://www.google.com/maps/dir/?api=1&destination=25+L%C3%AA+L%E1%BB%A3i,+X%C6%B0%C6%A1ng+Hu%C3%A2n,+Nha+Trang,+Kh%C3%A1nh+H%C3%B2a',
      coords: '12.2532° N, 109.1947° E'
    },
    {
      id: 'airport' as const,
      tabLabel: 'Sân bay Cam Ranh',
      name: 'Sân Bay Quốc Tế Cam Ranh (CXR)',
      badge: 'Giao sảnh sân bay',
      benefit: 'Hỗ trợ đón nhận xe linh hoạt theo lịch trình chuyến bay thực tế.',
      address: 'Cổng Ga Đến Quốc Nội (T1) & Quốc Tế (T2), Cam Ranh',
      hours: 'Linh hoạt theo giờ bay',
      bullets: [
        { lead: 'Đón tại ga đến:', text: 'Nhân viên hẹn đón tại khu vực Cột 3–5 cửa ra sảnh.' },
        { lead: 'Bàn giao nhanh chóng:', text: 'Hỗ trợ sắp xếp hành lý thuận tiện tại bãi đỗ đối diện.' }
      ],
      icon: Plane,
      mapQuery: 'Cam%20Ranh%20International%20Airport%2C%20Khanh%20Hoa',
      directionsUrl: 'https://www.google.com/maps/dir/?api=1&destination=Cam+Ranh+International+Airport,+Khanh+Hoa',
      coords: '11.9981° N, 109.2193° E'
    },
    {
      id: 'train' as const,
      tabLabel: 'Ga Nha Trang',
      name: 'Ga Đường Sắt Nha Trang',
      badge: 'Quảng Trường 19/8',
      benefit: 'Thuận tiện đón nhận xe nhanh chóng ngay khu vực cổng ga.',
      address: '17 Thái Nguyên, P. Phước Tân, TP. Nha Trang',
      hours: '06:00 – 22:00 theo giờ tàu',
      bullets: [
        { lead: 'Đón tàu Bắc – Nam:', text: 'Linh hoạt điều chỉnh giờ gặp theo lịch tàu đến thực tế.' },
        { lead: 'Bàn giao tiện lợi:', text: 'Hỗ trợ giao nhận xe nhanh gọn ngay tại khu vực cổng ga.' }
      ],
      icon: Train,
      mapQuery: 'Ga%20Nha%20Trang%2C%20Th%C3%A1i%20Nguy%C3%AAn%2C%20Nha%20Trang',
      directionsUrl: 'https://www.google.com/maps/dir/?api=1&destination=Ga+Nha+Trang,+Th%C3%A1i+Nguy%C3%AAn,+Nha+Trang',
      coords: '12.2472° N, 109.1868° E'
    }
  ];

  const activeStationData = stations.find((s) => s.id === selectedStation) || stations[0];

  // Quick dispatch tags (Lucide SVG icons đồng bộ)
  const quickTags = [
    {
      id: 'sos',
      label: 'Cứu hộ khẩn cấp',
      icon: LifeBuoy,
      category: 'car' as const,
      presetMsg: 'Tôi cần cứu hộ xe gặp sự cố (thủng lốp / ắc quy / chết máy) tại Nha Trang.'
    },
    {
      id: 'airport',
      label: 'Giao xe Sân bay CXR',
      icon: Plane,
      category: 'car' as const,
      presetMsg: 'Tôi cần giao xe tại Sân bay Cam Ranh theo mã chuyến bay.'
    },
    {
      id: 'family',
      label: 'Tư vấn ô tô tự lái',
      icon: Car,
      category: 'car' as const,
      presetMsg: 'Tôi cần tư vấn thuê ô tô tự lái giao tận khách sạn Nha Trang.'
    },
    {
      id: 'bike',
      label: 'Thuê xe máy / điện',
      icon: Bike,
      category: 'motorbike' as const,
      presetMsg: 'Tôi muốn thuê xe máy / xe điện VinFast giao tận nơi.'
    }
  ];

  const handleSelectTag = (tag: typeof quickTags[0]) => {
    if (selectedTag === tag.id) {
      setSelectedTag(null);
    } else {
      setSelectedTag(tag.id);
      setVehicleInterest(tag.category);
      if (!message || quickTags.some((q) => q.presetMsg === message)) {
        setMessage(tag.presetMsg);
      }
    }
  };

  // Auto-format Vietnamese phone numbers
  const formatPhoneNumber = (val: string) => {
    const raw = val.replace(/[^\d+]/g, '');
    if (raw.startsWith('+84')) {
      const rest = raw.slice(3).replace(/\D/g, '').slice(0, 9);
      if (rest.length <= 3) return `+84 ${rest}`;
      if (rest.length <= 6) return `+84 ${rest.slice(0, 3)} ${rest.slice(3)}`;
      return `+84 ${rest.slice(0, 3)} ${rest.slice(3, 6)} ${rest.slice(6, 9)}`;
    }
    const digits = raw.replace(/\D/g, '').slice(0, 11);
    if (digits.length <= 4) return digits;
    if (digits.length <= 7) return `${digits.slice(0, 4)} ${digits.slice(4)}`;
    return `${digits.slice(0, 4)} ${digits.slice(4, 7)} ${digits.slice(7, 11)}`;
  };

  // 1-Touch satellite GPS geolocation
  const handleGetGPS = () => {
    if (!navigator.geolocation) {
      showToast('Trình duyệt không hỗ trợ định vị GPS trực tiếp.', 'error');
      return;
    }
    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = parseFloat(pos.coords.latitude.toFixed(5));
        const lng = parseFloat(pos.coords.longitude.toFixed(5));
        setGpsLocation({ lat, lng });
        setIsLocating(false);
        showToast(`Đã xác định vị trí vệ tinh: ${lat}, ${lng}`, 'success');

        const gpsNote = `[Tọa độ GPS: ${lat}, ${lng}]`;
        setMessage((prev) => (prev.includes(gpsNote) ? prev : `${prev ? prev + '\n' : ''}${gpsNote}`));
      },
      () => {
        setIsLocating(false);
        showToast('Chưa thể lấy vị trí. Vui lòng cấp quyền truy cập vị trí.', 'error');
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || !phone.trim()) {
      showToast('Vui lòng nhập Họ tên và Số điện thoại liên hệ.', 'error');
      return;
    }

    setLastSubmittedInfo({
      name: fullName,
      phone: phone,
      category: vehicleInterest,
      tagLabel: selectedTag ? quickTags.find((q) => q.id === selectedTag)?.label : undefined,
      gps: gpsLocation || undefined
    });
    setIsSubmitted(true);
    showToast('Đã gửi thông tin! Điều phối viên sẽ liên hệ lại sớm nhất.', 'success');
  };

  // FAQ Kim tự tháp ngược (Kết luận in đậm ngay dòng đầu, không cam kết cứng)
  const faqs = [
    {
      q: 'Hạ cánh tối muộn tại Cam Ranh có hỗ trợ giao xe không?',
      lead: 'Có — Hỗ trợ giao nhận linh hoạt cả khung giờ tối muộn.',
      detail: 'Bạn chỉ cần gửi số hiệu chuyến bay để điều phối viên sắp xếp đón xe nhanh chóng.'
    },
    {
      q: 'Có hỗ trợ giao xe tận khách sạn nội thành Nha Trang không?',
      lead: 'Có — Giao nhận tận nơi nhanh gọn tại khu vực nội thành.',
      detail: 'Vui lòng nhắn tên khách sạn và lịch trình để nhân viên tư vấn phương án giao xe thuận tiện nhất.'
    },
    {
      q: 'Xe gặp sự cố giữa đường thì gọi cứu hộ thế nào?',
      lead: `Gọi ngay ${hotline} hoặc bấm nút gửi GPS bên trên.`,
      detail: 'Đội kỹ thuật lưu động sẽ tiếp nhận và di chuyển hỗ trợ bạn trong thời gian sớm nhất.'
    },
    {
      q: 'Khách công tác cần xuất hóa đơn VAT điện tử thì sao?',
      lead: 'Hỗ trợ xuất hóa đơn VAT điện tử nhanh chóng.',
      detail: `Bạn chỉ cần gửi mã số thuế và thông tin công ty qua Zalo hoặc email ${email}.`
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
                <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black tracking-tight text-white leading-tight text-balance">
                  Liên Hệ &amp; Hỗ Trợ Nhanh Tại Nha Trang
                </h1>
                <p className="text-xs sm:text-sm lg:text-base text-sky-100 leading-relaxed text-pretty">
                  Tiếp nhận cuộc gọi nhanh chóng. Hỗ trợ cứu hộ kịp thời. Giao nhận linh hoạt tại Nha Trang &amp; Sân bay Cam Ranh.
                </p>
              </div>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 sm:gap-3 shrink-0 w-full sm:w-auto">
                <a
                  href={`tel:${hotline.replace(/\s+/g, '')}`}
                  className="w-full sm:w-auto min-h-[42px] sm:min-h-[46px] px-5 py-2 sm:py-2.5 rounded-xl sm:rounded-2xl bg-white hover:bg-rose-50 text-slate-900 font-black text-xs sm:text-sm shadow-md flex items-center justify-center gap-2 transition-all cursor-pointer active:scale-[0.98]"
                >
                  <PhoneCall className="w-4 h-4 text-rose-700" />
                  <span>Gọi SOS: {hotline}</span>
                </a>
                <a
                  href={`https://zalo.me/${hotline.replace(/\s+/g, '')}`}
                  target="_blank"
                  rel="noreferrer"
                  className="w-full sm:w-auto min-h-[42px] sm:min-h-[46px] px-5 py-2 sm:py-2.5 rounded-xl sm:rounded-2xl bg-sky-500/25 hover:bg-sky-500/35 text-white font-bold text-xs sm:text-sm border border-sky-400/50 flex items-center justify-center gap-2 transition-all"
                >
                  <MessageSquare className="w-4 h-4 text-sky-300" />
                  <span>Chat Zalo OA</span>
                </a>
              </div>
            </div>
          </div>

          {/* 4 ĐIỂM NHẤN DỊCH VỤ NẰM Ở ĐÁY MÀN HÌNH ĐẦU TIÊN (ĐỒNG BỘ 100% VỚI TRANG QUY ĐỊNH) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3.5 lg:gap-4 mt-3 sm:mt-4 shrink-0">
            {contactMetrics.map((item, idx) => {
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
        {/* 2. 3 KÊNH KẾT NỐI TRỰC TIẾP (GRID 3 THẺ ĐỘC LẬP, ZERO NESTED CARDS)      */}
        {/* ========================================================================= */}
        <section className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 border-b-2 border-slate-300 pb-4">
            <div className="space-y-1 max-w-[62ch]">
              <h2 className="text-xl sm:text-3xl font-black text-slate-900 tracking-tight text-balance">
                Đường Dây Nóng &amp; Hỗ Trợ Đa Kênh
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 leading-[1.6] text-pretty">
                Chọn kênh phù hợp nhất — đội ngũ trực ban 24/7 kể cả Lễ, Tết.
              </p>
            </div>
            <span className="text-xs font-bold text-slate-600">
              Toàn tỉnh Khánh Hòa
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Kênh 1: Tổng đài SOS 24/7 */}
            <motion.div
              initial={{ opacity: 0, y: 22 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.15 }}
              transition={{ duration: 0.44, delay: 0, ease: [0.22, 1, 0.36, 1] }}
              className="bg-white rounded-3xl border-2 border-rose-200 hover:border-rose-400 hover:shadow-md p-6 shadow-2xs flex flex-col justify-between space-y-5 transition-all"
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div className="w-10 h-10 rounded-xl bg-rose-100 text-rose-800 flex items-center justify-center shrink-0">
                      <PhoneCall className="w-5 h-5" />
                    </div>
                    <h3 className="font-black text-slate-900 text-base text-balance">Tổng Đài Cứu Hộ SOS</h3>
                  </div>
                  <span className="text-xs font-black px-2.5 py-0.5 rounded-full bg-rose-700 text-white shrink-0">
                    24/7
                  </span>
                </div>

                <ul className="space-y-2 text-xs sm:text-sm text-slate-600 leading-[1.55]">
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-rose-700 shrink-0 mt-0.5" />
                    <span className="text-pretty"><strong className="text-slate-900">Hỗ trợ sự cố:</strong> Điều phối vá vỏ, kích bình &amp; đổi xe nhanh chóng.</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-rose-700 shrink-0 mt-0.5" />
                    <span className="text-pretty"><strong className="text-slate-900">Đổi giờ bay:</strong> Hỗ trợ điều chỉnh lịch giao xe linh hoạt.</span>
                  </li>
                </ul>
              </div>

              <a
                href={`tel:${hotline.replace(/\s+/g, '')}`}
                className="btn-sheen min-h-[52px] px-4 py-3 rounded-2xl bg-rose-700 hover:bg-rose-800 text-white text-center font-black transition-all shadow-xs flex items-center justify-center gap-2"
              >
                <PhoneCall className="w-4 h-4 shrink-0" />
                <span className="text-lg font-mono tracking-tight tabular-nums">{hotline}</span>
              </a>
            </motion.div>

            {/* Kênh 2: Zalo OA & WhatsApp */}
            <motion.div
              initial={{ opacity: 0, y: 22 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.15 }}
              transition={{ duration: 0.44, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
              className="bg-white rounded-3xl border border-slate-200/90 hover:border-sky-400 hover:shadow-md p-6 shadow-2xs flex flex-col justify-between space-y-5 transition-all"
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div className="w-10 h-10 rounded-xl bg-sky-100 text-sky-800 flex items-center justify-center shrink-0">
                      <QrCode className="w-5 h-5" />
                    </div>
                    <h3 className="font-black text-slate-900 text-base text-balance">Zalo &amp; WhatsApp</h3>
                  </div>
                  <span className="text-xs font-black px-2.5 py-0.5 rounded-full bg-sky-800 text-white shrink-0">
                    Phản hồi nhanh
                  </span>
                </div>

                <ul className="space-y-2 text-xs sm:text-sm text-slate-600 leading-[1.55]">
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-sky-700 shrink-0 mt-0.5" />
                    <span className="text-pretty"><strong className="text-slate-900">Ảnh xe thực tế:</strong> Gửi hình &amp; clip tình trạng xe nhanh chóng.</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-sky-700 shrink-0 mt-0.5" />
                    <span className="text-pretty"><strong className="text-slate-900">Đa ngôn ngữ:</strong> Hỗ trợ tiếng Việt, Anh &amp; Nga.</span>
                  </li>
                </ul>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <a
                  href={`https://zalo.me/${hotline.replace(/\s+/g, '')}`}
                  target="_blank"
                  rel="noreferrer"
                  className="min-h-[48px] px-3 py-2 rounded-xl bg-sky-800 hover:bg-sky-900 text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-1.5 shadow-2xs transition-all"
                >
                  <MessageSquare className="w-4 h-4 shrink-0" />
                  <span>Zalo OA</span>
                </a>
                <a
                  href={`https://wa.me/${hotline.replace(/\s+/g, '').replace(/^0/, '84')}`}
                  target="_blank"
                  rel="noreferrer"
                  className="min-h-[48px] px-3 py-2 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-1.5 shadow-2xs transition-all"
                >
                  <Users className="w-4 h-4 shrink-0" />
                  <span>WhatsApp</span>
                </a>
              </div>
            </motion.div>

            {/* Kênh 3: Hợp đồng doanh nghiệp & VAT */}
            <motion.div
              initial={{ opacity: 0, y: 22 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.15 }}
              transition={{ duration: 0.44, delay: 0.16, ease: [0.22, 1, 0.36, 1] }}
              className="bg-white rounded-3xl border border-slate-200/90 hover:border-sky-400 hover:shadow-md p-6 shadow-2xs flex flex-col justify-between space-y-5 transition-all"
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div className="w-10 h-10 rounded-xl bg-slate-100 text-slate-800 flex items-center justify-center shrink-0">
                      <FileText className="w-5 h-5" />
                    </div>
                    <h3 className="font-black text-slate-900 text-base text-balance">Hợp Đồng &amp; VAT</h3>
                  </div>
                  <span className="text-xs font-black px-2.5 py-0.5 rounded-full bg-slate-900 text-white shrink-0">
                    Doanh nghiệp
                  </span>
                </div>

                <ul className="space-y-2 text-xs sm:text-sm text-slate-600 leading-[1.55]">
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-slate-700 shrink-0 mt-0.5" />
                    <span className="text-pretty"><strong className="text-slate-900">Hỗ trợ VAT:</strong> Xuất hóa đơn điện tử nhanh gọn theo yêu cầu.</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-slate-700 shrink-0 mt-0.5" />
                    <span className="text-pretty"><strong className="text-slate-900">Thuê dài hạn:</strong> Ưu đãi riêng cho đoàn &amp; công tác.</span>
                  </li>
                </ul>
              </div>

              <a
                href={`mailto:${email}`}
                className="min-h-[48px] px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-2 transition-all truncate"
              >
                <Mail className="w-4 h-4 shrink-0" />
                <span className="truncate">{email}</span>
              </a>
            </motion.div>
          </div>
        </section>

        {/* ========================================================================= */}
        {/* 3. GỬI YÊU CẦU NHANH & ĐỊNH VỊ CỨU HỘ GPS 1-CHẠM (ƯU TIÊN LÊN TRÊN SHOWROOM)     */}
        {/* ========================================================================= */}
        <section className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 border-b border-slate-200 pb-4">
            <div className="space-y-1 max-w-[62ch]">
              <h2 className="text-xl sm:text-3xl font-black text-slate-900 tracking-tight text-balance">
                Gửi Yêu Cầu Hỗ Trợ Hoặc Tọa Độ Cứu Hộ
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 leading-[1.6] text-pretty">
                Chọn nhu cầu 1-chạm để điền sẵn nội dung — điều phối viên sẽ liên hệ lại nhanh chóng.
              </p>
            </div>
            <span className="text-xs font-bold text-emerald-800">
              Bảo mật thông tin khách hàng
            </span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Cột Trái (5/12): Chọn nhanh nhu cầu & Định vị GPS cứu hộ */}
            <div className="lg:col-span-5 bg-white rounded-3xl border border-slate-200/90 p-6 shadow-2xs space-y-6">
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm sm:text-base font-black text-slate-900 flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-sky-800" />
                    <span>Chọn nhanh nhu cầu</span>
                  </h3>
                  {selectedTag && (
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedTag(null);
                        setMessage('');
                      }}
                      className="text-xs text-sky-800 hover:underline font-bold cursor-pointer"
                    >
                      Bỏ chọn
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-2.5">
                  {quickTags.map((tag) => {
                    const isSelected = selectedTag === tag.id;
                    const TagIcon = tag.icon;
                    return (
                      <button
                        key={tag.id}
                        type="button"
                        onClick={() => handleSelectTag(tag)}
                        className={`min-h-[46px] text-left px-4 py-2.5 rounded-xl border text-xs sm:text-sm font-bold transition-all cursor-pointer flex items-center justify-between gap-2 ${
                          isSelected
                            ? 'bg-sky-800 text-white border-sky-800 shadow-xs'
                            : 'bg-slate-50 text-slate-800 border-slate-200 hover:bg-sky-50 hover:border-sky-300'
                        }`}
                      >
                        <span className="flex items-center gap-2 min-w-0">
                          <TagIcon className={`w-4 h-4 shrink-0 ${isSelected ? 'text-cyan-300' : 'text-sky-700'}`} />
                          <span className="truncate">{tag.label}</span>
                        </span>
                        {isSelected && <CheckCircle2 className="w-4 h-4 shrink-0 text-white" />}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Thanh lấy tọa độ GPS cứu hộ (phẳng, ngăn bằng đường kẻ thay vì nested card) */}
              <div className="pt-5 border-t border-slate-200 space-y-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-sm font-black text-slate-900">
                    <LocateFixed className="w-4 h-4 text-rose-700 shrink-0" />
                    <span>Xe gặp sự cố? Gửi tọa độ GPS</span>
                  </div>
                  <p className="text-xs text-slate-600 leading-[1.55] text-pretty">
                    {gpsLocation
                      ? `Đã lấy tọa độ vệ tinh: ${gpsLocation.lat}, ${gpsLocation.lng}`
                      : 'Tự động đính kèm vị trí chính xác để đội cứu hộ tiếp cận nhanh nhất.'}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleGetGPS}
                  disabled={isLocating}
                  className={`w-full min-h-[46px] px-4 py-2.5 rounded-xl text-xs sm:text-sm font-black transition-all flex items-center justify-center gap-2 cursor-pointer ${
                    gpsLocation
                      ? 'bg-emerald-800 hover:bg-emerald-900 text-white'
                      : 'bg-slate-900 hover:bg-slate-800 text-white'
                  }`}
                >
                  <LocateFixed className={`w-4 h-4 ${isLocating ? 'animate-spin' : ''}`} />
                  <span>
                    {isLocating
                      ? 'Đang lấy tọa độ...'
                      : gpsLocation
                      ? 'Đã lấy GPS (Cập nhật lại)'
                      : 'Lấy định vị GPS 1-chạm'}
                  </span>
                </button>
              </div>
            </div>

            {/* Cột Phải (7/12): Form liên hệ 3 trường tinh gọn */}
            <div className="lg:col-span-7 bg-white rounded-3xl border border-slate-200/90 p-6 sm:p-8 shadow-2xs">
              {isSubmitted ? (
                <div className="py-4 text-center space-y-5 max-w-lg mx-auto">
                  <div className="w-14 h-14 rounded-full bg-emerald-100 text-emerald-800 flex items-center justify-center mx-auto">
                    <CheckCircle2 className="w-8 h-8" />
                  </div>

                  <div className="space-y-1.5">
                    <h3 className="font-black text-xl text-slate-900 text-balance">
                      Đã Tiếp Nhận Yêu Cầu Thành Công
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-600 leading-[1.6] text-pretty">
                      Điều phối viên sẽ liên hệ lại qua số{' '}
                      <strong className="text-sky-900 font-mono">{lastSubmittedInfo?.phone || phone}</strong> trong thời gian sớm nhất.
                    </p>
                  </div>

                  <div className="divide-y divide-slate-100 text-left text-xs sm:text-sm border-y border-slate-200">
                    <div className="py-2.5 flex items-center justify-between gap-2">
                      <span className="text-slate-600">Khách hàng</span>
                      <span className="font-bold text-slate-900">{lastSubmittedInfo?.name || fullName}</span>
                    </div>
                    <div className="py-2.5 flex items-center justify-between gap-2">
                      <span className="text-slate-600">Nhu cầu</span>
                      <span className="font-bold text-slate-900">{lastSubmittedInfo?.tagLabel || 'Hỗ trợ nhanh'}</span>
                    </div>
                    {lastSubmittedInfo?.gps && (
                      <div className="py-2.5 flex items-center justify-between gap-2">
                        <span className="text-slate-600">Tọa độ GPS</span>
                        <span className="font-mono font-bold text-rose-700">
                          {lastSubmittedInfo.gps.lat}, {lastSubmittedInfo.gps.lng}
                        </span>
                      </div>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setIsSubmitted(false);
                      setMessage('');
                      setSelectedTag(null);
                      setGpsLocation(null);
                    }}
                    className="min-h-[46px] px-6 py-2.5 rounded-xl bg-sky-800 hover:bg-sky-900 text-white font-bold text-xs sm:text-sm transition-all cursor-pointer"
                  >
                    Gửi thêm yêu cầu khác
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label htmlFor="contact-fullname" className="block text-xs font-bold text-slate-700">
                        <span className="flex items-center gap-1.5">
                          <User className="w-3.5 h-3.5 text-sky-800" />
                          <span>Họ và tên</span>
                          <span className="text-rose-700 font-bold">*</span>
                        </span>
                      </label>
                      <input
                        id="contact-fullname"
                        type="text"
                        required
                        placeholder="Nguyễn Văn A"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        className="w-full px-4 py-2.5 min-h-[46px] bg-slate-50 hover:bg-white focus:bg-white border border-slate-300 focus:border-sky-700 focus:ring-2 focus:ring-sky-600/20 rounded-xl text-sm font-medium text-slate-900 placeholder:text-slate-500 focus:outline-hidden transition-all"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label htmlFor="contact-phone" className="block text-xs font-bold text-slate-700">
                        <span className="flex items-center gap-1.5">
                          <Phone className="w-3.5 h-3.5 text-sky-800" />
                          <span>Số điện thoại</span>
                          <span className="text-rose-700 font-bold">*</span>
                        </span>
                      </label>
                      <input
                        id="contact-phone"
                        type="tel"
                        required
                        placeholder="0905 123 456"
                        value={phone}
                        onChange={(e) => setPhone(formatPhoneNumber(e.target.value))}
                        className="w-full px-4 py-2.5 min-h-[46px] bg-slate-50 hover:bg-white focus:bg-white border border-slate-300 focus:border-sky-700 focus:ring-2 focus:ring-sky-600/20 rounded-xl text-sm font-mono font-medium text-slate-900 placeholder:text-slate-500 focus:outline-hidden transition-all"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="contact-message" className="block text-xs font-bold text-slate-700">
                      <span className="flex items-center gap-1.5">
                        <MessageSquare className="w-3.5 h-3.5 text-sky-800" />
                        <span>Nội dung yêu cầu hoặc vị trí xe</span>
                      </span>
                    </label>
                    <textarea
                      id="contact-message"
                      rows={4}
                      placeholder="Nhập mã chuyến bay, tên khách sạn hoặc tình trạng xe cần hỗ trợ..."
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      className="w-full px-4 py-3 bg-slate-50 hover:bg-white focus:bg-white border border-slate-300 focus:border-sky-700 focus:ring-2 focus:ring-sky-600/20 rounded-xl text-sm font-medium text-slate-900 placeholder:text-slate-500 focus:outline-hidden transition-all leading-[1.6]"
                    />
                  </div>

                  <button
                    type="submit"
                    className="btn-sheen w-full min-h-[48px] py-3 bg-sky-800 hover:bg-sky-900 text-white font-black text-xs sm:text-sm rounded-2xl shadow-sm transition-all cursor-pointer flex items-center justify-center gap-2 active:scale-[0.99]"
                  >
                    <Send className="w-4 h-4" />
                    <span>Gửi yêu cầu điều phối ngay</span>
                  </button>
                </form>
              )}
            </div>
          </div>
        </section>

        {/* ========================================================================= */}
        {/* 4. PROGRESSIVE DISCLOSURE: TABS 3 TRẠM BÀN GIAO + BẢN ĐỒ GOOGLE MAPS     */}
        {/* ========================================================================= */}
        <section className="space-y-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-slate-200 pb-4">
            <div className="space-y-1 max-w-[62ch]">
              <h2 className="text-xl sm:text-3xl font-black text-slate-900 tracking-tight text-balance">
                3 Trạm Bàn Giao &amp; Bản Đồ Trực Quan
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 leading-[1.6] text-pretty">
                Chọn điểm gần bạn nhất để xem địa chỉ, giờ phục vụ và mở chỉ đường Google Maps.
              </p>
            </div>

            {/* Segmented Tabs 3 trạm >= 44px */}
            <div
              role="tablist"
              aria-label="Chọn trạm bàn giao xe"
              className="flex items-center gap-1.5 bg-slate-200/70 p-1.5 rounded-2xl overflow-x-auto no-scrollbar touch-pan-x"
            >
              {stations.map((st) => {
                const IconComp = st.icon;
                const isActive = selectedStation === st.id;
                return (
                  <button
                    key={st.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setSelectedStation(st.id)}
                    className={`relative min-h-[44px] px-4 py-2 rounded-xl text-xs sm:text-sm font-bold flex items-center gap-2 whitespace-nowrap transition-colors cursor-pointer select-none ${
                      isActive
                        ? 'text-white'
                        : 'text-slate-700 hover:text-slate-900 hover:bg-white/70'
                    }`}
                  >
                    {isActive && (
                      <motion.span
                        layoutId="contact-station-tab-pill"
                        transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                        className="absolute inset-0 rounded-xl bg-sky-800 shadow-xs"
                      />
                    )}
                    <IconComp className="w-4 h-4 shrink-0 relative z-10" />
                    <span className="relative z-10">{st.tabLabel}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            {/* Cột Trái (5/12): Thông tin trạm đang chọn */}
            <div className="lg:col-span-5 bg-white rounded-3xl border border-slate-200/90 p-6 sm:p-8 shadow-2xs flex flex-col justify-between space-y-6">
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-3 flex-wrap">
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 rounded-2xl bg-sky-800 text-white flex items-center justify-center shrink-0">
                      <activeStationData.icon className="w-5 h-5" />
                    </div>
                    <h3 className="text-lg font-black text-slate-900 leading-snug text-balance">
                      {activeStationData.name}
                    </h3>
                  </div>
                  <span className="text-xs font-extrabold text-sky-900 bg-sky-100 px-3 py-1 rounded-full border border-sky-200">
                    {activeStationData.badge}
                  </span>
                </div>

                {/* Kim tự tháp ngược: Lợi ích cốt lõi */}
                <p className="text-sm font-bold text-sky-900 leading-[1.6] text-pretty">
                  {activeStationData.benefit}
                </p>

                <div className="divide-y divide-slate-100 text-xs sm:text-sm pt-2 border-t border-slate-100">
                  <div className="py-3 flex items-start gap-2.5">
                    <MapPin className="w-4 h-4 text-sky-700 shrink-0 mt-0.5" />
                    <span className="text-slate-800 font-semibold text-pretty">{activeStationData.address}</span>
                  </div>
                  <div className="py-3 flex items-center gap-2.5">
                    <Clock className="w-4 h-4 text-sky-700 shrink-0" />
                    <span className="text-slate-800 font-semibold">{activeStationData.hours}</span>
                  </div>
                </div>

                <ul className="space-y-2.5 pt-2 border-t border-slate-100 text-xs sm:text-sm text-slate-600 leading-[1.55]">
                  {activeStationData.bullets.map((b, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-sky-700 shrink-0 mt-0.5" />
                      <span className="text-pretty">
                        <strong className="text-slate-900">{b.lead}</strong> {b.text}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="flex items-center gap-2.5 pt-2">
                <a
                  href={activeStationData.directionsUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="btn-sheen flex-1 min-h-[48px] px-4 py-2.5 rounded-xl bg-sky-800 hover:bg-sky-900 text-white text-xs sm:text-sm font-black flex items-center justify-center gap-2 transition-all shadow-xs"
                >
                  <Navigation className="w-4 h-4" />
                  <span>Chỉ đường Google Maps</span>
                </a>
                <a
                  href={`https://www.google.com/maps/search/?api=1&query=${activeStationData.mapQuery}`}
                  target="_blank"
                  rel="noreferrer"
                  aria-label="Mở bản đồ toàn màn hình"
                  title="Mở bản đồ toàn màn hình"
                  className="min-h-[48px] min-w-[48px] rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 flex items-center justify-center border border-slate-200 transition-all"
                >
                  <ExternalLink className="w-4 h-4" />
                </a>
              </div>
            </div>

            {/* Cột Phải (7/12): Khung bản đồ Google Maps trực quan */}
            <div className="lg:col-span-7 bg-white rounded-3xl border border-slate-200/90 overflow-hidden shadow-2xs flex flex-col min-h-[380px] sm:min-h-[440px]">
              <div className="px-5 py-3.5 bg-white border-b border-slate-200 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <MapPin className="w-4 h-4 text-sky-800 shrink-0" />
                  <span className="text-xs sm:text-sm font-black text-slate-900 truncate">
                    {activeStationData.name}
                  </span>
                </div>
                <span className="text-xs font-mono font-bold text-slate-600 bg-slate-100 px-2.5 py-0.5 rounded-lg border border-slate-200 shrink-0 hidden sm:inline-block">
                  {activeStationData.coords}
                </span>
              </div>

              <div className="flex-1 w-full relative">
                <iframe
                  title={`Bản đồ ${activeStationData.name}`}
                  src={`https://maps.google.com/maps?q=${activeStationData.mapQuery}&t=&z=15&ie=UTF8&iwloc=&output=embed`}
                  className="w-full h-full min-h-[340px] border-0"
                  loading="lazy"
                  allowFullScreen
                  referrerPolicy="no-referrer-when-downgrade"
                />
              </div>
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
                Giải Đáp Nhanh Về Giao Nhận &amp; Cứu Hộ
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 leading-[1.6] text-pretty">
                Nhấp từng câu hỏi để xem câu trả lời ngắn gọn trong 2 dòng.
              </p>
            </div>
            <span className="text-xs font-bold text-slate-600">
              {faqs.length} câu hỏi phổ biến
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
            {faqs.map((faq, idx) => {
              const isOpen = openFaqIndex === idx;
              return (
                <div
                  key={idx}
                  className={`rounded-3xl border transition-all overflow-hidden bg-white ${
                    isOpen ? 'border-sky-300 shadow-xs' : 'border-slate-200/90 hover:border-sky-200'
                  }`}
                >
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                    className="w-full min-h-[56px] p-5 flex items-center justify-between gap-3 text-left font-bold text-xs sm:text-sm text-slate-900 cursor-pointer select-none"
                  >
                    <span className="leading-snug text-pretty">{faq.q}</span>
                    <ChevronDown
                      className={`w-4 h-4 shrink-0 transition-transform ${
                        isOpen ? 'rotate-180 text-sky-800' : 'text-slate-600'
                      }`}
                    />
                  </button>
                  <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      key={`contact-faq-${idx}`}
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
                      className="overflow-hidden"
                    >
                      <div className="px-5 pb-5 pt-2 text-xs sm:text-sm text-slate-600 leading-[1.6] border-t border-slate-100 space-y-1">
                        <p className="font-extrabold text-sky-900 text-pretty">{faq.lead}</p>
                        <p className="text-pretty">{faq.detail}</p>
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
        {/* 6. CTA CHỐT TRỰC BAN 24/7                                                 */}
        {/* ========================================================================= */}
        <section className="rounded-3xl bg-sky-950 p-6 sm:p-10 text-white border border-sky-900 shadow-sm flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="space-y-1.5 text-center md:text-left max-w-[58ch]">
            <h2 className="text-xl sm:text-2xl font-black text-white text-balance">
              Cần Hỗ Trợ Gấp Ngay Lúc Này?
            </h2>
            <p className="text-xs sm:text-sm text-sky-100 leading-[1.6] text-pretty">
              Chuyến bay đáp muộn hay cần hỗ trợ dọc đường — đội ngũ điều phối luôn sẵn sàng tiếp nhận nhanh chóng.
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 w-full md:w-auto shrink-0">
            <a
              href={`tel:${hotline.replace(/\s+/g, '')}`}
              className="min-h-[48px] px-6 py-3 rounded-2xl bg-white hover:bg-sky-50 text-slate-900 font-black text-xs sm:text-sm shadow-md transition-all flex items-center justify-center gap-2"
            >
              <PhoneCall className="w-4 h-4 text-rose-700" />
              <span>Gọi ngay: {hotline}</span>
            </a>

            <a
              href={`https://zalo.me/${hotline.replace(/\s+/g, '')}`}
              target="_blank"
              rel="noreferrer"
              className="min-h-[48px] px-5 py-3 rounded-2xl bg-sky-800 hover:bg-sky-700 text-white border border-sky-600/60 font-bold text-xs sm:text-sm transition-all flex items-center justify-center gap-2"
            >
              <MessageSquare className="w-4 h-4" />
              <span>Nhắn tin Zalo</span>
              <ArrowRight className="w-4 h-4" />
            </a>
          </div>
        </section>

      </div>
    </div>
  );
};
