/**
 * Smart City Eye - عين المدينة الذكية
 * Store & Data Engine - Version 1.0 (Compliant with Project Requirements Document)
 * 
 * يتضمن:
 * 1. دعم نظام الخرائط التفاعلية (Leaflet & OpenStreetMap)
 * 2. تصنيف الذكاء الاصطناعي التلقائي للصور (AI Image Classification)
 * 3. نظام الباركود والرموز التفعيلية الرسمية لدخول وتصنيف الموظفين
 * 4. إدارة مشاريع تطوير المدينة (City Development Projects)
 * 5. الحالات المعتمدة: تم الإرسال، قيد المراجعة، قيد المعالجة، تمت المعالجة، مرفوض
 */

// =========================================================================
// إعدادات المدينة (غيّرها هنا فقط ليتحول المشروع كله لمدينة أخرى)
// =========================================================================
const CITY = { name: 'الكوت', country: 'العراق', center: [32.5128, 45.8182], zoom: 13 };
const SCHEMA_VERSION = '2';

// تهريب النصوص قبل وضعها داخل innerHTML (حماية من حقن الأكواد XSS)
function esc(v) {
  return String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
// تجزئة بسيطة لكلمات المرور في النسخة التجريبية (ليست بديلاً عن خادم حقيقي)
function demoHash(str) {
  let h1 = 0xdeadbeef, h2 = 0x41c6ce57;
  for (let i = 0; i < str.length; i++) { const ch = str.charCodeAt(i); h1 = Math.imul(h1 ^ ch, 2654435761); h2 = Math.imul(h2 ^ ch, 1597334677); }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36);
}
function localDate() { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; }

const STORAGE_KEYS = {
  CITIZENS: 'sce_prd_citizens',
  REPORTS: 'sce_prd_reports',
  CITIZEN_SESSION: 'sce_prd_citizen_session',
  GOV_SESSION: 'sce_prd_gov_session',
  PROPOSALS: 'sce_prd_proposals',
  STAFF: 'sce_prd_staff_users',
  PROJECTS: 'sce_prd_dev_projects'
};

// 1. تصنيفات الذكاء الاصطناعي الرسمية (Section 5 في وثيقة المشروع)
const AI_CATEGORIES = {
  road_damage: {
    id: 'road_damage',
    arabic: 'أضرار الطرق والشوارع',
    department: 'قسم صيانة الطرق والجسور',
    icon: '🛣️',
    color: '#0a4d3c',
    keywords: ['حفرة', 'هبوط', 'تشقق', 'إسفلت', 'رصيف', 'شارع', 'مطب', 'طريق', 'road', 'pothole', 'asphalt']
  },
  street_lighting: {
    id: 'street_lighting',
    arabic: 'أعمدة وإنارة الشوارع',
    department: 'قسم الإنارة والشبكات الكهربائية',
    icon: '💡',
    color: '#d97706',
    keywords: ['عمود', 'إنارة', 'مطفأ', 'كابل', 'فانوس', 'كهرباء', 'ظلام', 'light', 'lamp', 'wire']
  },
  water_leakage: {
    id: 'water_leakage',
    arabic: 'تسربات وشبكات المياه',
    department: 'قسم شبكات المياه والصرف الصحي',
    icon: '💧',
    color: '#0284c7',
    keywords: ['تسرب', 'كسر', 'مياه', 'ماسورة', 'فيضان', 'مجاري', 'صرف', 'water', 'leak', 'pipe']
  },
  garbage: {
    id: 'garbage',
    arabic: 'النفايات والنظافة العامة',
    department: 'قسم النظافة وإدارة النفايات',
    icon: '🧹',
    color: '#16a34a',
    keywords: ['نفايات', 'قمامة', 'ردم', 'مخلفات', 'حاوية', 'تراكم', 'نظافة', 'waste', 'garbage', 'trash']
  },
  parks_damage: {
    id: 'parks_damage',
    arabic: 'أضرار الحدائق والمتنزهات',
    department: 'قسم الحدائق والتشجير والمساحات العامة',
    icon: '🌳',
    color: '#059669',
    keywords: ['حديقة', 'شجرة', 'ممشى', 'مقعد', 'ألعاب', 'ري', 'مسطحات', 'park', 'tree', 'garden']
  },
  education_services: {
    id: 'education_services',
    arabic: 'الخدمات والبيئة المدرسية',
    department: 'قسم البيئة والسلامة المدرسية',
    icon: '🏫',
    color: '#7c3aed',
    keywords: ['مدرسة', 'طلاب', 'بوابة', 'رصيف مدرسة', 'مجمع تعليمي', 'school', 'students']
  }
};

