import React, { useState, useMemo, useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import {
  ShieldCheck,
  Car,
  Bike,
  CreditCard,
  Scale,
  ChevronDown,
  CheckCircle2,
  PhoneCall,
  Zap,
  Globe,
  X,
  ExternalLink,
  Info,
  Clock,
  Camera,
  Shield,
  ArrowRight,
  HelpCircle,
  Receipt,
  FileText,
  AlertTriangle,
  Sparkles,
  Check
} from 'lucide-react';

import nhaTrangCoastalBay from '../../assets/images/nha_trang_coastal_bay.jpg';
import nhatrangCoastalRoad from '../../assets/images/nhatrang_coastal_road.jpg';
import nhatrangCurveBg from '../../assets/images/nhatrang_curve_bg.jpg';
import carInteriorClean from '../../assets/images/car_interior_clean.jpg';
import carRearTrunk from '../../assets/images/car_rear_trunk.jpg';
import carViosShadow from '../../assets/images/car_vios_realistic_shadow.png';
import carXpanderShadow from '../../assets/images/car_xpander_realistic_shadow.png';
import scooterAirBladeShadow from '../../assets/images/scooter_airblade_realistic_shadow.png';
import scooterVisionTransparent from '../../assets/images/scooter_honda_vision_transparent.png';

export interface CountryRule {
  id: string;
  nameVi: string;
  nameEn: string;
  flag: string;
  group: 'vn' | 'intl' | 'asean' | 'special';
  groupBadge: string;
  groupName: string;
  canDriveCar: boolean;
  canDriveBike: boolean;
  carHeadline: string;
  carDocDesc: string;
  bikeDocDesc: string;
  legalBasis: string;
  specialAdvice?: string;
  keywords: string[];
}

export const COUNTRY_DATABASE: CountryRule[] = [
  {
    id: 'vn',
    nameVi: 'Việt Nam & Việt kiều',
    nameEn: 'Vietnam & Expats',
    flag: '🇻🇳',
    group: 'vn',
    groupBadge: 'VN / PET',
    groupName: 'Trong nước & Việt kiều',
    canDriveCar: true,
    canDriveBike: true,
    carHeadline: 'Đủ điều kiện tự lái theo luật VN',
    carDocDesc: 'GPLX hạng B1, B2 hoặc B (thẻ PET).',
    bikeDocDesc: 'GPLX A1/A2 (xe xăng) hoặc miễn bằng (xe điện).',
    legalBasis: 'Luật GTĐB Việt Nam & Thông tư 12/2017/TT-BGTVT',
    keywords: ['viet nam', 'vietnam', 'vn', 'viet kieu', 'viet', 'ha noi', 'sai gon', 'nha trang']
  },
  {
    id: 'korea',
    nameVi: 'Hàn Quốc',
    nameEn: 'South Korea',
    flag: '🇰🇷',
    group: 'intl',
    groupBadge: 'IDP 1968',
    groupName: 'Công ước Vienna 1968',
    canDriveCar: true,
    canDriveBike: true,
    carHeadline: 'Hợp lệ theo Công ước Vienna 1968',
    carDocDesc: 'IDP Vienna 1968 (Class B) + Bằng gốc Hàn Quốc.',
    bikeDocDesc: 'IDP 1968 Hạng A + Bằng gốc, hoặc xe điện miễn bằng.',
    legalBasis: 'Công ước Vienna 1968 & Thông tư 29/2015/TT-BGTVT',
    keywords: ['han quoc', 'korea', 'south korea', 'han', 'kr', '한국', 'korean']
  },
  {
    id: 'russia',
    nameVi: 'Nga',
    nameEn: 'Russia',
    flag: '🇷🇺',
    group: 'intl',
    groupBadge: 'IDP 1968',
    groupName: 'Công ước Vienna 1968',
    canDriveCar: true,
    canDriveBike: true,
    carHeadline: 'Hợp lệ theo Công ước Vienna 1968',
    carDocDesc: 'IDP Vienna 1968 + Bằng lái gốc Liên bang Nga.',
    bikeDocDesc: 'IDP 1968 Hạng A + Bằng gốc, hoặc xe điện miễn bằng.',
    legalBasis: 'Công ước Vienna 1968 & Thông tư 29/2015/TT-BGTVT',
    keywords: ['nga', 'russia', 'russian', 'ru', 'россия', 'русский']
  },
  {
    id: 'china',
    nameVi: 'Trung Quốc',
    nameEn: 'China',
    flag: '🇨🇳',
    group: 'special',
    groupBadge: 'Cần tài xế / Xe điện',
    groupName: 'Chưa tham gia Vienna 1968',
    canDriveCar: false,
    canDriveBike: true,
    carHeadline: 'Chưa hỗ trợ tự lái ô tô tại Việt Nam',
    carDocDesc: 'Bằng Trung Quốc & bằng IAA chưa hợp lệ tự lái ô tô tại VN.',
    bikeDocDesc: 'Thuê xe máy điện VinFast (không cần bằng lái).',
    legalBasis: 'Thông tư 29/2015/TT-BGTVT (chỉ nhận IDP Vienna 1968)',
    specialAdvice: 'Chọn ô tô kèm tài xế riêng hoặc xe máy điện VinFast (không cần bằng).',
    keywords: ['trung quoc', 'china', 'chinese', 'cn', 'tq', '中国', '中國']
  },
  {
    id: 'usa',
    nameVi: 'Hoa Kỳ (Mỹ)',
    nameEn: 'United States',
    flag: '🇺🇸',
    group: 'special',
    groupBadge: 'IDP 1949 / AAA',
    groupName: 'Công ước Geneva 1949',
    canDriveCar: false,
    canDriveBike: true,
    carHeadline: 'Bằng AAA (1949) chưa tự lái ô tô tại VN',
    carDocDesc: 'Cần đổi sang bằng PET VN hoặc có IDP Vienna 1968.',
    bikeDocDesc: 'Thuê xe máy điện VinFast (miễn bằng) hoặc ô tô có tài xế.',
    legalBasis: 'Thông tư 29/2015/TT-BGTVT & Công ước Vienna 1968',
    specialAdvice: 'Chọn gói ô tô có tài xế riêng hoặc xe máy điện VinFast.',
    keywords: ['my', 'hoa ky', 'usa', 'united states', 'america', 'us']
  },
  {
    id: 'australia',
    nameVi: 'Úc',
    nameEn: 'Australia',
    flag: '🇦🇺',
    group: 'special',
    groupBadge: 'Cần đổi PET',
    groupName: 'Chưa tham gia Vienna 1968',
    canDriveCar: false,
    canDriveBike: true,
    carHeadline: 'Chưa hỗ trợ tự lái ô tô bằng quốc tế Úc',
    carDocDesc: 'Cần đổi sang bằng PET Việt Nam nếu lưu trú dài hạn.',
    bikeDocDesc: 'Thuê xe máy điện VinFast (miễn bằng) hoặc ô tô có tài xế.',
    legalBasis: 'Thông tư 12/2017/TT-BGTVT',
    specialAdvice: 'Chọn gói ô tô có tài xế riêng hoặc xe máy điện VinFast.',
    keywords: ['uc', 'australia', 'aus', 'au']
  },
  {
    id: 'thailand',
    nameVi: 'Thái Lan',
    nameEn: 'Thailand',
    flag: '🇹🇭',
    group: 'asean',
    groupBadge: 'ASEAN 1985',
    groupName: 'Hiệp ước ASEAN 1985',
    canDriveCar: true,
    canDriveBike: true,
    carHeadline: 'Hợp lệ theo Hiệp ước ASEAN 1985',
    carDocDesc: 'Bằng lái thẻ nhựa Thái Lan có tiếng Anh (Smart Card).',
    bikeDocDesc: 'Bằng xe máy Thái Lan (song ngữ) hoặc xe máy điện.',
    legalBasis: 'Hiệp định Công nhận GPLX ASEAN 1985',
    keywords: ['thai lan', 'thailand', 'thai', 'th']
  },
  {
    id: 'malaysia',
    nameVi: 'Malaysia',
    nameEn: 'Malaysia',
    flag: '🇲🇾',
    group: 'asean',
    groupBadge: 'ASEAN 1985',
    groupName: 'Hiệp ước ASEAN 1985',
    canDriveCar: true,
    canDriveBike: true,
    carHeadline: 'Hợp lệ theo Hiệp ước ASEAN 1985',
    carDocDesc: 'Bằng lái quốc gia Malaysia có tiếng Anh còn hạn.',
    bikeDocDesc: 'Bằng xe máy Malaysia (tiếng Anh) hoặc xe máy điện.',
    legalBasis: 'Hiệp định Công nhận GPLX ASEAN 1985',
    keywords: ['malaysia', 'ma lay', 'my']
  },
  {
    id: 'singapore',
    nameVi: 'Singapore',
    nameEn: 'Singapore',
    flag: '🇸🇬',
    group: 'asean',
    groupBadge: 'ASEAN 1985',
    groupName: 'Hiệp ước ASEAN 1985',
    canDriveCar: true,
    canDriveBike: true,
    carHeadline: 'Hợp lệ theo Hiệp ước ASEAN 1985',
    carDocDesc: 'Singapore Driving Licence còn hiệu lực.',
    bikeDocDesc: 'Bằng Class 2B/2A/2 Singapore hoặc xe máy điện.',
    legalBasis: 'Hiệp định Công nhận GPLX ASEAN 1985',
    keywords: ['singapore', 'sing', 'sg']
  },
  {
    id: 'germany',
    nameVi: 'Đức',
    nameEn: 'Germany',
    flag: '🇩🇪',
    group: 'intl',
    groupBadge: 'IDP 1968',
    groupName: 'Công ước Vienna 1968',
    canDriveCar: true,
    canDriveBike: true,
    carHeadline: 'Hợp lệ theo Công ước Vienna 1968',
    carDocDesc: 'IDP Vienna 1968 + Bằng lái gốc Đức (Führerschein).',
    bikeDocDesc: 'IDP 1968 Hạng A + Bằng gốc, hoặc xe máy điện.',
    legalBasis: 'Công ước Vienna 1968 & Thông tư 29/2015/TT-BGTVT',
    keywords: ['duc', 'germany', 'deutschland', 'de']
  },
  {
    id: 'france',
    nameVi: 'Pháp',
    nameEn: 'France',
    flag: '🇫🇷',
    group: 'intl',
    groupBadge: 'IDP 1968',
    groupName: 'Công ước Vienna 1968',
    canDriveCar: true,
    canDriveBike: true,
    carHeadline: 'Hợp lệ theo Công ước Vienna 1968',
    carDocDesc: 'IDP Vienna 1968 + Bằng lái gốc Pháp (Permis).',
    bikeDocDesc: 'IDP 1968 Hạng A + Bằng gốc, hoặc xe máy điện.',
    legalBasis: 'Công ước Vienna 1968 & Thông tư 29/2015/TT-BGTVT',
    keywords: ['phap', 'france', 'french', 'fr']
  },
  {
    id: 'uk',
    nameVi: 'Vương Quốc Anh',
    nameEn: 'United Kingdom',
    flag: '🇬🇧',
    group: 'intl',
    groupBadge: 'IDP 1968',
    groupName: 'Công ước Vienna 1968',
    canDriveCar: true,
    canDriveBike: true,
    carHeadline: 'Hợp lệ theo Công ước Vienna 1968',
    carDocDesc: 'IDP 1968 (Post Office, 3 năm) + Bằng UK (DVLA).',
    bikeDocDesc: 'IDP 1968 Hạng A + Bằng UK, hoặc xe máy điện.',
    legalBasis: 'Công ước Vienna 1968 & Thông tư 29/2015/TT-BGTVT',
    keywords: ['anh', 'vuong quoc anh', 'uk', 'united kingdom', 'britain', 'england', 'gb']
  },
  {
    id: 'japan',
    nameVi: 'Nhật Bản',
    nameEn: 'Japan',
    flag: '🇯🇵',
    group: 'special',
    groupBadge: 'IDP 1949',
    groupName: 'Công ước Geneva 1949',
    canDriveCar: false,
    canDriveBike: true,
    carHeadline: 'IDP Nhật Bản (1949) chưa tự lái ô tô tại VN',
    carDocDesc: 'Cần đổi bằng PET VN hoặc có IDP Vienna 1968.',
    bikeDocDesc: 'Thuê xe máy điện VinFast (miễn bằng) hoặc ô tô có tài xế.',
    legalBasis: 'Thông tư 29/2015/TT-BGTVT',
    specialAdvice: 'Chọn gói ô tô có tài xế riêng hoặc xe máy điện VinFast.',
    keywords: ['nhat ban', 'japan', 'jp', 'nhat', '日本']
  },
  {
    id: 'taiwan',
    nameVi: 'Đài Loan',
    nameEn: 'Taiwan',
    flag: '🇹🇼',
    group: 'special',
    groupBadge: 'Cần tài xế',
    groupName: 'Chưa tham gia Vienna 1968',
    canDriveCar: false,
    canDriveBike: true,
    carHeadline: 'Chưa hỗ trợ tự lái ô tô tại Việt Nam',
    carDocDesc: 'Bằng lái Đài Loan chưa có hiệu lực tự lái ô tô tại VN.',
    bikeDocDesc: 'Thuê xe máy điện VinFast (không cần bằng lái).',
    legalBasis: 'Thông tư 29/2015/TT-BGTVT',
    specialAdvice: 'Chọn gói ô tô có tài xế riêng hoặc xe máy điện VinFast.',
    keywords: ['dai loan', 'taiwan', 'tw', '台湾', '臺灣']
  },
  {
    id: 'canada',
    nameVi: 'Canada',
    nameEn: 'Canada',
    flag: '🇨🇦',
    group: 'special',
    groupBadge: 'IDP 1949 / CAA',
    groupName: 'Công ước Geneva 1949',
    canDriveCar: false,
    canDriveBike: true,
    carHeadline: 'Bằng CAA (1949) chưa tự lái ô tô tại VN',
    carDocDesc: 'Cần đổi bằng PET VN hoặc có IDP Vienna 1968.',
    bikeDocDesc: 'Thuê xe máy điện VinFast (miễn bằng) hoặc ô tô có tài xế.',
    legalBasis: 'Thông tư 29/2015/TT-BGTVT & Công ước Vienna 1968',
    specialAdvice: 'Chọn gói ô tô có tài xế riêng hoặc xe máy điện VinFast.',
    keywords: ['canada', 'can', 'ca']
  }
];

export const POPULAR_QUICK_PILLS = [
  { id: 'vn', label: '🇻🇳 Việt Nam' },
  { id: 'korea', label: '🇰🇷 Hàn Quốc' },
  { id: 'russia', label: '🇷🇺 Nga' },
  { id: 'china', label: '🇨🇳 Trung Quốc' },
  { id: 'usa', label: '🇺🇸 Hoa Kỳ' },
  { id: 'australia', label: '🇦🇺 Úc' },
  { id: 'thailand', label: '🇹🇭 Thái Lan' }
];

// 4 Điểm nhấn dịch vụ nổi bật (Ngắn gọn, rõ ràng)
const KEY_COMMITMENTS = [
  {
    metric: 'Không',
    label: 'Giữ giấy tờ gốc',
    sub: 'Đối chiếu CCCD nhanh chóng, gửi lại bản gốc cho khách.',
    icon: ShieldCheck,
    accent: 'text-emerald-800 bg-emerald-100'
  },
  {
    metric: 'Nhanh chóng',
    label: 'Hoàn cọc minh bạch',
    sub: 'Hỗ trợ chuyển khoản VietQR nhanh chóng sau khi trả xe.',
    icon: Clock,
    accent: 'text-sky-800 bg-sky-100'
  },
  {
    metric: 'Linh hoạt',
    label: 'Hỗ trợ đổi lịch',
    sub: 'Bảo lưu cọc linh hoạt khi khách thông báo sớm.',
    icon: CreditCard,
    accent: 'text-amber-800 bg-amber-100'
  },
  {
    metric: 'Kịp thời',
    label: 'Hỗ trợ sự cố 24/7',
    sub: 'Điều phối kỹ thuật nhanh chóng, hỗ trợ đổi xe khi cần.',
    icon: Shield,
    accent: 'text-cyan-800 bg-cyan-100'
  }
];

// Dữ liệu so sánh ẩn trong Modal (Progressive Disclosure)
const COMPARISON_ROWS = [
  { topic: 'Giấy tờ gốc', other: 'Giữ CCCD / Passport gốc', ours: 'Đối chiếu nhanh gọn, không giữ giấy tờ gốc' },
  { topic: 'Phụ phí ẩn', other: 'Thu phí rửa xe, delay bay', ours: 'Không phí rửa xe & không phí delay bay' },
  { topic: 'Hoàn & đổi cọc', other: 'Mất cọc / om vốn lâu ngày', ours: 'Hoàn cọc nhanh chóng, hỗ trợ bảo lưu linh hoạt' },
  { topic: 'Bàn giao xe', other: 'Qua loa, dễ tranh chấp xước', ours: 'Video 360° công khai, bình đầy nhiên liệu' },
  { topic: 'Sự cố dọc đường', other: 'Khách tự gọi thợ & trả phí', ours: 'Hỗ trợ kỹ thuật 24/7, đổi xe khi cần' }
];

// Bảng định mức tiền cọc (Kim tự tháp ngược: Số cọc lớn lên đầu)
const DEPOSIT_CARDS = [
  {
    id: 'ev_scooter',
    name: 'Xe máy điện',
    models: 'VinFast Feliz S, Evo 200',
    mainDeposit: '1.000.000₫',
    holdOnline: '200k – 500k',
    trafficFine: 'Không (Miễn)',
    alt: 'Miễn cọc tiền mặt khi có vé bay khứ hồi.',
    highlight: true,
    image: scooterVisionTransparent
  },
  {
    id: 'scooter',
    name: 'Xe máy xăng',
    models: 'Vision, Air Blade, Wave',
    mainDeposit: '1 – 2 triệu',
    holdOnline: '200k – 500k',
    trafficFine: 'Không (Miễn)',
    alt: 'Hoặc thế chấp 01 xe máy cá nhân.',
    highlight: false,
    image: scooterAirBladeShadow
  },
  {
    id: 'sedan',
    name: 'Ô tô 4–5 chỗ',
    models: 'Vios, Accent, Mazda 3, VF5',
    mainDeposit: '5.000.000₫',
    holdOnline: '500k – 1tr',
    trafficFine: '1tr (hoàn sau 15 ngày)',
    alt: 'Hoặc thế chấp xe máy chính chủ kèm Cavet.',
    highlight: false,
    image: carViosShadow
  },
  {
    id: 'suv',
    name: 'Ô tô 7 chỗ & SUV',
    models: 'Xpander, Everest, Carnival',
    mainDeposit: '10.000.000₫',
    holdOnline: '1.000.000₫',
    trafficFine: '2tr (hoàn sau 15 ngày)',
    alt: 'Hoặc thế chấp xe tay ga giá trị tương đương.',
    highlight: false,
    image: carXpanderShadow
  }
];

// Sơ đồ quy trình 3 bước trực quan
const PROCESS_STEPS = [
  {
    step: '1',
    metric: 'Nhanh gọn',
    title: 'Nhận xe & Video 360°',
    desc: 'Đối chiếu CCCD nhanh chóng, quay clip ngoại quan và ghi nhận mức nhiên liệu thực tế.',
    icon: Camera,
    image: carInteriorClean,
    imageAlt: 'Kiểm tra nội thất và ngoại quan xe lúc nhận'
  },
  {
    step: '2',
    metric: 'Kịp thời',
    title: 'Lái xe an tâm',
    desc: 'Bảo hiểm vật chất 2 chiều toàn diện, hỗ trợ kỹ thuật lưu động trên mọi cung đường.',
    icon: ShieldCheck,
    image: nhatrangCoastalRoad,
    imageAlt: 'Lái xe an tâm trên các cung đường biển Nha Trang'
  },
  {
    step: '3',
    metric: 'Minh bạch',
    title: 'Trả xe & Hoàn cọc',
    desc: 'Kiểm tra xe nhanh gọn, đối chiếu cốp xe và hỗ trợ hoàn cọc qua VietQR trong thời gian sớm nhất.',
    icon: CheckCircle2,
    image: carRearTrunk,
    imageAlt: 'Kiểm tra cốp hành lý và hoàn tất thủ tục trả xe'
  }
];

// Tab 1: Điều khoản cốt lõi (Bullet in đậm 2-3 từ đầu, ẩn trong Accordion)
const POLICY_ACCORDIONS = [
  {
    id: 0,
    title: 'Đặt cọc, đổi lịch & hoàn tiền',
    tag: 'Hoàn nhanh chóng',
    icon: CreditCard,
    bullets: [
      { lead: 'Cọc giữ xe:', text: '200k – 500k (xe máy) hoặc 500k – 1tr (ô tô) để khóa lịch.' },
      { lead: 'Hoàn cọc minh bạch:', text: 'Chuyển khoản VietQR nhanh chóng sau khi hoàn tất bàn giao.' },
      { lead: 'Đổi lịch linh hoạt:', text: 'Hỗ trợ bảo lưu cọc khi khách thông báo sớm trước giờ nhận.' }
    ]
  },
  {
    id: 1,
    title: 'Bảo hiểm thân vỏ & va chạm',
    tag: 'Bảo hiểm 2 chiều',
    icon: ShieldCheck,
    bullets: [
      { lead: 'Bảo hiểm đầy đủ:', text: 'Toàn bộ đội xe có bảo hiểm vật chất 2 chiều chính hãng.' },
      { lead: 'Miễn trừ xước dăm:', text: 'Không tính phí vết xước nhẹ dưới 5cm do cát đá đường biển.' },
      { lead: 'Va chạm lớn:', text: 'Khấu trừ cố định 500k – 1tr/vụ theo quy định bảo hiểm.' }
    ]
  },
  {
    id: 2,
    title: 'Phạt nguội & đối soát CSGT',
    tag: 'Minh bạch CSGT.vn',
    icon: Scale,
    bullets: [
      { lead: 'Xe máy không cọc:', text: 'Miễn hoàn toàn tiền giữ cọc phạt nguội với mọi dòng xe máy.' },
      { lead: 'Ô tô 15 ngày:', text: 'Giữ 1 – 2 triệu, tự động hoàn trả sau 15 ngày không vi phạm.' },
      { lead: 'Tra cứu công khai:', text: 'Đối soát trực tiếp trên cổng Cục CSGT đúng khung giờ thuê.' }
    ],
    csgtLink: true
  },
  {
    id: 3,
    title: 'Nhiên liệu, trả trễ & vệ sinh',
    tag: 'Miễn trễ linh hoạt',
    icon: Car,
    bullets: [
      { lead: 'Xăng / Pin đầy:', text: 'Nhận bình đầy 100%, trả tương đương hoặc bù đúng giá cây xăng.' },
      { lead: 'Trả xe linh hoạt:', text: 'Miễn phí trễ dưới 59 phút, từ giờ thứ 2 tính 50k – 100k/giờ.' },
      { lead: 'Vệ sinh miễn phí:', text: 'Không thu phí rửa xe thông thường, chỉ thu phí nếu dính bùn sâu hoặc mùi hải sản.' }
    ]
  }
];

// Tab 2: Bảng phụ phí minh bạch (Thay văn bản bằng bảng giá trực quan)
const SURCHARGE_TABLE = [
  { item: 'Rửa xe & vệ sinh thông thường', fee: 'Không', free: true, note: 'Đã bao gồm trong giá thuê' },
  { item: 'Chuyến bay sân bay Cam Ranh delay', fee: 'Không', free: true, note: 'Nhân viên đợi theo mã chuyến bay' },
  { item: 'Trả xe trễ dưới 59 phút', fee: 'Không', free: true, note: 'Hỗ trợ linh hoạt cho du khách' },
  { item: 'Vết xước dăm nhỏ dưới 5cm', fee: 'Không', free: true, note: 'Miễn trừ hoàn toàn trách nhiệm' },
  { item: 'Trả trễ từ 1 – 3 giờ', fee: '50k – 100k / giờ', free: false, note: 'Quá 4 giờ tính tròn 1 ngày thuê' },
  { item: 'Vệ sinh mùi hải sản / bùn đất đặc biệt', fee: '150k – 250k', free: false, note: 'Khử mùi Ozone chuyên sâu' }
];

// Tab 3: Câu hỏi thường gặp (Mỗi câu trả lời đúng 1 câu ngắn gọn)
const FAQ_ITEMS = [
  {
    q: 'Có bị giữ bản gốc CCCD hay Hộ chiếu không?',
    a: 'Không. Nhân viên chỉ đối chiếu thông tin nhanh gọn rồi gửi lại bản gốc cho khách.'
  },
  {
    q: 'Máy bay đến Cam Ranh bị delay có mất phí chờ không?',
    a: 'Miễn phí. Điều phối viên theo dõi số hiệu chuyến bay và giao xe theo giờ hạ cánh thực tế.'
  },
  {
    q: 'Không có bằng lái quốc tế IDP thì thuê xe nào?',
    a: 'Bạn có thể thuê xe máy điện VinFast (không yêu cầu bằng lái) hoặc chọn gói ô tô có tài xế riêng.'
  },
  {
    q: 'Bao lâu nhận lại tiền cọc sau khi trả xe?',
    a: 'Hệ thống hỗ trợ chuyển khoản VietQR nhanh chóng sau khi hoàn tất kiểm tra bàn giao xe.'
  }
];

export const RegulationsCustomerView: React.FC = () => {
  const { setCustomerTab, settings } = useApp();
  const hotline = settings?.hotline || '0905 888 999';

  // Bộ tra cứu 2-chạm
  const [selectedVehicleType, setSelectedVehicleType] = useState<'car' | 'scooter' | 'ev_bike'>('car');
  const [selectedCountry, setSelectedCountry] = useState<CountryRule>(COUNTRY_DATABASE[0]);

  // Progressive Disclosure states
  const [activeInfoTab, setActiveInfoTab] = useState<'terms' | 'fees' | 'faq'>('terms');
  const [openPolicyId, setOpenPolicyId] = useState<number | null>(null);
  const [openFaqId, setOpenFaqId] = useState<number | null>(0);

  // Modals (Xem thêm chuyên sâu)
  const [showCountryModal, setShowCountryModal] = useState(false);
  const [showLegalModal, setShowLegalModal] = useState(false);
  const [showCompareModal, setShowCompareModal] = useState(false);
  const [modalSearch, setModalSearch] = useState('');

  const anyModalOpen = showCountryModal || showLegalModal || showCompareModal;

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShowCountryModal(false);
        setShowLegalModal(false);
        setShowCompareModal(false);
      }
    };
    if (anyModalOpen) {
      document.body.style.overflow = 'hidden';
      window.addEventListener('keydown', handleKeyDown);
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [anyModalOpen]);

  const modalFilteredCountries = useMemo(() => {
    const q = modalSearch.toLowerCase().trim();
    if (!q) return COUNTRY_DATABASE;
    return COUNTRY_DATABASE.filter(
      (c) =>
        c.nameVi.toLowerCase().includes(q) ||
        c.nameEn.toLowerCase().includes(q) ||
        c.keywords.some((k) => k.includes(q))
    );
  }, [modalSearch]);

  // Kết quả tra cứu rút gọn theo Kim tự tháp ngược (Bullet 2-3 từ in đậm)
  const legalVerdict = useMemo(() => {
    if (selectedVehicleType === 'ev_bike') {
      return {
        status: 'valid' as const,
        badge: 'KHÔNG CẦN BẰNG',
        badgeColor: 'bg-emerald-800 text-white',
        title: 'Hợp lệ — Không yêu cầu bằng lái',
        chips: [
          { lead: 'Giấy tờ tùy thân:', text: 'CCCD gắn chip hoặc Hộ chiếu còn hạn.' },
          { lead: 'Độ tuổi:', text: 'Từ đủ 16 tuổi trở lên.' },
          { lead: 'Thủ tục:', text: 'Đối chiếu thông tin nhanh gọn, không giữ bản gốc.' }
        ],
        legalBasis: 'Luật GTĐB Việt Nam (xe điện vận tốc dưới 50km/h miễn GPLX).',
        solution: null
      };
    }

    if (selectedVehicleType === 'car') {
      if (selectedCountry.id === 'vn') {
        return {
          status: 'valid' as const,
          badge: 'HỢP LỆ',
          badgeColor: 'bg-emerald-800 text-white',
          title: 'Đủ điều kiện tự lái ô tô 4–7 chỗ',
          chips: [
            { lead: 'Định danh:', text: 'CCCD gắn chip hoặc VNeID mức 2.' },
            { lead: 'Bằng lái:', text: 'GPLX ô tô hạng B1, B2 hoặc B.' },
            { lead: 'Thế chấp:', text: 'Cọc 5–10tr hoặc 01 xe máy chính chủ.' }
          ],
          legalBasis: selectedCountry.legalBasis,
          solution: null
        };
      }

      if (selectedCountry.canDriveCar) {
        return {
          status: 'valid' as const,
          badge: `HỢP LỆ • ${selectedCountry.groupBadge}`,
          badgeColor: 'bg-sky-800 text-white',
          title: `Đủ điều kiện tự lái (${selectedCountry.groupName})`,
          chips: [
            { lead: 'Hộ chiếu:', text: 'Passport còn hạn > 6 tháng & dấu nhập cảnh.' },
            { lead: 'Bằng lái:', text: selectedCountry.carDocDesc },
            { lead: 'Thế chấp:', text: 'Tiền mặt hoặc thẻ Visa / Mastercard.' }
          ],
          legalBasis: selectedCountry.legalBasis,
          solution: null
        };
      }

      return {
        status: 'caution' as const,
        badge: 'CHƯA TỰ LÁI Ô TÔ',
        badgeColor: 'bg-rose-700 text-white',
        title: selectedCountry.carHeadline,
        chips: [
          { lead: 'Lý do:', text: selectedCountry.carDocDesc },
          { lead: 'Giải pháp 1:', text: 'Thuê ô tô kèm tài xế riêng chuyên nghiệp.' },
          { lead: 'Giải pháp 2:', text: 'Thuê xe máy điện VinFast (không cần bằng lái).' }
        ],
        legalBasis: selectedCountry.legalBasis,
        solution: selectedCountry.specialAdvice || 'Chọn gói có tài xế riêng hoặc xe máy điện VinFast.'
      };
    }

    // Xe máy xăng
    if (selectedCountry.id === 'vn') {
      return {
        status: 'valid' as const,
        badge: 'HỢP LỆ A1 / A2',
        badgeColor: 'bg-emerald-800 text-white',
        title: 'Đủ điều kiện tự lái xe máy xăng',
        chips: [
          { lead: 'Định danh:', text: 'CCCD gắn chip hoặc VNeID mức 2.' },
          { lead: 'Bằng lái:', text: 'GPLX hạng A1 hoặc A2 còn hạn.' },
          { lead: 'Thế chấp:', text: 'Cọc 1–2tr hoặc để lại xe máy cá nhân.' }
        ],
        legalBasis: selectedCountry.legalBasis,
        solution: null
      };
    }

    return {
      status: 'valid' as const,
      badge: 'CẦN IDP HẠNG A',
      badgeColor: 'bg-indigo-800 text-white',
      title: 'Cần bằng quốc tế hoặc đổi sang xe điện',
      chips: [
        { lead: 'Hộ chiếu:', text: 'Passport còn hạn (chỉ chụp đối chiếu nhanh gọn).' },
        { lead: 'Bằng lái:', text: 'IDP 1968 Hạng A hoặc bằng ASEAN song ngữ.' },
        { lead: 'Không có IDP:', text: 'Gợi ý chọn xe điện VinFast (không yêu cầu bằng).' }
      ],
      legalBasis: selectedCountry.legalBasis,
      solution: 'Khách quốc tế chưa có bằng A có thể chọn xe điện VinFast: không yêu cầu bằng lái theo quy định.'
    };
  }, [selectedVehicleType, selectedCountry]);

  // Minh họa xe thực tế tương ứng với loại xe đã chọn
  const vehiclePreview = useMemo(() => {
    if (selectedVehicleType === 'ev_bike') {
      return {
        image: scooterVisionTransparent,
        name: 'Xe máy điện thông minh',
        models: 'VinFast Feliz S, Evo 200 Lite',
        badge: 'Miễn bằng lái theo luật'
      };
    }
    if (selectedVehicleType === 'scooter') {
      return {
        image: scooterAirBladeShadow,
        name: 'Xe máy tay ga & số',
        models: 'Honda Vision, Air Blade, Wave RSX',
        badge: 'GPLX Hạng A1/A2 hoặc IDP'
      };
    }
    return {
      image: carViosShadow,
      name: 'Ô tô 4 – 7 chỗ',
      models: 'Toyota Vios, Accent, Mazda 3, Xpander',
      badge: 'GPLX Hạng B1/B2/B hoặc IDP'
    };
  }, [selectedVehicleType]);

  return (
    <div className="w-full bg-slate-50 min-h-screen text-slate-900 pb-20 sm:pb-16">
      <div className="max-w-[1440px] mx-auto px-3.5 sm:px-8 py-3 sm:py-8 space-y-6 sm:space-y-12">

        {/* ===================================================================== */}
        {/* SECTION 1: HERO KIM TỰ THÁP NGƯỢC + 4 ĐIỂM NHẤN NỔI BẬT               */}
        {/* ===================================================================== */}
        <section className="space-y-4 sm:space-y-6">
          <div className="relative rounded-2xl sm:rounded-3xl overflow-hidden border border-sky-200/80 shadow-xs bg-gradient-to-br from-sky-950 via-sky-900 to-slate-900 text-white p-4 sm:p-8 lg:p-12">
            <div
              className="absolute inset-0 opacity-20 bg-cover bg-center pointer-events-none mix-blend-overlay"
              style={{ backgroundImage: `url(${nhaTrangCoastalBay})` }}
            />
            <div className="relative z-10 flex flex-col lg:flex-row lg:items-end justify-between gap-4 sm:gap-6">
              <div className="max-w-[60ch] space-y-2 sm:space-y-3">
                <h1 className="text-xl sm:text-3xl lg:text-4xl font-black tracking-tight text-white leading-tight text-balance">
                  Quy Định Thuê Xe Minh Bạch &amp; Tinh Gọn
                </h1>
                <p className="text-xs sm:text-sm text-sky-100 leading-[1.6] text-pretty">
                  Thủ tục nhanh gọn, không giữ giấy tờ gốc. Chi phí rõ ràng, hỗ trợ hoàn cọc nhanh chóng qua VietQR.
                </p>
              </div>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 sm:gap-3 shrink-0 w-full sm:w-auto">
                <button
                  type="button"
                  onClick={() => setShowCompareModal(true)}
                  className="w-full sm:w-auto min-h-[44px] sm:min-h-[48px] px-5 py-2.5 sm:py-3 rounded-xl sm:rounded-2xl bg-white hover:bg-sky-50 text-slate-900 font-black text-xs sm:text-sm shadow-md flex items-center justify-center gap-2 transition-all cursor-pointer active:scale-[0.98]"
                >
                  <Sparkles className="w-4 h-4 text-sky-800" />
                  <span>So sánh quyền lợi</span>
                </button>
                <a
                  href={`tel:${hotline.replace(/\s+/g, '')}`}
                  className="w-full sm:w-auto min-h-[44px] sm:min-h-[48px] px-5 py-2.5 sm:py-3 rounded-xl sm:rounded-2xl bg-sky-500/25 hover:bg-sky-500/35 text-white font-bold text-xs sm:text-sm border border-sky-400/50 flex items-center justify-center gap-2 transition-all"
                >
                  <PhoneCall className="w-4 h-4 text-sky-300" />
                  <span>{hotline}</span>
                </a>
              </div>
            </div>
          </div>

          {/* 4 Điểm nhấn dịch vụ nổi bật */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
            {KEY_COMMITMENTS.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.label}
                  className="bg-white rounded-2xl sm:rounded-3xl border border-slate-200/90 p-4 sm:p-6 shadow-2xs hover:border-sky-300 hover:shadow-md transition-all flex flex-col justify-between gap-3 sm:gap-4"
                >
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-base sm:text-2xl font-black tracking-tight text-slate-900 leading-tight">
                      {item.metric}
                    </span>
                    <div className={`w-10 h-10 sm:w-11 sm:h-11 rounded-xl sm:rounded-2xl flex items-center justify-center shrink-0 ${item.accent}`}>
                      <Icon className="w-5 h-5 stroke-[2.2]" />
                    </div>
                  </div>
                  <div className="space-y-0.5 sm:space-y-1">
                    <h2 className="font-black text-sm sm:text-base text-slate-900 text-balance">{item.label}</h2>
                    <p className="text-xs sm:text-sm text-slate-600 leading-[1.55] text-pretty">{item.sub}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* ===================================================================== */}
        {/* SECTION 2: KIỂM TRA BẰNG LÁI 2-CHẠM (KHÔNG LỒNG THẺ + TƯƠNG PHẢN AA) */}
        {/* ===================================================================== */}
        <section className="space-y-4 sm:space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-slate-200 pb-3 sm:pb-4">
            <div className="space-y-1 max-w-[62ch]">
              <h2 className="text-lg sm:text-3xl font-black text-slate-900 tracking-tight text-balance">
                Cần Giấy Tờ Gì? Kiểm Tra Trong 2 Chạm
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 leading-[1.6] text-pretty">
                Chọn loại xe và quốc tịch để biết ngay hồ sơ hợp lệ theo luật giao thông Việt Nam.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowLegalModal(true)}
              className="min-h-[40px] sm:min-h-[44px] px-3.5 sm:px-4 py-2 rounded-xl bg-white hover:bg-sky-50 border border-sky-300 text-xs font-bold text-sky-900 inline-flex items-center gap-1.5 cursor-pointer self-start sm:self-auto shrink-0 transition-all"
            >
              <Info className="w-4 h-4 text-sky-800" />
              <span>Xem căn cứ pháp lý</span>
            </button>
          </div>

          {/* Thanh chọn 2 bước */}
          <div className="bg-white rounded-2xl sm:rounded-3xl border border-slate-200/90 p-4 sm:p-7 shadow-2xs space-y-5 sm:space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6 items-start">
              {/* Bước 1: Chọn loại xe */}
              <div className="lg:col-span-5 space-y-2 sm:space-y-3">
                <div className="text-xs font-black uppercase text-slate-700 tracking-wider flex items-center gap-2">
                  <span className="w-5 h-5 sm:w-6 sm:h-6 rounded-full bg-sky-800 text-white text-[11px] sm:text-xs flex items-center justify-center font-mono">
                    1
                  </span>
                  <span>Chọn loại xe</span>
                </div>
                <div className="grid grid-cols-3 gap-1.5 sm:gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedVehicleType('car')}
                    className={`min-h-[44px] sm:min-h-[48px] px-1 sm:px-2.5 py-1.5 sm:py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-1.5 text-center ${
                      selectedVehicleType === 'car'
                        ? 'bg-sky-800 text-white shadow-xs'
                        : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200'
                    }`}
                  >
                    <Car className="w-4 h-4 shrink-0" />
                    <span>Ô tô</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedVehicleType('scooter')}
                    className={`min-h-[44px] sm:min-h-[48px] px-1 sm:px-2.5 py-1.5 sm:py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-1.5 text-center ${
                      selectedVehicleType === 'scooter'
                        ? 'bg-sky-800 text-white shadow-xs'
                        : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200'
                    }`}
                  >
                    <Bike className="w-4 h-4 shrink-0" />
                    <span>Xe máy</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedVehicleType('ev_bike')}
                    className={`min-h-[44px] sm:min-h-[48px] px-1 sm:px-2.5 py-1.5 sm:py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-1.5 text-center ${
                      selectedVehicleType === 'ev_bike'
                        ? 'bg-emerald-800 text-white shadow-xs'
                        : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200'
                    }`}
                  >
                    <Zap className="w-4 h-4 shrink-0" />
                    <span>Xe điện</span>
                  </button>
                </div>
              </div>

              {/* Bước 2: Chọn quốc tịch */}
              <div className="lg:col-span-7 space-y-2 sm:space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="text-xs font-black uppercase text-slate-700 tracking-wider flex items-center gap-2">
                    <span className="w-5 h-5 sm:w-6 sm:h-6 rounded-full bg-sky-800 text-white text-[11px] sm:text-xs flex items-center justify-center font-mono">
                      2
                    </span>
                    <span>Chọn quốc tịch</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowCountryModal(true)}
                    className="min-h-[36px] px-2 text-xs font-bold text-sky-800 hover:underline cursor-pointer"
                  >
                    Tất cả ({COUNTRY_DATABASE.length} nước) &rarr;
                  </button>
                </div>

                <div className="flex items-center gap-1.5 sm:gap-2 overflow-x-auto no-scrollbar pb-1 touch-pan-x">
                  {POPULAR_QUICK_PILLS.map((pill) => {
                    const target = COUNTRY_DATABASE.find((c) => c.id === pill.id);
                    const isSelected = selectedCountry.id === pill.id;
                    return (
                      <button
                        key={pill.id}
                        type="button"
                        onClick={() => target && setSelectedCountry(target)}
                        className={`min-h-[40px] sm:min-h-[44px] px-3 sm:px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer ${
                          isSelected
                            ? 'bg-slate-900 text-white shadow-xs'
                            : 'bg-slate-50 hover:bg-sky-50 text-slate-700 border border-slate-200'
                        }`}
                      >
                        {pill.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Kết quả tức thì phẳng */}
            <div className="pt-4 sm:pt-6 border-t border-slate-200 space-y-4 sm:space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="text-2xl sm:text-3xl shrink-0">{selectedCountry.flag}</span>
                  <div>
                    <h3 className="font-black text-sm sm:text-lg text-slate-900 leading-snug text-balance">
                      {legalVerdict.title}
                    </h3>
                    <p className="text-xs text-slate-600 font-medium mt-0.5 text-pretty">
                      {selectedCountry.nameVi} &bull; {legalVerdict.legalBasis}
                    </p>
                  </div>
                </div>
                <span
                  className={`text-xs font-black uppercase tracking-wider px-3 sm:px-3.5 py-1.5 rounded-full shrink-0 self-start sm:self-auto ${legalVerdict.badgeColor}`}
                >
                  {legalVerdict.badge}
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-slate-100 border-t border-slate-100 pt-3">
                {legalVerdict.chips.map((chip, idx) => (
                  <div
                    key={idx}
                    className="py-2.5 md:py-0 md:px-4 first:pt-0 first:md:pl-0 last:pb-0 last:md:pr-0 flex items-start gap-2.5 text-xs sm:text-sm leading-relaxed"
                  >
                    {legalVerdict.status === 'valid' ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                    ) : (
                      <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                    )}
                    <span className="text-slate-700 text-pretty">
                      <strong className="text-slate-900 font-bold">{chip.lead}</strong> {chip.text}
                    </span>
                  </div>
                ))}
              </div>

              {legalVerdict.solution && (
                <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-950 text-xs sm:text-sm flex items-start gap-2.5 leading-relaxed">
                  <Info className="w-4 h-4 text-amber-800 shrink-0 mt-0.5" />
                  <span className="text-pretty">
                    <strong className="font-bold">Gợi ý nhanh:</strong> {legalVerdict.solution}
                  </span>
                </div>
              )}

              {/* Minh họa trực quan dòng xe thực tế đang chọn */}
              <div className="pt-4 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3.5">
                  <div className="w-20 h-14 flex items-center justify-center shrink-0">
                    <img
                      src={vehiclePreview.image}
                      alt={vehiclePreview.name}
                      className="max-h-full max-w-full object-contain filter drop-shadow-xs"
                      loading="lazy"
                    />
                  </div>
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h4 className="font-bold text-sm text-slate-900">{vehiclePreview.name}</h4>
                      <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-sky-100 text-sky-900">
                        {vehiclePreview.badge}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 mt-0.5">
                      Đội xe tiêu biểu: {vehiclePreview.models}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setCustomerTab('vehicles')}
                  className="min-h-[44px] px-4 py-2 rounded-xl bg-slate-100 hover:bg-sky-50 text-slate-800 hover:text-sky-900 font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer shrink-0 transition-all self-start sm:self-auto"
                >
                  <span>Xem xe thực tế</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* ===================================================================== */}
        {/* SECTION 3: ĐỊNH MỨC CỌC (BIG NUMBERS) + SƠ ĐỒ 3 BƯỚC TRỰC QUAN        */}
        {/* ===================================================================== */}
        <section className="space-y-4 sm:space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 sm:gap-3 border-b border-slate-200 pb-3 sm:pb-4">
            <div className="space-y-1 max-w-[62ch]">
              <h2 className="text-lg sm:text-3xl font-black text-slate-900 tracking-tight text-balance">
                Định Mức Cọc &amp; Quy Trình Bàn Giao
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 leading-[1.6] text-pretty">
                Công khai mức cọc theo từng dòng xe — hỗ trợ hoàn cọc nhanh chóng qua VietQR khi trả xe.
              </p>
            </div>
            <span className="text-xs sm:text-sm font-bold text-emerald-800 flex items-center gap-1.5 shrink-0">
              <CheckCircle2 className="w-4 h-4 text-emerald-700" />
              <span>Hoàn cọc nhanh chóng qua VietQR</span>
            </span>
          </div>

          {/* 4 Thẻ Định Mức Cọc */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
            {DEPOSIT_CARDS.map((card) => (
              <div
                key={card.id}
                className={`rounded-2xl sm:rounded-3xl border p-4 sm:p-6 flex flex-col justify-between gap-4 sm:gap-5 transition-all hover:shadow-md shadow-2xs ${
                  card.highlight
                    ? 'bg-gradient-to-b from-emerald-50/70 to-white border-emerald-300'
                    : 'bg-white border-slate-200/90 hover:border-sky-300'
                }`}
              >
                <div className="space-y-2.5 sm:space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="font-black text-sm sm:text-base text-slate-900 text-balance">{card.name}</h3>
                      <p className="text-xs text-slate-600 mt-0.5">{card.models}</p>
                    </div>
                    {card.highlight && (
                      <span className="text-xs font-black uppercase px-2.5 py-0.5 rounded-full bg-emerald-800 text-white shrink-0">
                        Không cần bằng
                      </span>
                    )}
                  </div>

                  {/* Ảnh minh họa xe chân thực */}
                  <div className="h-24 sm:h-28 w-full flex items-center justify-center p-1.5 relative my-1">
                    <img
                      src={card.image}
                      alt={card.name}
                      className="max-h-full max-w-full object-contain filter drop-shadow-md hover:scale-105 transition-transform duration-300"
                      loading="lazy"
                    />
                  </div>

                  {/* Con số quan trọng nhất lên đầu */}
                  <div className="py-2.5 sm:py-3 border-y border-slate-200/80">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-600 block">
                      Cọc nhận xe
                    </span>
                    <span className="font-mono text-xl sm:text-2xl font-black text-sky-900 tabular-nums">
                      {card.mainDeposit}
                    </span>
                  </div>

                  <ul className="space-y-1.5 sm:space-y-2 text-xs text-slate-700">
                    <li className="flex items-center justify-between gap-2">
                      <span className="text-slate-600">Giữ lịch online:</span>
                      <strong className="font-mono text-slate-900">{card.holdOnline}</strong>
                    </li>
                    <li className="flex items-center justify-between gap-2">
                      <span className="text-slate-600">Phạt nguội:</span>
                      <strong className="font-mono text-slate-900">{card.trafficFine}</strong>
                    </li>
                  </ul>
                </div>

                <p className="text-xs text-slate-600 pt-2.5 sm:pt-3 border-t border-slate-100 leading-[1.55] text-pretty">
                  <strong className="text-slate-900">Thay thế:</strong> {card.alt}
                </p>
              </div>
            ))}
          </div>

          {/* Sơ đồ quy trình 3 bước trực quan kèm hình ảnh thực tế */}
          <div className="space-y-3 sm:space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <h3 className="text-sm sm:text-lg font-black text-slate-900 text-balance">
                Quy Trình 3 Bước Nhận &amp; Trả Xe Nhanh Gọn
              </h3>
              <span className="text-xs text-slate-600 font-medium">
                Hình ảnh thực tế từ quy trình kiểm tra xe tại Nha Trang
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6">
              {PROCESS_STEPS.map((s) => {
                const Icon = s.icon;
                return (
                  <div
                    key={s.title}
                    className="bg-white rounded-2xl sm:rounded-3xl border border-slate-200/90 overflow-hidden shadow-2xs hover:shadow-md hover:border-sky-300 transition-all flex flex-col group"
                  >
                    <div className="aspect-[16/10] overflow-hidden relative bg-slate-100">
                      <img
                        src={s.image}
                        alt={s.imageAlt}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        loading="lazy"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-slate-950/70 via-slate-950/20 to-transparent pointer-events-none" />
                      <div className="absolute top-3 left-3 px-3 py-1 rounded-full bg-slate-900/85 backdrop-blur-md text-white text-xs font-bold flex items-center gap-1.5 shadow-xs border border-white/10">
                        <Icon className="w-3.5 h-3.5 text-cyan-300" />
                        <span>Bước {s.step} &bull; {s.metric}</span>
                      </div>
                    </div>

                    <div className="p-4 sm:p-6 space-y-2 flex-1 flex flex-col justify-between">
                      <div>
                        <h4 className="font-black text-base text-slate-900 text-balance">
                          {s.title}
                        </h4>
                        <p className="text-xs sm:text-sm text-slate-600 leading-[1.6] mt-1 text-pretty">
                          {s.desc}
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* ===================================================================== */}
        {/* SECTION 4: HIỂN THỊ TỪNG PHẦN (TABS + ACCORDIONS + BẢNG PHỤ PHÍ)      */}
        {/* ===================================================================== */}
        <section className="space-y-4 sm:space-y-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-3 sm:gap-4 border-b border-slate-200 pb-3 sm:pb-4">
            <div className="space-y-1 max-w-[62ch]">
              <h2 className="text-lg sm:text-3xl font-black text-slate-900 tracking-tight text-balance">
                Điều Khoản, Phụ Phí &amp; Giải Đáp
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 leading-[1.6] text-pretty">
                Chọn mục bạn quan tâm — thông tin chi tiết thu gọn để dễ đọc lướt.
              </p>
            </div>

            {/* 3 Tabs Progressive Disclosure */}
            <div
              role="tablist"
              aria-label="Danh mục điều khoản và phụ phí"
              className="w-full sm:w-auto grid grid-cols-3 sm:inline-flex p-1 sm:p-1.5 rounded-xl sm:rounded-2xl bg-slate-200/70 gap-1 self-start md:self-auto"
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeInfoTab === 'terms'}
                onClick={() => setActiveInfoTab('terms')}
                className={`min-h-[40px] sm:min-h-[44px] px-1.5 sm:px-4 py-1.5 sm:py-2 rounded-lg sm:rounded-xl text-[11px] sm:text-sm font-bold flex items-center justify-center gap-1 sm:gap-1.5 transition-all cursor-pointer text-center ${
                  activeInfoTab === 'terms'
                    ? 'bg-sky-800 text-white shadow-xs'
                    : 'text-slate-700 hover:text-slate-900 hover:bg-white/70'
                }`}
              >
                <FileText className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
                <span>Điều khoản</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeInfoTab === 'fees'}
                onClick={() => setActiveInfoTab('fees')}
                className={`min-h-[40px] sm:min-h-[44px] px-1.5 sm:px-4 py-1.5 sm:py-2 rounded-lg sm:rounded-xl text-[11px] sm:text-sm font-bold flex items-center justify-center gap-1 sm:gap-1.5 transition-all cursor-pointer text-center ${
                  activeInfoTab === 'fees'
                    ? 'bg-sky-800 text-white shadow-xs'
                    : 'text-slate-700 hover:text-slate-900 hover:bg-white/70'
                }`}
              >
                <Receipt className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
                <span>Phụ phí</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeInfoTab === 'faq'}
                onClick={() => setActiveInfoTab('faq')}
                className={`min-h-[40px] sm:min-h-[44px] px-1.5 sm:px-4 py-1.5 sm:py-2 rounded-lg sm:rounded-xl text-[11px] sm:text-sm font-bold flex items-center justify-center gap-1 sm:gap-1.5 transition-all cursor-pointer text-center ${
                  activeInfoTab === 'faq'
                    ? 'bg-sky-800 text-white shadow-xs'
                    : 'text-slate-700 hover:text-slate-900 hover:bg-white/70'
                }`}
              >
                <HelpCircle className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
                <span>FAQ</span>
              </button>
            </div>
          </div>

          {/* TAB 1: ĐIỀU KHOẢN THU GỌN */}
          {activeInfoTab === 'terms' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 sm:gap-4 items-start">
              {POLICY_ACCORDIONS.map((item) => {
                const isOpen = openPolicyId === item.id;
                const Icon = item.icon;
                return (
                  <div
                    key={item.id}
                    className={`rounded-2xl sm:rounded-3xl border transition-all overflow-hidden bg-white ${
                      isOpen ? 'border-sky-400 shadow-xs' : 'border-slate-200/90 hover:border-sky-200'
                    }`}
                  >
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      onClick={() => setOpenPolicyId(isOpen ? null : item.id)}
                      className="w-full min-h-[54px] sm:min-h-[60px] p-4 sm:p-5 flex items-center justify-between gap-3 text-left cursor-pointer"
                    >
                      <div className="flex items-center gap-3 sm:gap-3.5 min-w-0">
                        <div
                          className={`w-9 h-9 sm:w-10 sm:h-10 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
                            isOpen ? 'bg-sky-800 text-white' : 'bg-sky-100 text-sky-800'
                          }`}
                        >
                          <Icon className="w-4 h-4 sm:w-5 sm:h-5" />
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                          <h3 className="font-black text-xs sm:text-base text-slate-900 text-balance">
                            {item.title}
                          </h3>
                          <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-sky-50 text-sky-900 border border-sky-200">
                            {item.tag}
                          </span>
                        </div>
                      </div>
                      <ChevronDown
                        className={`w-4 h-4 sm:w-5 sm:h-5 shrink-0 transition-transform ${
                          isOpen ? 'rotate-180 text-sky-800' : 'text-slate-600'
                        }`}
                      />
                    </button>

                    {isOpen && (
                      <div className="px-4 pb-4 pt-2 sm:px-5 sm:pb-5 sm:pt-3 border-t border-slate-100 space-y-2.5 sm:space-y-3">
                        <ul className="space-y-2 sm:space-y-2.5 max-w-[60ch]">
                          {item.bullets.map((b, bIdx) => (
                            <li
                              key={bIdx}
                              className="flex items-start gap-2 sm:gap-2.5 text-xs sm:text-sm text-slate-700 leading-[1.6]"
                            >
                              <Check className="w-4 h-4 text-sky-700 shrink-0 mt-0.5 sm:mt-1" />
                              <span className="text-pretty">
                                <strong className="text-slate-900 font-bold">{b.lead}</strong> {b.text}
                              </span>
                            </li>
                          ))}
                        </ul>

                        {/* Banner ảnh minh họa chuyên đề */}
                        {item.id === 1 && (
                          <div className="relative rounded-xl sm:rounded-2xl overflow-hidden aspect-[21/9] sm:aspect-[24/9] border border-sky-100 shadow-2xs mt-2">
                            <img
                              src={nhatrangCurveBg}
                              alt="Bảo hiểm vật chất 2 chiều an tâm trên mọi cung đường biển Khánh Hòa"
                              className="w-full h-full object-cover"
                              loading="lazy"
                            />
                            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-950/20 to-transparent flex items-end p-2.5 sm:p-3 pointer-events-none">
                              <span className="text-white text-[11px] sm:text-xs font-bold drop-shadow-sm flex items-center gap-1.5">
                                🛡️ Bảo hiểm vật chất 2 chiều an tâm trên mọi cung đường biển Khánh Hòa
                              </span>
                            </div>
                          </div>
                        )}

                        {item.id === 3 && (
                          <div className="relative rounded-xl sm:rounded-2xl overflow-hidden aspect-[21/9] sm:aspect-[24/9] border border-sky-100 shadow-2xs mt-2">
                            <img
                              src={carInteriorClean}
                              alt="Xe luôn được khử khuẩn, vệ sinh sạch sẽ và kiểm tra xăng/pin rõ ràng"
                              className="w-full h-full object-cover"
                              loading="lazy"
                            />
                            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-950/20 to-transparent flex items-end p-2.5 sm:p-3 pointer-events-none">
                              <span className="text-white text-[11px] sm:text-xs font-bold drop-shadow-sm flex items-center gap-1.5">
                                ✨ Xe luôn được khử khuẩn, vệ sinh sạch sẽ và kiểm tra xăng/pin rõ ràng
                              </span>
                            </div>
                          </div>
                        )}

                        {item.csgtLink && (
                          <div className="pt-1">
                            <a
                              href="https://csgt.vn/tra-cuu-phuong-tien-vi-pham-giao-thong.html"
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1.5 text-xs font-bold text-sky-800 hover:underline"
                            >
                              <span>Tra cứu phạt nguội trên cổng CSGT.vn</span>
                              <ExternalLink className="w-3.5 h-3.5" />
                            </a>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* TAB 2: BẢNG PHỤ PHÍ TRỰC QUAN */}
          {activeInfoTab === 'fees' && (
            <div className="bg-white rounded-2xl sm:rounded-3xl border border-slate-200/90 shadow-2xs overflow-hidden">
              <div className="divide-y divide-slate-100">
                {SURCHARGE_TABLE.map((row) => (
                  <div
                    key={row.item}
                    className="p-4 sm:p-5 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-2 hover:bg-slate-50/70 transition-colors"
                  >
                    <div>
                      <h3 className="font-bold text-xs sm:text-sm text-slate-900">{row.item}</h3>
                      <p className="text-xs text-slate-600 mt-0.5 text-pretty">{row.note}</p>
                    </div>
                    <span
                      className={`font-mono text-xs sm:text-sm font-black px-3 sm:px-3.5 py-1 rounded-full self-start sm:self-auto shrink-0 ${
                        row.free
                          ? 'bg-emerald-100 text-emerald-900 border border-emerald-200'
                          : 'bg-slate-100 text-slate-900 border border-slate-200'
                      }`}
                    >
                      {row.fee}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 3: FAQ NGẮN GỌN 1 CÂU */}
          {activeInfoTab === 'faq' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4 items-start">
              {FAQ_ITEMS.map((faq, idx) => {
                const isOpen = openFaqId === idx;
                return (
                  <div
                    key={idx}
                    className={`rounded-2xl sm:rounded-3xl border transition-all overflow-hidden bg-white ${
                      isOpen ? 'border-sky-300 shadow-xs' : 'border-slate-200/90 hover:border-sky-200'
                    }`}
                  >
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      onClick={() => setOpenFaqId(isOpen ? null : idx)}
                      className="w-full min-h-[50px] sm:min-h-[56px] p-4 sm:p-5 flex items-center justify-between gap-3 text-left font-bold text-xs sm:text-sm text-slate-900 cursor-pointer"
                    >
                      <span className="leading-snug text-pretty">{faq.q}</span>
                      <ChevronDown
                        className={`w-4 h-4 shrink-0 transition-transform ${
                          isOpen ? 'rotate-180 text-sky-800' : 'text-slate-600'
                        }`}
                      />
                    </button>
                    {isOpen && (
                      <div className="px-4 pb-4 pt-1 sm:px-5 sm:pb-5 text-xs sm:text-sm text-slate-600 leading-relaxed border-t border-slate-100">
                        {faq.a}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* ===================================================================== */}
        {/* SECTION 5: HOTLINE CTA GỌN GÀNG 1 DÒNG                                */}
        {/* ===================================================================== */}
        <section className="relative overflow-hidden rounded-2xl sm:rounded-3xl bg-slate-900 p-5 sm:p-8 text-white border border-slate-800 shadow-md flex flex-col md:flex-row items-center justify-between gap-4 sm:gap-5 text-center md:text-left">
          <div
            className="absolute inset-0 opacity-20 bg-cover bg-center pointer-events-none mix-blend-overlay"
            style={{ backgroundImage: `url(${nhatrangCurveBg})` }}
          />
          <div className="relative z-10 space-y-1 max-w-[58ch]">
            <h2 className="text-base sm:text-xl font-black text-white text-balance">
              Cần Kiểm Tra Bằng Quốc Tế Hoặc Xuất Hóa Đơn VAT?
            </h2>
            <p className="text-xs sm:text-sm text-sky-100 leading-[1.6] text-pretty">
              Điều phối viên hỗ trợ trực tiếp 24/7, phản hồi nhanh chóng.
            </p>
          </div>
          <div className="relative z-10 flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-2.5 sm:gap-3 shrink-0 w-full md:w-auto">
            <a
              href={`tel:${hotline.replace(/\s+/g, '')}`}
              className="w-full sm:w-auto min-h-[44px] sm:min-h-[48px] px-5 py-2.5 sm:py-3 rounded-xl sm:rounded-2xl bg-sky-800 hover:bg-sky-700 text-white font-bold text-xs sm:text-sm border border-sky-600/60 transition-all flex items-center justify-center gap-2"
            >
              <PhoneCall className="w-4 h-4 text-sky-300" />
              <span>Hotline: {hotline}</span>
            </a>
            <button
              type="button"
              onClick={() => setCustomerTab('vehicles')}
              className="w-full sm:w-auto min-h-[44px] sm:min-h-[48px] px-6 py-2.5 sm:py-3 rounded-xl sm:rounded-2xl bg-white hover:bg-sky-50 text-slate-900 font-black text-xs sm:text-sm shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>Xem xe và đặt ngay</span>
              <ArrowRight className="w-4 h-4 text-sky-800" />
            </button>
          </div>
        </section>
      </div>

      {/* ===================================================================== */}
      {/* MODAL 1: CHỌN TẤT CẢ QUỐC GIA                                         */}
      {/* ===================================================================== */}
      {showCountryModal && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-3.5 sm:p-4 bg-slate-950/70 backdrop-blur-xs"
          onClick={() => setShowCountryModal(false)}
        >
          <div
            className="bg-white rounded-2xl sm:rounded-3xl border border-sky-200 shadow-2xl w-full max-w-xl max-h-[85vh] flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Globe className="w-5 h-5 text-sky-800" />
                <h3 className="font-black text-sm sm:text-base text-slate-900">
                  Chọn quốc tịch ({COUNTRY_DATABASE.length} nước)
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowCountryModal(false)}
                className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3 sm:p-4 border-b border-slate-100 bg-slate-50">
              <input
                type="text"
                placeholder="Tìm quốc gia (Hàn Quốc, Nga, USA...)"
                value={modalSearch}
                onChange={(e) => setModalSearch(e.target.value)}
                className="w-full min-h-[44px] px-3.5 py-2 bg-white border border-slate-300 rounded-xl text-xs sm:text-sm focus:outline-hidden focus:border-sky-600"
                autoFocus
              />
            </div>

            <div className="p-3 sm:p-4 overflow-y-auto space-y-1.5 sm:space-y-2 flex-1">
              {modalFilteredCountries.map((c) => {
                const isSelected = selectedCountry.id === c.id;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => {
                      setSelectedCountry(c);
                      setShowCountryModal(false);
                    }}
                    className={`w-full min-h-[44px] sm:min-h-[48px] p-2.5 sm:p-3 rounded-xl border text-left flex items-center justify-between gap-2.5 sm:gap-3 transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-sky-50 border-sky-500'
                        : 'bg-white hover:bg-slate-50 border-slate-200'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 sm:gap-3">
                      <span className="text-xl sm:text-2xl">{c.flag}</span>
                      <div>
                        <div className="font-bold text-xs sm:text-sm text-slate-900">{c.nameVi}</div>
                        <div className="text-[11px] sm:text-xs text-slate-600">{c.nameEn}</div>
                      </div>
                    </div>
                    <span className="text-xs font-bold px-2.5 py-0.5 rounded-md bg-slate-100 text-slate-800">
                      {c.groupBadge}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* MODAL 2: SO SÁNH THUÊ XE TRUYỀN THỐNG VS DRIVERENT                    */}
      {/* ===================================================================== */}
      {showCompareModal && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-3.5 sm:p-4 bg-slate-950/70 backdrop-blur-xs"
          onClick={() => setShowCompareModal(false)}
        >
          <div
            className="bg-white rounded-2xl sm:rounded-3xl border border-slate-200 shadow-2xl w-full max-w-2xl overflow-hidden max-h-[85vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between shrink-0">
              <h3 className="font-black text-sm sm:text-lg text-slate-900">
                So Sánh: Nơi Khác vs DriveRent
              </h3>
              <button
                type="button"
                onClick={() => setShowCompareModal(false)}
                className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="divide-y divide-slate-100 text-xs sm:text-sm overflow-y-auto flex-1">
              <div className="grid grid-cols-12 bg-slate-50 px-3.5 sm:px-5 py-2.5 sm:py-3 text-[11px] sm:text-xs font-black uppercase text-slate-600 sticky top-0">
                <div className="col-span-4 sm:col-span-3">Tiêu chí</div>
                <div className="col-span-4">Nơi khác</div>
                <div className="col-span-4 sm:col-span-5 text-sky-800">DriveRent</div>
              </div>
              {COMPARISON_ROWS.map((row) => (
                <div key={row.topic} className="grid grid-cols-12 px-3.5 sm:px-5 py-3 items-center gap-1.5 sm:gap-2">
                  <div className="col-span-4 sm:col-span-3 font-bold text-slate-900 text-xs sm:text-sm">
                    {row.topic}
                  </div>
                  <div className="col-span-4 text-slate-600 text-[11px] sm:text-sm flex items-start gap-1">
                    <span className="text-rose-600 font-bold shrink-0">✕</span>
                    <span>{row.other}</span>
                  </div>
                  <div className="col-span-4 sm:col-span-5 text-emerald-900 font-semibold text-[11px] sm:text-sm flex items-start gap-1">
                    <span className="text-emerald-700 font-bold shrink-0">✓</span>
                    <span>{row.ours}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* MODAL 3: CĂN CỨ PHÁP LÝ CHI TIẾT                                      */}
      {/* ===================================================================== */}
      {showLegalModal && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-3.5 sm:p-4 bg-slate-950/70 backdrop-blur-xs"
          onClick={() => setShowLegalModal(false)}
        >
          <div
            className="bg-white rounded-2xl sm:rounded-3xl border border-slate-200 shadow-2xl w-full max-w-xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between">
              <h3 className="font-black text-sm sm:text-base text-slate-900">
                Căn Cứ Pháp Lý Về Bằng Lái Tại Việt Nam
              </h3>
              <button
                type="button"
                onClick={() => setShowLegalModal(false)}
                className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 sm:p-5 space-y-3 text-xs sm:text-sm text-slate-700 leading-relaxed">
              <ul className="space-y-3">
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                  <span>
                    <strong className="text-slate-900">Thông tư 29/2015/TT-BGTVT:</strong> Chỉ công nhận bằng quốc tế IDP theo Công ước Vienna 1968 kèm bằng lái gốc.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                  <span>
                    <strong className="text-slate-900">Hiệp định ASEAN 1985:</strong> Công dân Thái Lan, Malaysia, Singapore... được dùng trực tiếp bằng song ngữ.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                  <span>
                    <strong className="text-slate-900">Xe máy điện &lt; 50km/h:</strong> Miễn 100% giấy phép lái xe cho cả khách Việt và khách quốc tế từ đủ 16 tuổi.
                  </span>
                </li>
              </ul>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
