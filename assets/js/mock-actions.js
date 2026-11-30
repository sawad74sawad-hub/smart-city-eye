/**
 * Smart City Eye - عين المدينة الذكية
 * UI Action Handlers & Prototype Modals (Frontend Foundation)
 */

export function initMockActions() {
  // Modal Elements
  const trackModal = document.getElementById('trackModal');
  const reportModal = document.getElementById('reportModal');
  const loginModal = document.getElementById('loginModal');

  // Trigger Buttons
  const openTrackBtns = document.querySelectorAll('[data-action="open-track"]');
  const openReportBtns = document.querySelectorAll('[data-action="open-report"]');
  const openLoginBtns = document.querySelectorAll('[data-action="open-login"]');
  const closeBtns = document.querySelectorAll('[data-action="close-modal"]');
  const overlays = document.querySelectorAll('.modal-overlay');

  // Open Tracking Modal
  openTrackBtns.forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      openModal(trackModal);
    });
  });

  // Open Report Modal
  openReportBtns.forEach(btn => {
    btn.addEventListener('click', (e) => {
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

  // Open Login Modal
  openLoginBtns.forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      openModal(loginModal);
    });
  });

  // Close buttons
  closeBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      closeAllModals();
    });
  });

  // Close on backdrop click
  overlays.forEach(overlay => {
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) {
        closeAllModals();
      }
    });
  });

  // Close on Escape key
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeAllModals();
    }
  });

  // Track Demo Query Handler
  const trackForm = document.getElementById('trackDemoForm');
  const trackResult = document.getElementById('trackDemoResult');
  if (trackForm && trackResult) {
    trackForm.addEventListener('submit', (e) => {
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
  document.querySelectorAll('.modal-overlay').forEach(modal => {
    modal.classList.remove('active');
  });
  document.body.style.overflow = '';
}
