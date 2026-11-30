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

const STORAGE_KEYS = {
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
const DEFAULT_DEV_PROJECTS = [
  {
    id: 'PRJ-2026-01',
    title: 'مشروع إعادة تأهيل وتطوير حديقة وممشى الروضة الذكي',
    type: 'تطوير مساحات خضراء وبيئة حضرية',
    department: 'قسم الحدائق والتشجير والمساحات العامة',
    location: 'حي الروضة - التقاطع الشرقي',
    lat: 24.7190,
    lng: 46.6850,
    budget: '4,200,000 ريال',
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
    lat: 24.7110,
    lng: 46.6710,
    budget: '8,900,000 ريال',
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
    lat: 24.7350,
    lng: 46.6620,
    budget: '2,650,000 ريال',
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
    lat: 24.7145,
    lng: 46.6780,
    citizenName: 'أحمد بن عبد الله',
    citizenPhone: '0501234567',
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
    lat: 24.7310,
    lng: 46.6630,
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
    lat: 24.7860,
    lng: 46.6520,
    citizenName: 'أحمد بن عبد الله',
    citizenPhone: '0501234567',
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
    lat: 24.7230,
    lng: 46.7430,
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
    const combined = (imageNameOrData + ' ' + hintText).toLowerCase();
    
    for (const key of Object.keys(AI_CATEGORIES)) {
      const cat = AI_CATEGORIES[key];
      for (const kw of cat.keywords) {
        if (combined.includes(kw)) {
          const confidence = (92 + Math.random() * 7).toFixed(1) + '%';
          return {
            categoryKey: cat.id,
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
    const matched = staffList.find(s => 
      s.barcode.toUpperCase() === clean || 
      s.accessCode.toUpperCase() === clean ||
      (s.name && s.name.includes(clean))
    );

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

  createReport(data) {
    this.init();
    const reports = this.getReports();
    const newCount = reports.length + 1;
    const padded = String(newCount).padStart(5, '0');
    const newId = `SCE-2026-${padded}`;

    const now = new Date();
    const dateStr = now.toISOString().split('T')[0];
    const timeStr = now.toLocaleTimeString('ar-SA', { hour: '2-digit', minute: '2-digit' });

    const newReport = {
      id: newId,
      categoryKey: data.categoryKey || 'road_damage',
      category: data.category || 'أضرار الطرق والشوارع',
      title: data.title || `بلاغ ${data.category}`,
      description: data.description || 'تم الرصد والرفع المباشر عبر الكاميرا ونظام تحديد المواقع.',
      location: data.location || 'موقع محدد بدقة على خريطة المدينة',
      lat: data.lat || (24.7136 + (Math.random() - 0.5) * 0.04),
      lng: data.lng || (46.6753 + (Math.random() - 0.5) * 0.04),
      citizenName: data.citizenName || 'مواطن',
      citizenPhone: data.citizenPhone || '0501234567',
      date: dateStr,
      time: timeStr,
      status: 'submitted',
      statusArabic: 'تم إرسال البلاغ',
      department: data.department || 'قسم صيانة الطرق والجسور',
      aiConfidence: data.aiConfidence || '95.4%',
      aiDetectedFeature: data.aiDetectedFeature || 'تم التعرف الآلي عبر الكاميرا',
      photo: data.photo, // إلزامية
      completionPhoto: null, // اختيارية عند إكمال المعالجة
      timeline: [
        { step: 1, title: 'تم إرسال البلاغ', date: `${dateStr} ${timeStr}`, note: 'تم التقاط الصورة بالكاميرا وتحليلها آلياً بنجاح وتوليد الرقم المرجعي.', done: true, current: true },
        { step: 2, title: 'قيد المراجعة', date: '', note: 'فحص غرفة العمليات البلدية ومراجعة التوجيه الآلي.', done: false },
        { step: 3, title: 'قيد المعالجة', date: '', note: `مباشرة الفرقة الميدانية في (${data.department || 'القسم المختص'}).`, done: false },
        { step: 4, title: 'تمت معالجة المشكلة', date: '', note: 'إتمام المعالجة وفحص الجودة وإغلاق البلاغ.', done: false }
      ],
      internalNotes: []
    };

    reports.unshift(newReport);
    localStorage.setItem(STORAGE_KEYS.REPORTS, JSON.stringify(reports));
    return newReport;
  },

  updateReportStatus(reportId, newStatus, internalNote = '', staffName = 'موظف البلدية', completionPhoto = null) {
    this.init();
    const reports = this.getReports();
    const report = reports.find(r => r.id === reportId);
    if (!report) return null;

    const now = new Date();
    const timeStr = `${now.toISOString().split('T')[0]} ${now.toLocaleTimeString('ar-SA', { hour: '2-digit', minute: '2-digit' })}`;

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
  getCitizenSession() {
    const raw = localStorage.getItem(STORAGE_KEYS.CITIZEN_SESSION);
    return raw ? JSON.parse(raw) : { name: 'أحمد بن عبد الله', phone: '0501234567' };
  },

  setCitizenSession(c) {
    localStorage.setItem(STORAGE_KEYS.CITIZEN_SESSION, JSON.stringify(c));
  },

  getGovSession() {
    const raw = localStorage.getItem(STORAGE_KEYS.GOV_SESSION);
    return raw ? JSON.parse(raw) : OFFICIAL_STAFF_DATABASE[0];
  },

  setGovSession(s) {
    localStorage.setItem(STORAGE_KEYS.GOV_SESSION, JSON.stringify(s));
  },

  logoutGov() {
    localStorage.removeItem(STORAGE_KEYS.GOV_SESSION);
  }
};

// Universal export & window attachment for seamless local & server execution
if (typeof window !== 'undefined') {
  window.AI_CATEGORIES = AI_CATEGORIES;
  window.OFFICIAL_STAFF_DATABASE = OFFICIAL_STAFF_DATABASE;
  window.DEFAULT_DEV_PROJECTS = DEFAULT_DEV_PROJECTS;
  window.DEFAULT_REPORTS = DEFAULT_REPORTS;
  window.Store = Store;
}
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { AI_CATEGORIES, OFFICIAL_STAFF_DATABASE, DEFAULT_DEV_PROJECTS, DEFAULT_REPORTS, Store };
}

Store.init();
