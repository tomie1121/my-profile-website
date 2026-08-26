// --- GLOBAL FUNCTIONS ACCESSIBLE BY HTML ---

let isNavClicking = false;
let navClickTimeout = null;

// Allow manual user interaction (wheel/touch) to instantly unlock scrollspy
window.addEventListener('wheel', () => { isNavClicking = false; }, { passive: true });
window.addEventListener('touchmove', () => { isNavClicking = false; }, { passive: true });

window.switchPage = function (pageId) {
  // Lock scrollspy from overriding the nav highlight during smooth scroll animation
  isNavClicking = true;
  if (navClickTimeout) clearTimeout(navClickTimeout);

  // Set active class immediately to the clicked nav button
  document.querySelectorAll('.nav-pill-btn, .mobile-nav-btn').forEach((btn) => {
    if (btn.dataset.page === pageId) {
      btn.classList.add('active');
    } else {
      btn.classList.remove('active');
    }
  });

  let target = document.getElementById(`section-${pageId}`) || document.getElementById(pageId);
  if (pageId === 'home') {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  } else if (target) {
    const headerOffset = 75;
    const elementPosition = target.getBoundingClientRect().top;
    const offsetPosition = elementPosition + window.pageYOffset - headerOffset;
    window.scrollTo({
      top: offsetPosition,
      behavior: 'smooth'
    });
  }

  const mobileMenu = document.querySelector('.mobile-menu');
  if (mobileMenu) {
    mobileMenu.classList.remove('open');
  }

  // Release lock after smooth scroll animation completes (~1000ms)
  navClickTimeout = setTimeout(() => {
    isNavClicking = false;
  }, 1000);
};

window.copyToClipboard = function (id, text) {
  navigator.clipboard.writeText(text);
  const badgeBtn = document.getElementById(`copy-btn-${id}`);
  if (badgeBtn) {
    const origText = badgeBtn.innerHTML;
    badgeBtn.innerHTML = '✓ Copied!';
    badgeBtn.style.background = '#38bdf8';
    badgeBtn.style.color = '#ffffff';
    setTimeout(() => {
      badgeBtn.innerHTML = origText;
      badgeBtn.style.background = '';
      badgeBtn.style.color = '';
    }, 2500);
  }
};

window.openModal = function (title, catLabel, desc, client, date, tagsStr, imgUrl) {
  const modalOverlay = document.getElementById('project-modal');
  if (!modalOverlay) return;
  document.getElementById('modal-title').textContent = title;
  document.getElementById('modal-cat').textContent = catLabel;
  document.getElementById('modal-desc').textContent = desc;
  document.getElementById('modal-client').textContent = client;
  document.getElementById('modal-date').textContent = date;
  document.getElementById('modal-img').src = imgUrl;

  const tagsContainer = document.getElementById('modal-tags');
  tagsContainer.innerHTML = '';
  tagsStr.split(',').forEach((t) => {
    const span = document.createElement('span');
    span.className = 'badge';
    span.textContent = t.trim();
    tagsContainer.appendChild(span);
  });

  modalOverlay.classList.add('open');
};

window.filterCategory = function (catId) {
  const filterBtns = document.querySelectorAll('.filter-btn');
  filterBtns.forEach((b) => {
    if (b.dataset.cat === catId) {
      b.classList.add('active');
    } else {
      b.classList.remove('active');
    }
  });

  const projectCards = document.querySelectorAll('.gallery-card');
  const searchInput = document.getElementById('gallery-search');
  const query = searchInput ? searchInput.value.toLowerCase().trim() : '';

  projectCards.forEach((card) => {
    const cat = card.dataset.category;
    const title = card.dataset.title.toLowerCase();
    const tags = card.dataset.tags.toLowerCase();

    const matchesCat = catId === 'all' || cat === catId;
    const matchesSearch = !query || title.includes(query) || tags.includes(query);

    if (matchesCat && matchesSearch) {
      card.style.display = 'flex';
    } else {
      card.style.display = 'none';
    }
  });
};