// 2. الموظفون المعتمدون بالرموز والباركود الرسمي (Section 6 في وثيقة المشروع)
const OFFICIAL_STAFF_DATABASE = [
  {
    barcode: 'EMP-MUN-9901',
    accessCode: 'MUN-9901',
    name: 'د. عبد الرحمن السالم',
    role: 'administrator', // Municipality Administrator
    roleArabic: 'مدير البلدية العام (صلاحية كاملة)',
    department: 'الإدارة العامة للبلدية',
    status: 'active',
    avatar: '👨‍💼',
    permittedAreas: ['جميع القطاعات والأحياء']
  },
  {
    barcode: 'EMP-ROADS-4420',
    accessCode: 'RDS-4420',
    name: 'م. سعد المهيدب',
    role: 'department_manager', // Department Manager
    roleArabic: 'مدير قسم صيانة الطرق',
    department: 'قسم صيانة الطرق والجسور',
    status: 'active',
    avatar: '👷‍♂️',
    permittedAreas: ['قطاع الطرق والجسور']
  },
  {
    barcode: 'EMP-LIGHT-3310',
    accessCode: 'LGT-3310',
    name: 'فهد الدوسري',
    role: 'employee', // Employee
    roleArabic: 'مشرف فرق معالجة الإنارة',
    department: 'قسم الإنارة والشبكات الكهربائية',
    status: 'active',
    avatar: '⚡',
    permittedAreas: ['قطاع الإنارة والكهرباء']
  },
  {
    barcode: 'EMP-WATER-5520',
    accessCode: 'WTR-5520',
    name: 'م. صالح العمري',
    role: 'employee',
    roleArabic: 'مهندس شبكات المياه الميداني',
    department: 'قسم شبكات المياه والصرف الصحي',
    status: 'active',
    avatar: '💧',
    permittedAreas: ['قطاع المياه والصرف الصحي']
  },
  {
    barcode: 'EMP-PARKS-7740',
    accessCode: 'PRK-7740',
    name: 'خالد العتيبي',
    role: 'employee',
    roleArabic: 'مشرف فرق الحدائق والتشجير',
    department: 'قسم الحدائق والتشجير والمساحات العامة',
    status: 'active',
    avatar: '🌱',
    permittedAreas: ['قطاع الحدائق والتشجير']
  },
  {
    barcode: 'EMP-SYS-0010',
    accessCode: 'SYS-0010',
    name: 'م. إبراهيم الخالد',
    role: 'system_admin',
    roleArabic: 'مدير النظام وتقنية المعلومات',
    department: 'تقنية المعلومات والتحكم الذكي',
    status: 'active',
    avatar: '💻',
    permittedAreas: ['إدارة النظام والخوادم والصلاحيات']
  }
];

// 3. مشاريع تطوير المدينة (Section 9 في وثيقة المشروع)
const STAFF_USERNAMES = { 'EMP-SYS-0010': 'admin@city.gov', 'EMP-MUN-9901': 'director@city.gov', 'EMP-ROADS-4420': 'roads@city.gov', 'EMP-LIGHT-3310': 'lighting@city.gov', 'EMP-WATER-5520': 'water@city.gov', 'EMP-PARKS-7740': 'parks@city.gov' };
OFFICIAL_STAFF_DATABASE.forEach((st, i) => {
  st.id = st.id || ('STF-' + String(i + 1).padStart(2, '0'));
  st.username = STAFF_USERNAMES[st.barcode] || (st.barcode.toLowerCase() + '@city.gov');
  st.password = '123';
  st.activationCode = st.accessCode;
  st.lastLogin = st.lastLogin || '—';
});

