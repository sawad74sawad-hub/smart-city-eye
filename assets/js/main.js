/**
 * Smart City Eye - عين المدينة الذكية
 * Main JavaScript Application
 * 
 * تم تنظيم الكود بدوال ومكونات واضحة وقابلة لإعادة الاستخدام،
 * ومتوافقة بنسبة 100% للتشغيل المباشر عبر المتصفح (file://) أو عبر أي خادم محلي (http://).
 */

(function () {
  'use strict';

  // =========================================================================
  // 1. إدارة شريط التنقل والقائمة المتجاوبة للهواتف (Navigation)
  // =========================================================================
  function initNavigation() {
    const navbar = document.querySelector('.navbar');
    const mobileToggleBtn = document.getElementById('mobileMenuToggle');
    const mobileDrawer = document.getElementById('mobileDrawer');
    const navLinks = document.querySelectorAll('.nav-link, .mobile-nav-link');

    // تأثير رفع شريط التنقل عند التمرير
    window.addEventListener('scroll', function () {
      if (window.scrollY > 20) {
        navbar && navbar.classList.add('scrolled');
      } else {
        navbar && navbar.classList.remove('scrolled');
      }
    }, { passive: true });

    // فتح وإغلاق القائمة في الهواتف
    if (mobileToggleBtn && mobileDrawer) {
      mobileToggleBtn.addEventListener('click', function (e) {
        e.stopPropagation();
        const isOpen = mobileDrawer.classList.toggle('active');
        mobileToggleBtn.setAttribute('aria-expanded', String(isOpen));

        // تغيير أيقونة الهامبرغر إلى زر إغلاق
        const icon = mobileToggleBtn.querySelector('svg');
        if (icon) {
          if (isOpen) {
            icon.innerHTML = '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />';
          } else {
            icon.innerHTML = '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6h16M4 12h16M4 18h16" />';
          }
        }
      });

      // إغلاق القائمة عند النقر خارجها
      document.addEventListener('click', function (e) {
        if (mobileDrawer.classList.contains('active') && !mobileDrawer.contains(e.target) && !mobileToggleBtn.contains(e.target)) {
          mobileDrawer.classList.remove('active');
          mobileToggleBtn.setAttribute('aria-expanded', 'false');
          const icon = mobileToggleBtn.querySelector('svg');
          if (icon) {
            icon.innerHTML = '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6h16M4 12h16M4 18h16" />';
          }
        }
      });
    }

    // التمرير السلس للروابط وتحديث الزر النشط
    navLinks.forEach(function (link) {
      link.addEventListener('click', function (e) {
        const targetId = link.getAttribute('href');
        if (targetId && targetId.startsWith('#')) {
          const targetEl = document.querySelector(targetId);
          if (targetEl) {
            e.preventDefault();
            targetEl.scrollIntoView({ behavior: 'smooth' });

            // تحديث الزر النشط
            navLinks.forEach(function (nl) { nl.classList.remove('active'); });
            link.classList.add('active');

            // إغلاق القائمة إذا كانت مفتوحة على الهاتف
            if (mobileDrawer && mobileDrawer.classList.contains('active')) {
              mobileDrawer.classList.remove('active');
              mobileToggleBtn && mobileToggleBtn.setAttribute('aria-expanded', 'false');
              const icon = mobileToggleBtn && mobileToggleBtn.querySelector('svg');
              if (icon) {
                icon.innerHTML = '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6h16M4 12h16M4 18h16" />';
              }
            }
          }
        }
      });
    });
  }

  // =========================================================================
  // 2. النوافذ التفاعلية ومحاكاة تجربة الاستخدام (Mock Actions)
  // =========================================================================
  function initMockActions() {
    const trackModal = document.getElementById('trackModal');
    const reportModal = document.getElementById('reportModal');
    const loginModal = document.getElementById('loginModal');

    const openTrackBtns = document.querySelectorAll('[data-action="open-track"]');
    const openReportBtns = document.querySelectorAll('[data-action="open-report"]');
    const openLoginBtns = document.querySelectorAll('[data-action="open-login"]');
    const closeBtns = document.querySelectorAll('[data-action="close-modal"]');
    const overlays = document.querySelectorAll('.modal-overlay');

    // فتح نافذة متابعة البلاغ
    openTrackBtns.forEach(function (btn) {
      btn.addEventListener('click', function (e) {
        e.preventDefault();
        openModal(trackModal);
      });
    });

    // فتح نافذة البلاغ الجديد
    openReportBtns.forEach(function (btn) {
      btn.addEventListener('click', function (e) {
        e.preventDefault();
        const category = btn.getAttribute('data-category');
        if (category && reportModal) {
          const categoryInput = reportModal.querySelector('#selectedCategoryText');
          if (categoryInput) {
            categoryInput.textContent = category;
          }
        }
        openModal(reportModal);
      });
    });

    // فتح نافذة الدخول الموحدة
    openLoginBtns.forEach(function (btn) {
      btn.addEventListener('click', function (e) {
        e.preventDefault();
        openModal(loginModal);
      });
    });

    // أزرار الإغلاق
    closeBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        closeAllModals();
      });
    });

    // إغلاق عند النقر على الخلفية المعتمة
    overlays.forEach(function (overlay) {
      overlay.addEventListener('click', function (e) {
        if (e.target === overlay) {
          closeAllModals();
        }
      });
    });

    // إغلاق عبر زر الهروب Escape
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        closeAllModals();
      }
    });

    // نموذج تجربة الاستعلام
    const trackForm = document.getElementById('trackDemoForm');
    const trackResult = document.getElementById('trackDemoResult');
    if (trackForm && trackResult) {
      trackForm.addEventListener('submit', function (e) {
        e.preventDefault();
        trackResult.style.display = 'block';
      });
    }
  }

  function openModal(modal) {
    if (!modal) return;
    modal.classList.add('active');
    document.body.style.overflow = 'hidden';
  }

  function closeAllModals() {
    document.querySelectorAll('.modal-overlay').forEach(function (modal) {
      modal.classList.remove('active');
    });
    document.body.style.overflow = '';
  }

  // =========================================================================
  // 3. تهيئة التطبيق عند اكتمال تحميل المستند
  // =========================================================================
  document.addEventListener('DOMContentLoaded', function () {
    initNavigation();
    initMockActions();
    console.log('Smart City Eye | عين المدينة الذكية: تم تحميل الواجهة بنجاح وبدون أي أخطاء.');
  });
})();