document.addEventListener('DOMContentLoaded', () => {
  // Navigation button event listeners
  const navBtns = document.querySelectorAll('.nav-pill-btn, .mobile-nav-btn');
  const header = document.querySelector('header');
  const mobileMenu = document.querySelector('.mobile-menu');
  const mobileToggle = document.querySelector('.mobile-menu-toggle');

  navBtns.forEach((btn) => {
    btn.addEventListener('click', (e) => {
      const pageId = btn.dataset.page;
      if (pageId) {
        window.switchPage(pageId);
      }
    });
  });

  // Handle URL hash changes (#home, #gallery, etc.)
  function checkHash() {
    const hash = window.location.hash.replace('#', '');
    if (['home', 'gallery', 'achievements', 'contacts'].includes(hash)) {
      window.switchPage(hash);
    }
  }

  window.addEventListener('hashchange', checkHash);
  if (window.location.hash) {
    checkHash();
  }

  // Mobile menu toggle
  if (mobileToggle && mobileMenu) {
    mobileToggle.addEventListener('click', () => {
      mobileMenu.classList.toggle('open');
    });
  }

  // Header scroll shadow & Scrollspy active navigation tracking
  const sections = document.querySelectorAll('.page-section');

  function updateActiveNavOnScroll() {
    if (isNavClicking) return;

    const scrollY = window.scrollY;
    let currentSectionId = 'home';

    sections.forEach((section) => {
      const sectionTop = section.getBoundingClientRect().top + scrollY - 140;
      if (scrollY >= sectionTop) {
        currentSectionId = section.id.replace('section-', '');
      }
    });

    navBtns.forEach((btn) => {
      if (btn.dataset.page === currentSectionId) {
        btn.classList.add('active');
      } else {
        btn.classList.remove('active');
      }
    });
  }

  window.addEventListener('scroll', () => {
    if (window.scrollY > 20) {
      header.classList.add('scrolled');
    } else {
      header.classList.remove('scrolled');
    }
    updateActiveNavOnScroll();
  });

  // Run scrollspy check on initial load
  updateActiveNavOnScroll();

  // Music Player
  const audio = document.getElementById('bg-audio');
  const musicWidget = document.getElementById('music-widget');
  const playIcon = document.getElementById('play-icon');
  const pauseIcon = document.getElementById('pause-icon');
  const toast = document.getElementById('toast');
  let userManuallyPaused = false;

  function showToast(msg) {
    if (!toast) return;
    toast.textContent = msg;
    toast.classList.add('show');
    setTimeout(() => {
      toast.classList.remove('show');
    }, 2500);
  }

  function updatePlayState(isPlaying) {
    if (isPlaying) {
      playIcon.style.display = 'none';
      pauseIcon.style.display = 'block';
    } else {
      playIcon.style.display = 'block';
      pauseIcon.style.display = 'none';
    }
  }

  function togglePlay(e) {
    if (e && e.stopPropagation) {
      e.stopPropagation();
    }
    if (!audio) return;

    if (!audio.paused) {
      userManuallyPaused = true;
      audio.pause();
      updatePlayState(false);
      showToast('Paused');
    } else {
      userManuallyPaused = false;
      audio.muted = false;
      audio.play().then(() => {
        updatePlayState(true);
        showToast('Playing');
      }).catch((err) => {
        console.warn('Audio play error:', err);
      });
    }
  }

  window.togglePlay = togglePlay;

  if (musicWidget) {
    musicWidget.addEventListener('click', togglePlay);
  }

  if (audio) {
    audio.muted = false;
    audio.play().then(() => {
      updatePlayState(true);
    }).catch(() => {
      updatePlayState(false);
      const handleFirstGesture = (e) => {
        if (e && musicWidget && musicWidget.contains(e.target)) {
          return;
        }
        if (!userManuallyPaused && audio.paused) {
          audio.play().then(() => {
            updatePlayState(true);
          }).catch(() => { });
        }
      };
      window.addEventListener('click', handleFirstGesture, { once: true });
      window.addEventListener('touchstart', handleFirstGesture, { once: true });
      window.addEventListener('keydown', handleFirstGesture, { once: true });
    });
  }

  // Parallax mouse effect
  const bgImg = document.querySelector('.bg-cosmic-img');
  window.addEventListener('mousemove', (e) => {
    if (!bgImg) return;
    const x = (e.clientX / window.innerWidth - 0.5) * 40;
    const y = (e.clientY / window.innerHeight - 0.5) * 40;
    bgImg.style.transform = `translate(calc(-50% + ${x * 0.3}px), calc(-50% + ${y * 0.3}px))`;
  });

  // Gallery Search
  const searchInput = document.getElementById('gallery-search');
  if (searchInput) {
    searchInput.addEventListener('input', () => {
      const activeBtn = document.querySelector('.filter-btn.active');
      const cat = activeBtn ? activeBtn.dataset.cat : 'all';
      window.filterCategory(cat);
    });
  }

  // Modal Close Events
  const modalOverlay = document.getElementById('project-modal');
  const modalClose = document.getElementById('modal-close');

  if (modalClose) {
    modalClose.addEventListener('click', () => {
      modalOverlay.classList.remove('open');
    });
  }

  if (modalOverlay) {
    modalOverlay.addEventListener('click', (e) => {
      if (e.target === modalOverlay) modalOverlay.classList.remove('open');
    });
  }
});