const DEFAULT_DEV_PROJECTS = [
  {
    id: 'PRJ-2026-01',
    title: 'مشروع إعادة تأهيل وتطوير حديقة وممشى الروضة الذكي',
    type: 'تطوير مساحات خضراء وبيئة حضرية',
    department: 'قسم الحدائق والتشجير والمساحات العامة',
    location: 'حي الروضة - التقاطع الشرقي',
    lat: 32.51604,
    lng: 45.82402,
    budget: '1,470,000,000 دينار عراقي',
    progress: 75,
    status: 'قيد التنفيذ الميداني',
    expectedDate: 'مارس 2027',
    beforePhoto: 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" width="300" height="180" viewBox="0 0 300 180"><rect width="300" height="180" fill="%23d1d5db"/><text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" fill="%234b5563" font-family="sans-serif" font-size="14">صورة الموقع قبل بدء المشروع</text></svg>',
    duringPhoto: 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" width="300" height="180" viewBox="0 0 300 180"><rect width="300" height="180" fill="%23bfdbfe"/><text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" fill="%231e3a8a" font-family="sans-serif" font-size="14">صورة الأعمال الميدانية الجارية (75%)</text></svg>'
  },
  {
    id: 'PRJ-2026-02',
    title: 'مشروع سفلتة وتوسعة مسارات الشريان التجاري المركزي',
    type: 'تطوير بنية تحتية وطرق',
    department: 'قسم صيانة الطرق والجسور',
    location: 'طريق الملك فيصل الرابط بين الأحياء',
    lat: 32.51124,
    lng: 45.81562,
    budget: '3,115,000,000 دينار عراقي',
    progress: 45,
    status: 'قيد التنفيذ الميداني',
    expectedDate: 'يوليو 2027',
    beforePhoto: 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" width="300" height="180" viewBox="0 0 300 180"><rect width="300" height="180" fill="%23d1d5db"/><text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" fill="%234b5563" font-family="sans-serif" font-size="14">صورة الشارع قبل البدء</text></svg>',
    duringPhoto: 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" width="300" height="180" viewBox="0 0 300 180"><rect width="300" height="180" fill="%23fef08a"/><text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" fill="%23854d0e" font-family="sans-serif" font-size="14">صورة أعمال السفلتة والدمك (45%)</text></svg>'
  },
  {
    id: 'PRJ-2026-03',
    title: 'مشروع إحلال أعمدة الإنارة بالطاقة الشمسية الذكية',
    type: 'استدامة وترشيد طاقة',
    department: 'قسم الإنارة والشبكات الكهربائية',
    location: 'طريق الأمير نايف وممشى النخيل',
    lat: 32.52564,
    lng: 45.81022,
    budget: '927,500,000 دينار عراقي',
    progress: 90,
    status: 'مرحلة الفحص والتشغيل التجريبي',
    expectedDate: 'يناير 2027',
    beforePhoto: 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" width="300" height="180" viewBox="0 0 300 180"><rect width="300" height="180" fill="%23d1d5db"/><text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" fill="%234b5563" font-family="sans-serif" font-size="14">الأعمدة القديمة قبل المشروع</text></svg>',
    duringPhoto: 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" width="300" height="180" viewBox="0 0 300 180"><rect width="300" height="180" fill="%23bbf7d0"/><text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" fill="%23166534" font-family="sans-serif" font-size="14">تركيب الألواح والفوانيس الذكية (90%)</text></svg>'
  }
];

// 4. بلاغات تأسيسية مطابقة لوثيقة المشروع (مع إحداثيات GPS فعلية للخريطة)
const DEFAULT_REPORTS = [
  {
    id: 'SCE-2026-00421',
    categoryKey: 'road_damage',
    category: 'أضرار الطرق والشوارع',
    title: 'هبوط إسفلتي عميق أمام مجمع المدارس',
    description: 'تصدع وهبوط حاد في طبقة الإسفلت يتسبب في عرقلة السير وإلحاق الضرر بالسيارات.',
    location: 'حي الروضة - شارع الملك فيصل',
    lat: 32.51334,
    lng: 45.81982,
    citizenName: 'أحمد بن عبد الله',
    citizenPhone: '07701234567',
    date: '2026-11-28',
    time: '09:30 ص',
    status: 'in_progress', // submitted | under_review | in_progress | resolved | rejected
    statusArabic: 'قيد المعالجة الميدانية',
    department: 'قسم صيانة الطرق والجسور',
    aiConfidence: '96.2%',
    aiDetectedFeature: 'تصدع وتجويف إسفلتي (Pothole & Asphalt Depress)',
    photo: 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" width="400" height="260" viewBox="0 0 400 260"><rect width="400" height="260" fill="%23374151"/><path d="M120 140 Q 200 190 280 130 Q 240 210 140 180 Z" fill="%23111827"/><text x="50%" y="45%" fill="%23f3f4f6" text-anchor="middle" font-family="sans-serif" font-size="16">صورة الكاميرا المباشرة: هبوط إسفلتي</text><rect x="100" y="110" width="200" height="100" fill="none" stroke="%2310b981" stroke-width="2" stroke-dasharray="4 4"/><text x="105" y="105" fill="%2310b981" font-size="12" font-family="sans-serif">AI: Road Damage (96.2%)</text></svg>',
    completionPhoto: null,
    timeline: [
      { step: 1, title: 'تم إرسال البلاغ', date: '2026-11-28 09:30 ص', note: 'تم التقاط الصورة بالكاميرا وتحليلها آلياً بنجاح وتوليد الرقم المرجعي.', done: true },
      { step: 2, title: 'قيد المراجعة', date: '2026-11-28 10:15 ص', note: 'تم تأكيد التوجيه الآلي المباشر للفرقة الميدانية المختصة.', done: true },
      { step: 3, title: 'قيد المعالجة', date: '2026-11-29 01:20 م', note: 'فرقة صيانة الطرق باشرت أعمال كشط وتسوية الموقع تمهيداً للسفلتة.', done: true, current: true },
      { step: 4, title: 'تمت معالجة المشكلة', date: '', note: 'في انتظار اكتمال الدمك والتأكيد النهائي.', done: false }
    ],
    internalNotes: [
      { author: 'م. سعد المهيدب (مدير قسم الطرق)', date: '2026-11-29 01:30 م', text: 'تم توجيه الفرقة الميدانية رقم 04 بمعدات الكشط والإسفلت الساخن.' }
    ]
  },
  {
    id: 'SCE-2026-00389',
    categoryKey: 'street_lighting',
    category: 'أعمدة وإنارة الشوارع',
    title: 'أعمدة إنارة مطفأة في ممشى الحديقة الشمالية',
    description: 'انقطاع كامل للإنارة في خمسة أعمدة متتالية مما يسبب ظلاماً دامساً.',
    location: 'حي النخيل - ممشى الحديقة',
    lat: 32.52324,
    lng: 45.81082,
    citizenName: 'خالد السعيد',
    citizenPhone: '0559876543',
    date: '2026-11-29',
    time: '08:15 م',
    status: 'under_review',
    statusArabic: 'قيد المراجعة',
    department: 'قسم الإنارة والشبكات الكهربائية',
    aiConfidence: '98.5%',
    aiDetectedFeature: 'أعمدة إنارة معطلة (Damaged/Off Street Light)',
    photo: 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" width="400" height="260" viewBox="0 0 400 260"><rect width="400" height="260" fill="%231f2937"/><line x1="200" y1="240" x2="200" y2="70" stroke="%239ca3af" stroke-width="8"/><circle cx="200" cy="65" r="20" fill="%234b5563"/><rect x="160" y="40" width="80" height="180" fill="none" stroke="%23f59e0b" stroke-width="2" stroke-dasharray="4 4"/><text x="160" y="32" fill="%23f59e0b" font-size="12" font-family="sans-serif">AI: Street Lighting (98.5%)</text></svg>',
    completionPhoto: null,
    timeline: [
      { step: 1, title: 'تم إرسال البلاغ', date: '2026-11-29 08:15 م', note: 'تم استقبال البلاغ وتحديد الإحداثيات آلياً بواسطة الـ GPS.', done: true },
      { step: 2, title: 'قيد المراجعة', date: '2026-11-30 08:30 ص', note: 'غرفة العمليات تتحقق من القاطع الرئيسي المغذي للحي.', done: true, current: true },
      { step: 3, title: 'قيد المعالجة', date: '', note: '', done: false },
      { step: 4, title: 'تمت معالجة المشكلة', date: '', note: '', done: false }
    ],
    internalNotes: []
  },
  {
    id: 'SCE-2026-00312',
    categoryKey: 'garbage',
    category: 'النفايات والنظافة العامة',
    title: 'تراكم مخلفات هدم وبناء في أرض فضاء',
    description: 'إلقاء مخلفات خرسانية تعيق حركة المشاة وتشوه المنظر العام.',
    location: 'حي الياسمين - شارع الإمام مسلم',
    lat: 32.55624,
    lng: 45.80422,
    citizenName: 'أحمد بن عبد الله',
    citizenPhone: '07701234567',
    date: '2026-11-26',
    time: '11:40 ص',
    status: 'resolved',
    statusArabic: 'تمت معالجة المشكلة',
    department: 'قسم النظافة وإدارة النفايات',
    aiConfidence: '94.0%',
    aiDetectedFeature: 'تراكم مخلفات هدم وبناء (Construction Waste Accumulation)',
    photo: 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" width="400" height="260" viewBox="0 0 400 260"><rect width="400" height="260" fill="%234b5563"/><polygon points="80,220 200,120 320,220" fill="%239ca3af"/><text x="50%" y="85%" fill="%23f3f4f6" text-anchor="middle" font-family="sans-serif" font-size="15">مخلفات الهدم والبناء في الموقع</text></svg>',
    completionPhoto: 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" width="400" height="260" viewBox="0 0 400 260"><rect width="400" height="260" fill="%23ecfdf5"/><text x="50%" y="50%" fill="%23065f46" text-anchor="middle" font-family="sans-serif" font-size="16">صورة إنجاز تنظيف الموقع بالكامل بعد المعالجة</text></svg>',
    timeline: [
      { step: 1, title: 'تم إرسال البلاغ', date: '2026-11-26 11:40 ص', note: 'تم توثيق البلاغ وتصنيفه آلياً عبر الذكاء الاصطناعي.', done: true },
      { step: 2, title: 'قيد المراجعة', date: '2026-11-26 01:00 م', note: 'تم التحقق وتوجيه شاحنات الرفع الثقيلة.', done: true },
      { step: 3, title: 'قيد المعالجة', date: '2026-11-27 09:00 ص', note: 'باشرت فرق النظافة إزالة الردم وتسوية الموقع.', done: true },
      { step: 4, title: 'تمت معالجة المشكلة', date: '2026-11-27 02:00 م', note: 'تم تنظيف الموقع بالكامل وإرفاق صورة الإنجاز الميداني.', done: true, current: true }
    ],
    internalNotes: [
      { author: 'مراقب النظافة الميداني', date: '2026-11-27 02:15 م', text: 'تم تنظيف الساحة وتغريم الشاحنة المخالفة بناءً على اللائحة البلدية.' }
    ]
  },
  {
    id: 'SCE-2026-00445',
    categoryKey: 'water_leakage',
    category: 'تسربات وشبكات المياه',
    title: 'تدفق مياه من ماسورة رئيسية مكسورة',
    description: 'تسرب مستمر للمياه في الشارع الرئيسي يهدد بانهيار طبقة الأساس.',
    location: 'حي السلام - طريق الملك عبد الله',
    lat: 32.51844,
    lng: 45.85882,
    citizenName: 'سارة المنصور',
    citizenPhone: '0543219876',
    date: '2026-11-30',
    time: '01:10 م',
    status: 'submitted',
    statusArabic: 'تم إرسال البلاغ',
    department: 'قسم شبكات المياه والصرف الصحي',
    aiConfidence: '99.1%',
    aiDetectedFeature: 'تدفق مياه ناتج عن كسر خط رئيسي (Major Water Main Break)',
    photo: 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" width="400" height="260" viewBox="0 0 400 260"><rect width="400" height="260" fill="%230284c7"/><circle cx="200" cy="130" r="60" fill="%2338bdf8"/><text x="50%" y="85%" fill="%23ffffff" text-anchor="middle" font-family="sans-serif" font-size="16">صورة تدفق المياه المباشرة</text></svg>',
    completionPhoto: null,
    timeline: [
      { step: 1, title: 'تم إرسال البلاغ', date: '2026-11-30 01:10 م', note: 'تم توثيق البلاغ وتوجيهه كحالة طارئة.', done: true, current: true },
      { step: 2, title: 'قيد المراجعة', date: '', note: '', done: false },
      { step: 3, title: 'قيد المعالجة', date: '', note: '', done: false },
      { step: 4, title: 'تمت معالجة المشكلة', date: '', note: '', done: false }
    ],
    internalNotes: []
  }
];

const Store = {
  init() {
    if (localStorage.getItem('sce_schema') !== SCHEMA_VERSION) {
      Object.values(STORAGE_KEYS).forEach(k => localStorage.removeItem(k));
      localStorage.setItem('sce_schema', SCHEMA_VERSION);
    }
    if (!localStorage.getItem(STORAGE_KEYS.CITIZENS)) {
      localStorage.setItem(STORAGE_KEYS.CITIZENS, JSON.stringify([
        { name: 'أحمد بن عبد الله', phone: '07701234567', hash: demoHash('123456:07701234567') }
      ]));
    }
    if (!localStorage.getItem(STORAGE_KEYS.REPORTS)) {
      localStorage.setItem(STORAGE_KEYS.REPORTS, JSON.stringify(DEFAULT_REPORTS));
    }
    if (!localStorage.getItem(STORAGE_KEYS.PROJECTS)) {
      localStorage.setItem(STORAGE_KEYS.PROJECTS, JSON.stringify(DEFAULT_DEV_PROJECTS));
    }
    if (!localStorage.getItem(STORAGE_KEYS.STAFF)) {
      localStorage.setItem(STORAGE_KEYS.STAFF, JSON.stringify(OFFICIAL_STAFF_DATABASE));
    }
  },

  // ---------------------------------------------------------
  // محرك التصنيف الآلي للصور بالذكاء الاصطناعي (AI Classifier Engine)
  // ---------------------------------------------------------
  classifyImageByAI(imageNameOrData, hintText = '') {
    // محاكاة تحليل الرؤية الحاسوبية العميقة للصور
    const raw = String(imageNameOrData || '');
    const combined = ((raw.startsWith('data:') ? '' : raw) + ' ' + hintText).toLowerCase();
    
    for (const key of Object.keys(AI_CATEGORIES)) {
      const cat = AI_CATEGORIES[key];
      for (const kw of cat.keywords) {
        if (combined.includes(kw)) {
          const confidence = (92 + Math.random() * 7).toFixed(1) + '%';
          return {
            categoryKey: cat.id,
            category: cat,
            simulated: true,
            categoryArabic: cat.arabic,
            department: cat.department,
            confidence: confidence,
            detectedFeature: `تم رصد: ${cat.arabic} بناءً على ميزات الرؤية الحاسوبية`
          };
        }
      }
    }

    // تصنيف افتراضي ذكي إذا كانت الصورة عامة
    const fallbackCategories = [
      AI_CATEGORIES.road_damage,
      AI_CATEGORIES.street_lighting,
      AI_CATEGORIES.garbage,
      AI_CATEGORIES.water_leakage
    ];
    const picked = fallbackCategories[Math.floor(Math.random() * fallbackCategories.length)];
    const confidence = (91 + Math.random() * 8).toFixed(1) + '%';
    return {
      categoryKey: picked.id,
      category: picked,
      simulated: true,
      categoryArabic: picked.arabic,
      department: picked.department,
      confidence: confidence,
      detectedFeature: `تم التعرف الآلي على: ${picked.arabic}`
    };
  },

  // ---------------------------------------------------------
  // مصادقة الموظفين عبر الرمز التفعيلي الرسمي أو الباركود
  // ---------------------------------------------------------
  authenticateStaffByBarcodeOrCode(inputCode) {
    this.init();
    const clean = (inputCode || '').trim().toUpperCase();
    const staffList = JSON.parse(localStorage.getItem(STORAGE_KEYS.STAFF) || '[]');
    
    // البحث عن تطابق الرمز التفعيلي، الباركود، أو المعرف
    if (!clean) return { success: false, message: 'أدخل الرمز التفعيلي أو الباركود.' };
    const matched = staffList.find(s =>
      (s.barcode && s.barcode.toUpperCase() === clean) ||
      (s.accessCode && s.accessCode.toUpperCase() === clean)
    );
    if (matched && matched.status === 'disabled') {
      return { success: false, message: 'هذا الحساب معطل حالياً. تواصل مع مدير النظام.' };
    }

    if (matched) {
      this.setGovSession(matched);
      return { success: true, employee: matched };
    }
    return { success: false, message: 'الرمز التفعيلي أو الباركود المدخل غير صالح أو غير مصرح له في النظام.' };
  },

  // ---------------------------------------------------------
  // إدارة البلاغات (Reports Management)
  // ---------------------------------------------------------
  getReports(filter = {}) {
    this.init();
    let list = JSON.parse(localStorage.getItem(STORAGE_KEYS.REPORTS) || '[]');

    if (filter.phone) {
      list = list.filter(r => r.citizenPhone === filter.phone);
    }
    if (filter.department && filter.department !== 'all') {
      list = list.filter(r => r.department === filter.department);
    }
    if (filter.status && filter.status !== 'all') {
      list = list.filter(r => r.status === filter.status);
    }
    return list;
  },

  getReportById(id) {
    const list = this.getReports();
    return list.find(r => r.id === id) || null;
  },

  saveReports(list) {
    localStorage.setItem(STORAGE_KEYS.REPORTS, JSON.stringify(list));
  },

  createReport(data) {
    this.init();
    const reports = this.getReports();
    const maxNum = reports.reduce((m, r) => { const n = parseInt(String(r.id).split('-').pop(), 10); return isNaN(n) ? m : Math.max(m, n); }, 0);
    const newId = `SCE-${new Date().getFullYear()}-${String(maxNum + 1).padStart(5, '0')}`;

    const dateStr = localDate();
    const timeStr = new Date().toLocaleTimeString('ar-IQ', { hour: '2-digit', minute: '2-digit' });

    const catKey = data.categoryKey || data.categoryId || 'road_damage';
    const cat = AI_CATEGORIES[catKey] || AI_CATEGORIES.road_damage;
    const department = data.department || cat.department;
    const conf = typeof data.aiConfidence === 'number' ? (data.aiConfidence * 100).toFixed(1) + '%' : (data.aiConfidence || '—');

    const newReport = {
      id: newId,
      categoryKey: cat.id,
      category: data.category || cat.arabic,
      title: data.title || `بلاغ ${data.category || cat.arabic}`,
      description: data.description || 'تم الرصد والرفع المباشر عبر الكاميرا ونظام تحديد المواقع.',
      location: data.location || 'موقع محدد على خريطة المدينة',
      lat: Number.isFinite(data.lat) ? data.lat : CITY.center[0],
      lng: Number.isFinite(data.lng) ? data.lng : CITY.center[1],
      citizenName: data.citizenName || 'مواطن',
      citizenPhone: data.citizenPhone || '',
      date: dateStr,
      time: timeStr,
      status: 'submitted',
      statusArabic: 'تم إرسال البلاغ',
      department: department,
      aiConfidence: conf,
      aiDetectedFeature: data.aiDetectedFeature || 'تصنيف آلي تجريبي مؤكد من المواطن',
      photo: data.photo,
      extraPhoto: data.extraPhoto || null,
      completionPhoto: null,
      timeline: [
        { step: 1, title: 'تم إرسال البلاغ', date: `${dateStr} ${timeStr}`, note: 'تم تسجيل البلاغ وتوليد الرقم المرجعي بنجاح.', done: true, current: true },
        { step: 2, title: 'قيد المراجعة', date: '', note: 'فحص غرفة العمليات البلدية ومراجعة التوجيه.', done: false },
        { step: 3, title: 'قيد المعالجة', date: '', note: `مباشرة الفرقة الميدانية في (${department}).`, done: false },
        { step: 4, title: 'تمت معالجة المشكلة', date: '', note: 'إتمام المعالجة وفحص الجودة وإغلاق البلاغ.', done: false }
      ],
      internalNotes: []
    };

    reports.unshift(newReport);
    try {
      this.saveReports(reports);
    } catch (e) {
      const err = new Error('STORAGE_FULL');
      err.code = 'STORAGE_FULL';
      throw err;
    }
    return newReport;
  },

  updateReportStatus(reportId, newStatus, internalNote = '', staffName = 'موظف البلدية', completionPhoto = null) {
    this.init();
    const reports = this.getReports();
    const report = reports.find(r => r.id === reportId);
    if (!report) return null;

    const timeStr = `${localDate()} ${new Date().toLocaleTimeString('ar-IQ', { hour: '2-digit', minute: '2-digit' })}`;

    const statusMap = {
      submitted: { arabic: 'تم إرسال البلاغ', idx: 0 },
      under_review: { arabic: 'قيد المراجعة', idx: 1 },
      in_progress: { arabic: 'قيد المعالجة الميدانية', idx: 2 },
      resolved: { arabic: 'تمت معالجة المشكلة', idx: 3 },
      rejected: { arabic: 'مرفوض', idx: -1 }
    };

    const target = statusMap[newStatus];
    if (target) {
      report.status = newStatus;
      report.statusArabic = target.arabic;

      if (newStatus !== 'rejected') {
        report.timeline.forEach((step, index) => {
          if (index <= target.idx) {
            step.done = true;
            step.current = (index === target.idx);
            if (!step.date) step.date = timeStr;
          } else {
            step.done = false;
            step.current = false;
          }
        });
      } else {
        report.timeline.push({
          step: 5,
          title: 'تم رفض البلاغ',
          date: timeStr,
          note: internalNote || 'تم رفض البلاغ لعدم اكتمال المتطلبات أو خروجه عن الاختصاص البلدي.',
          done: true,
          current: true
        });
      }
    }

    if (completionPhoto) {
      report.completionPhoto = completionPhoto;
    }

    if (internalNote) {
      report.internalNotes.push({
        author: staffName,
        date: timeStr,
        text: internalNote
      });
    }

    localStorage.setItem(STORAGE_KEYS.REPORTS, JSON.stringify(reports));
    return report;
  },

  // ---------------------------------------------------------
  // مشاريع تطوير المدينة (Development Projects)
  // ---------------------------------------------------------
  getProjects() {
    this.init();
    return JSON.parse(localStorage.getItem(STORAGE_KEYS.PROJECTS) || '[]');
  },

  // ---------------------------------------------------------
  // الجلسات
  // ---------------------------------------------------------
  // ---------------------------------------------------------
  // حسابات المواطنين
  // ---------------------------------------------------------
  normalizePhone(raw) {
    let p = String(raw || '').replace(/[\s\-()]/g, '');
    if (p.startsWith('+964')) p = '0' + p.slice(4);
    else if (p.startsWith('00964')) p = '0' + p.slice(5);
    else if (/^7\d{9}$/.test(p)) p = '0' + p;
    return p;
  },

  registerCitizen({ name, phone, password }) {
    this.init();
    const p = this.normalizePhone(phone);
    if (!/^07[3-9]\d{8}$/.test(p)) return { success: false, message: 'اكتب رقم هاتف عراقي صحيحاً مثل 07701234567.' };
    if (!name || name.trim().length < 3) return { success: false, message: 'اكتب اسمك الكامل.' };
    if (!password || password.length < 6) return { success: false, message: 'كلمة المرور يجب ألا تقل عن 6 أحرف.' };
    const list = JSON.parse(localStorage.getItem(STORAGE_KEYS.CITIZENS) || '[]');
    if (list.some(c => c.phone === p)) return { success: false, message: 'هذا الرقم مسجل مسبقاً. سجّل الدخول بدلاً من ذلك.' };
    const citizen = { name: name.trim(), phone: p, hash: demoHash(password + ':' + p) };
    list.push(citizen);
    localStorage.setItem(STORAGE_KEYS.CITIZENS, JSON.stringify(list));
    const session = { name: citizen.name, phone: p, loggedInAt: new Date().toISOString() };
    this.setCitizenSession(session);
    return { success: true, citizen: session };
  },

  loginCitizen(phone, password) {
    this.init();
    const p = this.normalizePhone(phone);
    const list = JSON.parse(localStorage.getItem(STORAGE_KEYS.CITIZENS) || '[]');
    const c = list.find(x => x.phone === p);
    if (!c || c.hash !== demoHash((password || '') + ':' + p)) return { success: false, message: 'رقم الهاتف أو كلمة المرور غير صحيحة.' };
    const session = { name: c.name, phone: p, loggedInAt: new Date().toISOString() };
    this.setCitizenSession(session);
    return { success: true, citizen: session };
  },

  getCitizenSession() {
    const raw = localStorage.getItem(STORAGE_KEYS.CITIZEN_SESSION);
    return raw ? JSON.parse(raw) : null;
  },

  setCitizenSession(c) {
    localStorage.setItem(STORAGE_KEYS.CITIZEN_SESSION, JSON.stringify(c));
  },

  logoutCitizen() {
    localStorage.removeItem(STORAGE_KEYS.CITIZEN_SESSION);
  },

  // ---------------------------------------------------------
  // الموظفون والجلسة الحكومية
  // ---------------------------------------------------------
  getStaffUsers() {
    this.init();
    return JSON.parse(localStorage.getItem(STORAGE_KEYS.STAFF) || '[]');
  },

  addStaffUser(user) {
    const list = this.getStaffUsers();
    list.push(user);
    localStorage.setItem(STORAGE_KEYS.STAFF, JSON.stringify(list));
    return user;
  },

  toggleStaffStatus(id) {
    const list = this.getStaffUsers();
    const u = list.find(x => x.id === id);
    if (u && u.role !== 'system_admin') u.status = u.status === 'active' ? 'disabled' : 'active';
    localStorage.setItem(STORAGE_KEYS.STAFF, JSON.stringify(list));
    return u || null;
  },

  getGovSession() {
    const raw = localStorage.getItem(STORAGE_KEYS.GOV_SESSION);
    return raw ? JSON.parse(raw) : null;
  },

  setGovSession(s) {
    localStorage.setItem(STORAGE_KEYS.GOV_SESSION, JSON.stringify(s));
  },

  logoutGov() {
    localStorage.removeItem(STORAGE_KEYS.GOV_SESSION);
  },

  // ---------------------------------------------------------
  // مقترحات المواطنين
  // ---------------------------------------------------------
  getProposals() {
    this.init();
    return JSON.parse(localStorage.getItem(STORAGE_KEYS.PROPOSALS) || '[]');
  },

  createProposal(p) {
    const list = this.getProposals();
    const item = Object.assign({ id: 'PRP-' + String(list.length + 1).padStart(4, '0'), date: localDate(), citizenPhone: '', status: 'قيد الدراسة' }, p);
    list.unshift(item);
    localStorage.setItem(STORAGE_KEYS.PROPOSALS, JSON.stringify(list));
    return item;
  }
};

// Universal export & window attachment for seamless local & server execution
if (typeof window !== 'undefined') {
  window.AI_CATEGORIES = AI_CATEGORIES;
  window.OFFICIAL_STAFF_DATABASE = OFFICIAL_STAFF_DATABASE;
  window.DEFAULT_DEV_PROJECTS = DEFAULT_DEV_PROJECTS;
  window.DEFAULT_REPORTS = DEFAULT_REPORTS;
  window.CITY = CITY;
  window.esc = esc;
  window.Store = Store;
}
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { AI_CATEGORIES, OFFICIAL_STAFF_DATABASE, DEFAULT_DEV_PROJECTS, DEFAULT_REPORTS, Store };
}

Store.init();
