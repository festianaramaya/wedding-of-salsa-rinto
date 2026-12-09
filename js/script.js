// ==================== KONFIGURASI GOOGLE APPS SCRIPT ====================
const SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbzaKp9qd2UWhCTXOuAV03Hmxrjpa6LhCjr6e85JDEcdI3x0dq9ngMAenZaXLKbrY_yDng/exec';

// Inisialisasi Icon Lucide
if (typeof lucide !== 'undefined') {
  lucide.createIcons();
}

// Helper Notifikasi Toast
function showToast(message) {
  let toast = document.getElementById('customToast');
  if (!toast) {
    toast = document.createElement('div');
    toast.id = 'customToast';
    Object.assign(toast.style, {
      position: 'fixed',
      bottom: '80px',
      left: '50%',
      transform: 'translateX(-50%)',
      background: 'rgba(25, 25, 25, 0.92)',
      color: '#fff',
      padding: '10px 18px',
      borderRadius: '50px',
      fontSize: '0.82rem',
      zIndex: '9999',
      opacity: '0',
      transition: 'opacity 0.3s ease',
      pointerEvents: 'none',
      textAlign: 'center',
      maxWidth: '88vw'
    });
    document.body.appendChild(toast);
  }
  toast.textContent = message;
  toast.style.opacity = '1';
  clearTimeout(toast._hideTimer);
  toast._hideTimer = setTimeout(() => {
    toast.style.opacity = '0';
  }, 2600);
}

// ==================== 1. MENU DRAWER & NAVIGASI ====================
const navDrawer = document.getElementById('navDrawer');
const menuToggleBtn = document.getElementById('menuToggleBtn');

function toggleDrawer() {
  if (navDrawer) {
    navDrawer.classList.toggle('open');
  }
}

if (menuToggleBtn) {
  menuToggleBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    toggleDrawer();
  });
}

document.addEventListener('click', (e) => {
  if (navDrawer && navDrawer.classList.contains('open')) {
    if (!navDrawer.contains(e.target) && menuToggleBtn && !menuToggleBtn.contains(e.target)) {
      navDrawer.classList.remove('open');
    }
  }
});

// ==================== 2. NAMA TAMU DARI PARAMETER URL ====================
const urlParams = new URLSearchParams(window.location.search);
const guestParam = urlParams.get('to');

if (guestParam) {
  const coverName = document.getElementById('guestNameCover');
  const rsvpName = document.getElementById('rsvpName');
  if (coverName) coverName.textContent = guestParam;
  if (rsvpName) rsvpName.value = guestParam;
  document.querySelectorAll('.guest-name-display').forEach(el => {
    el.textContent = guestParam;
  });
}

// ==================== 3. BUKA UNDANGAN & MUSIK LATAR (MOBILE FRIENDLY, START DETIK 61) ====================
const openBtn = document.getElementById('openInvitationBtn');
const scrollHint = document.getElementById('scrollHint');
const bgMusic = document.getElementById('bgMusic');
const musicToggleBtn = document.getElementById('musicToggleBtn');
const START_TIME = 61; // Mulai tepat di detik ke-61 (01:01)
let isPlaying = false;
let hasSeekedInitial = false;

function updateMusicIcon() {
  if (!musicToggleBtn) return;
  musicToggleBtn.innerHTML = `<i data-lucide="${isPlaying ? 'pause' : 'play'}" id="musicIcon"></i>`;
  if (typeof lucide !== 'undefined') {
    lucide.createIcons({ nodes: [musicToggleBtn] });
  }
}

function seekToStartTime() {
  if (!bgMusic) return;
  try {
    if (Math.abs(bgMusic.currentTime - START_TIME) > 1.5) {
      bgMusic.currentTime = START_TIME;
    }
    hasSeekedInitial = true;
  } catch (e) {
    // Akan dicoba ulang saat event 'playing' / 'canplay'
  }
}

// Fungsi sinkron khusus mobile agar tidak diblokir Safari iOS & Chrome Android
function triggerMobileAudio() {
  if (!bgMusic || isPlaying) return;

  bgMusic.loop = false;
  bgMusic.muted = false;
  bgMusic.volume = 0.9;

  if (!hasSeekedInitial && bgMusic.readyState >= 1) {
    seekToStartTime();
  }

  const playPromise = bgMusic.play();
  if (playPromise !== undefined) {
    playPromise.then(() => {
      isPlaying = true;
      if (!hasSeekedInitial) {
        seekToStartTime();
      }
      updateMusicIcon();
    }).catch(() => {
      isPlaying = false;
      updateMusicIcon();
    });
  }
}

if (bgMusic) {
  bgMusic.addEventListener('loadedmetadata', () => {
    if (!hasSeekedInitial && bgMusic.duration > START_TIME) {
      seekToStartTime();
    }
  });

  // Pastikan jika browser mereset ke detik 0 saat mulai playing, langsung lompat ke detik 61
  bgMusic.addEventListener('playing', () => {
    if (bgMusic.currentTime < START_TIME - 1) {
      seekToStartTime();
    }
  });

  // Ulangi dari detik 61 setiap kali lagu selesai
  bgMusic.addEventListener('ended', () => {
    bgMusic.currentTime = START_TIME;
    bgMusic.play().catch(() => {});
  });
}

// 1. Tombol "Buka Undangan"
if (openBtn) {
  openBtn.addEventListener('click', () => {
    document.body.classList.remove('locked');
    openBtn.classList.add('hidden');
    if (scrollHint) scrollHint.classList.remove('hidden');

    triggerMobileAudio();

    setTimeout(() => {
      const contentSection = document.getElementById('invitationContent');
      if (contentSection) {
        contentSection.scrollIntoView({ behavior: 'smooth' });
      }
    }, 250);
  });
}

// 2. Sentuhan/klik pertama di mana saja jika pengguna menekan luar tombol Buka Undangan
document.addEventListener('click', (e) => {
  if (e.target.closest('#musicToggleBtn') || e.target.closest('#openInvitationBtn')) return;
  if (!isPlaying) {
    triggerMobileAudio();
  }
});

// 3. Tombol Play / Pause melayang di pojok kiri bawah
if (musicToggleBtn) {
  musicToggleBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    if (!bgMusic) return;

    if (isPlaying) {
      bgMusic.pause();
      isPlaying = false;
      updateMusicIcon();
    } else {
      bgMusic.muted = false;
      bgMusic.volume = 0.9;
      if (!hasSeekedInitial || bgMusic.currentTime < START_TIME - 1) {
        seekToStartTime();
      }
      bgMusic.play().then(() => {
        isPlaying = true;
        updateMusicIcon();
      }).catch(() => {
        showToast('Ketuk sekali lagi untuk memutar musik');
      });
    }
  });
}

// 4. Jeda otomatis saat tab ditutup / layar HP dikunci
document.addEventListener('visibilitychange', () => {
  if (!bgMusic) return;
  if (document.hidden) {
    if (isPlaying) bgMusic.pause();
  } else {
    if (isPlaying) bgMusic.play().catch(() => {});
  }
});

// ==================== 4. TRANSISI VIDEO COVER KE BLUR SAAT SCROLL ====================
const bgVideo = document.getElementById('bgVideo');
const bgSlideshow = document.getElementById('bgSlideshow');

if (bgVideo) {
  bgVideo.muted = true;
  bgVideo.loop = true;
  bgVideo.play().catch(() => {});

  bgVideo.addEventListener('pause', () => {
    bgVideo.play().catch(() => {});
  });
}

window.addEventListener('scroll', () => {
  if (bgSlideshow) {
    if (window.scrollY > 40) {
      bgSlideshow.classList.add('scrolled');
    } else {
      bgSlideshow.classList.remove('scrolled');
    }
  }

  if (bgVideo && bgVideo.paused) {
    bgVideo.play().catch(() => {});
  }
}, { passive: true });

// ==================== 5. HITUNG MUNDUR (20 DESEMBER 2026) ====================
const targetDate = new Date('December 20, 2026 09:00:00').getTime();

function updateCountdown() {
  const daysEl = document.getElementById('days');
  if (!daysEl) return;

  const now = new Date().getTime();
  const distance = targetDate - now;

  if (distance < 0) {
    daysEl.textContent = '00';
    document.getElementById('hours').textContent = '00';
    document.getElementById('mins').textContent = '00';
    document.getElementById('secs').textContent = '00';
    return;
  }

  const days = Math.floor(distance / (1000 * 60 * 60 * 24));
  const hours = Math.floor((distance % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
  const mins = Math.floor((distance % (1000 * 60 * 60)) / (1000 * 60));
  const secs = Math.floor((distance % (1000 * 60)) / 1000);

  daysEl.textContent = String(days).padStart(2, '0');
  document.getElementById('hours').textContent = String(hours).padStart(2, '0');
  document.getElementById('mins').textContent = String(mins).padStart(2, '0');
  document.getElementById('secs').textContent = String(secs).padStart(2, '0');
}

setInterval(updateCountdown, 1000);
updateCountdown();

const saveDateBtn = document.getElementById('saveDateBtn');
if (saveDateBtn) {
  saveDateBtn.addEventListener('click', () => {
    const gCalUrl = 'https://calendar.google.com/calendar/render?action=TEMPLATE&text=Pernikahan+Rinto+%26+Salsa&dates=20261220T020000Z/20261220T150000Z&details=Kami+mengundang+Anda+untuk+hadir+di+acara+pernikahan+kami!&location=Jl.+Mawar+1+No+2+Desa+Jatipasar,+Trowulan,+Mojokerto';
    window.open(gCalUrl, '_blank');
  });
}

// ==================== 6. KONFIRMASI RSVP & UCAPAN REAL-TIME (GOOGLE SHEETS) ====================
const rsvpForm = document.getElementById('rsvpForm');
const rsvpMessage = document.getElementById('rsvpMessage');
const charCount = document.getElementById('charCount');
const attendAllCheck = document.getElementById('attendAllCheck');
const eventChecks = document.querySelectorAll('.event-check');
const wishesList = document.getElementById('wishesList');

if (rsvpMessage && charCount) {
  rsvpMessage.addEventListener('input', () => {
    charCount.textContent = `${rsvpMessage.value.length}/500`;
  });
}

if (attendAllCheck) {
  attendAllCheck.addEventListener('change', (e) => {
    eventChecks.forEach(cb => cb.checked = e.target.checked);
  });
}

eventChecks.forEach(cb => {
  cb.addEventListener('change', () => {
    const allChecked = Array.from(eventChecks).every(item => item.checked);
    if (attendAllCheck) attendAllCheck.checked = allChecked;
  });
});

async function loadWishes() {
  if (!SCRIPT_URL || !wishesList) return;

  try {
    const response = await fetch(SCRIPT_URL);
    const data = await response.json();

    if (Array.isArray(data) && data.length > 0) {
      wishesList.innerHTML = '';
      data.forEach(item => {
        const wishDiv = document.createElement('div');
        wishDiv.className = 'wish-item';
        wishDiv.innerHTML = `
          <div class="wish-header">
            <strong>${escapeHTML(String(item.nama))}</strong>
            <span>${escapeHTML(String(item.waktu))}</span>
          </div>
          <p>[${escapeHTML(String(item.kehadiran))}] ${escapeHTML(String(item.ucapan))}</p>
        `;
        wishesList.appendChild(wishDiv);
      });
    }
  } catch (error) {
    console.error('Gagal memuat ucapan:', error);
  }
}

loadWishes();
setInterval(loadWishes, 15000);

if (rsvpForm) {
  rsvpForm.addEventListener('submit', async (e) => {
    e.preventDefault();

    const submitBtn = rsvpForm.querySelector('button[type="submit"]');
    const originalBtnText = submitBtn.textContent;
    submitBtn.disabled = true;
    submitBtn.textContent = 'Mengirim...';

    const name = document.getElementById('rsvpName').value.trim();
    const attendance = document.querySelector('input[name="attendance"]:checked').value;
    const guestSelect = document.getElementById('guestCount');
    const guests = guestSelect ? guestSelect.value : '1';
    const message = rsvpMessage.value.trim();

    let selectedEvents = [];
    if (attendAllCheck && attendAllCheck.checked) {
      selectedEvents.push('Hadir Semua');
    } else {
      eventChecks.forEach(cb => {
        if (cb.checked) selectedEvents.push(cb.value);
      });
    }
    const eventsText = selectedEvents.length > 0 ? selectedEvents.join(', ') : '-';

    const passGuestCount = document.getElementById('passGuestCount');
    if (passGuestCount) passGuestCount.textContent = guests;

    const payload = {
      nama: name,
      kehadiran: attendance,
      acara: eventsText,
      jumlah: `${guests} Orang`,
      ucapan: message
    };

    try {
      await fetch(SCRIPT_URL, {
        method: 'POST',
        mode: 'no-cors',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      const newWish = document.createElement('div');
      newWish.className = 'wish-item';
      newWish.innerHTML = `
        <div class="wish-header">
          <strong>${escapeHTML(name)}</strong>
          <span>Baru saja</span>
        </div>
        <p>[${escapeHTML(attendance)}] ${escapeHTML(message)}</p>
      `;
      if (wishesList) wishesList.prepend(newWish);

      rsvpMessage.value = '';
      if (charCount) charCount.textContent = '0/500';
      showToast('Terima kasih! Konfirmasi kehadiran & ucapan Anda telah tersimpan.');
    } catch (error) {
      showToast('Terjadi kesalahan saat mengirim. Silakan coba lagi.');
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = originalBtnText;
    }
  });
}

function escapeHTML(str) {
  return str.replace(/[&<>'"]/g, tag => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;'
  }[tag]));
}

// ==================== 7. SALIN NOMOR REKENING & GALERI ====================
function fallbackCopyText(text) {
  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.style.position = 'fixed';
  textarea.style.opacity = '0';
  document.body.appendChild(textarea);
  textarea.select();
  textarea.setSelectionRange(0, 99999);
  document.execCommand('copy');
  document.body.removeChild(textarea);
}

function openLightbox(src) {
  const modal = document.getElementById('lightboxModal');
  const img = document.getElementById('lightboxImg');
  if (modal && img) {
    img.src = src;
    modal.classList.add('show');
  }
}

function closeLightbox() {
  const modal = document.getElementById('lightboxModal');
  if (modal) modal.classList.remove('show');
}

// ==================== 8. TOGGLE BAHASA (ID <-> EN) LENGKAP ====================
const langToggleBtn = document.getElementById('langToggleBtn');
const langText = document.getElementById('langText');
let currentLang = 'ID';
const originalIndonesianMap = new WeakMap();

const translations = [
  ['Sebuah Awal yang Tak Terduga', 'An Unexpected Beginning'],
  ['Awal Sebuah Kedekatan', 'The Start of Closeness'],
  ['Memilih untuk Bersama', 'Choosing to Be Together'],
  ['Kisah Kami Selamanya', 'Our Story Forever'],
  ['“Dari sekian banyak waktu yang terus berjalan, hari ini adalah detik yang paling kami nantikan untuk memulai selamanya bersama.”', '“Out of all the time that keeps moving forward, today is the moment we have awaited the most to begin our forever together.”'],
  ['"Kehadiran serta doa restu Anda merupakan kado terindah dalam memulai lembaran baru kami. Namun, apabila memberi merupakan ungkapan tanda kasih, Anda dapat mengirimkannya melalui tautan di bawah ini."', '"Your presence and blessings are the greatest gift as we begin our new chapter. However, should you wish to give a token of love, you may send it through the details below."'],
  ['"Merupakan suatu kebahagiaan bagi kami apabila Anda berkenan hadir dan memberikan doa restu di hari istimewa ini."', '"It would be our greatest joy if you could attend and bestow your prayers and blessings on this special day."'],
  ['Dengan keyakinan yang telah tumbuh, kami memutuskan untuk melangkah menuju masa depan yang sama. Disaksikan keluarga besar dalam suasana haru dan penuh kebahagiaan, menjadi awal dari perjalanan baru yang ingin kami lalui bersama', 'With the certainty that has grown between us, we decided to step forward into a shared future. Witnessed by our beloved families in an atmosphere of emotion and joy, marking the beginning of a new journey we wish to walk together.'],
  ['Di antara banyak hal yang belum pasti, kami memilih untuk saling meyakinkan dan menetapkan hati. Bukan sekadar tentang bersama, tetapi tentang dua orang yang bersedia saling menjaga dan memperjuangkan.', 'Amidst many uncertainties, we chose to reassure one another and set our hearts. It is not merely about being together, but about two people willing to protect and fight for each other.'],
  ['Berada di tempat kerja yang sama memberi kami kesempatan untuk saling mengenal lebih dekat. Dari, hal-hal sederhana, perlahan tumbuh rasa nyaman yang menjadi awal dari cerita kami.', 'Being in the same workplace gave us the chance to get to know each other more closely. From simple moments, a sense of comfort slowly grew, becoming the start of our story.'],
  ['Berawal dari sebuah ketidaksengajaan, kami dipertemukan tanpa pernah tahu ke mana pertemuan ini akan membawa kami. Siapa sangka, seseorang yang awalnya hanya hadir sebagai kebetulan kelak menjadi bagian penting dalam hidup kami.', 'It began with an unexpected encounter; we were brought together without knowing where it would lead us. Who would have thought that someone who first appeared by chance would become such an essential part of our lives.'],
  ['“Dan segala sesuatu Kami jadikan berpasang-pasangan, supaya kamu mengingat kebesaran Allah.”', '“And of all things We created two mates; perhaps you will remember the greatness of Allah.”'],
  ['Jika Anda ingin mengirimkan hadiah fisik, mohon konfirmasi terlebih dahulu dengan menghubungi kontak berikut', "If you'd like to send a physical gift, please let us know beforehand by reaching out to this contact"],
  ['Dua hati, satu tujuan, dan sebuah janji', 'Two hearts, one purpose, and a promise'],
  ['untuk berjalan bersama selamanya.', 'to walk together forever.'],
  ['Ucapan dari Sahabat & Keluarga Terkasih', 'Wishes from Beloved Friends & Family'],
  ['Konfirmasi Kehadiran & Kirim Ucapan', 'Confirm RSVP & Send Wishes'],
  ['Konfirmasi Kehadiran & Ucapan', 'RSVP & Wishes'],
  ['Gulir ke bawah untuk menjelajahi', 'Scroll to explore'],
  ['Ucapan Hangat & Doa Restu Anda', 'Your Warm Wishes & Prayers'],
  ['Setiap cinta memiliki awal...', 'Every love has a beginning...'],
  ['Sebuah Awal yang Tak Terduga (2023)', 'An Unexpected Beginning (2023)'],
  ['Awal Sebuah Kedekatan (2024)', 'The Start of Closeness (2024)'],
  ['Memilih untuk Bersama (2025)', 'Choosing to Be Together (2025)'],
  ['Kisah Kami Selamanya (2026)', 'Our Story Forever (2026)'],
  ['Kisah kami Selamanya', 'Our Story Forever'],
  ['Cerita dalam bingkai', 'Stories in Frames'],
  ['Konfirmasi & Ucapan', 'RSVP & Wishes'],
  ['Maaf, Berhalangan Hadir', 'Regretfully Not Attend'],
  ['Hadir dengan Sukacita', 'Joyfully Attend'],
  ['Apakah Anda akan hadir?', 'Will you attend?'],
  ['Nama Lengkap Anda', 'Your Full Name'],
  ['Tamu Undangan', 'Invited Guest'],
  ['Minggu, 20 Desember 2026', 'Sunday, December 20, 2026'],
  ['Rumah Mempelai Wanita', "The Bride's Residence"],
  ['Rumah Mempelai Pria', "The Groom's Residence"],
  ['Putra dari Alm. Bapak', 'The Son of the Late Mr.'],
  ['Putri dari Bapak', 'The Daughter of Mr.'],
  ['Putra dari Bapak', 'The Son of Mr.'],
  ['Mempelai Wanita', 'The Bride'],
  ['Mempelai Pria', 'The Groom'],
  ['& Ibu', '& Mrs.'],
  ['Tutup Tanda Kasih', 'Hide Gift Details'],
  ['Kirim Tanda Kasih', 'Send a Gift'],
  ['Kirim Hadiah Fisik', 'Send Physical Gift'],
  ['Hadiah Pernikahan', 'Wedding Gift'],
  ['Simpan Tanggal', 'Save the Date'],
  ['Buka Undangan', 'Open Invitation'],
  ['Lihat Peta', 'View Maps'],
  ['Resepsi', 'Reception'],
  ['Sampul', 'Cover'],
  ['Acara', 'Events'],
  ['Galeri', 'Gallery'],
  ['Salin', 'Copy'],
  ['Hai,', 'Hi,'],
  ['hari', 'days'],
  ['jam', 'hours'],
  ['menit', 'mins'],
  ['detik', 'secs']
];

function applyLanguage(targetLang) {
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, null, false);
  const textNodes = [];
  let currentNode;
  while ((currentNode = walker.nextNode())) {
    if (currentNode.parentElement && !['SCRIPT', 'STYLE'].includes(currentNode.parentElement.tagName)) {
      textNodes.push(currentNode);
    }
  }

  textNodes.forEach(node => {
    if (!originalIndonesianMap.has(node)) {
      originalIndonesianMap.set(node, node.nodeValue);
    }

    const originalText = originalIndonesianMap.get(node);

    if (targetLang === 'ID') {
      node.nodeValue = originalText;
      return;
    }

    const normalized = originalText.replace(/\s+/g, ' ').trim();
    if (!normalized) return;

    let translated = normalized;
    for (const [idText, enText] of translations) {
      if (translated.includes(idText)) {
        translated = translated.replace(idText, enText);
      }
    }

    if (translated !== normalized) {
      const leadingSpace = originalText.match(/^\s*/)[0];
      const trailingSpace = originalText.match(/\s*$/)[0];
      node.nodeValue = leadingSpace + translated + trailingSpace;
    }
  });

  const giftWrapper = document.getElementById('giftContentWrapper');
  const giftBtnText = document.getElementById('toggleGiftText');
  if (giftWrapper && giftBtnText) {
    const isGiftOpen = giftWrapper.classList.contains('open');
    if (targetLang === 'EN') {
      giftBtnText.textContent = isGiftOpen ? 'Hide Gift Details' : 'Send a Gift';
    } else {
      giftBtnText.textContent = isGiftOpen ? 'Tutup Tanda Kasih' : 'Kirim Tanda Kasih';
    }
  }

  const rsvpNameInput = document.getElementById('rsvpName');
  if (rsvpNameInput && !guestParam) {
    rsvpNameInput.value = targetLang === 'EN' ? 'Invited Guest' : 'Tamu Undangan';
  }

  if (rsvpMessage) {
    rsvpMessage.placeholder = targetLang === 'EN'
      ? 'Write your prayers and kind words here...'
      : 'Tuliskan doa dan kata-kata indah Anda di sini...';
  }
}

if (langToggleBtn) {
  langToggleBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    currentLang = currentLang === 'ID' ? 'EN' : 'ID';
    if (langText) langText.textContent = currentLang;
    applyLanguage(currentLang);
    showToast(currentLang === 'EN' ? 'Language switched to English' : 'Bahasa diubah ke Bahasa Indonesia');
  });
}

// ==================== 9. GALLERY TOP CAROUSEL (NEXT / PREV / SWIPE) ====================
const carouselTrack = document.getElementById('carouselTrack');
const prevSlideBtn = document.getElementById('prevSlideBtn');
const nextSlideBtn = document.getElementById('nextSlideBtn');
const carouselDotsContainer = document.getElementById('carouselDots');

if (carouselTrack && carouselDotsContainer) {
  const carouselImages = carouselTrack.querySelectorAll('img');
  let slideIndex = 0;

  carouselImages.forEach((_, idx) => {
    const dot = document.createElement('button');
    dot.type = 'button';
    dot.className = idx === 0 ? 'carousel-dot active' : 'carousel-dot';
    dot.addEventListener('click', () => goToGallerySlide(idx));
    carouselDotsContainer.appendChild(dot);
  });

  const dots = carouselDotsContainer.querySelectorAll('.carousel-dot');

  function goToGallerySlide(index) {
    if (index < 0) {
      slideIndex = carouselImages.length - 1;
    } else if (index >= carouselImages.length) {
      slideIndex = 0;
    } else {
      slideIndex = index;
    }
    carouselTrack.style.transform = `translateX(-${slideIndex * 100}%)`;
    dots.forEach((d, i) => d.classList.toggle('active', i === slideIndex));
  }

  if (prevSlideBtn) prevSlideBtn.addEventListener('click', () => goToGallerySlide(slideIndex - 1));
  if (nextSlideBtn) nextSlideBtn.addEventListener('click', () => goToGallerySlide(slideIndex + 1));

  let touchStartX = 0;
  carouselTrack.addEventListener('touchstart', (e) => {
    touchStartX = e.changedTouches[0].screenX;
  }, { passive: true });

  carouselTrack.addEventListener('touchend', (e) => {
    const touchEndX = e.changedTouches[0].screenX;
    if (touchStartX - touchEndX > 40) goToGallerySlide(slideIndex + 1);
    if (touchEndX - touchStartX > 40) goToGallerySlide(slideIndex - 1);
  }, { passive: true });

  setInterval(() => goToGallerySlide(slideIndex + 1), 4500);
}

// ==================== 10. ANIMASI SEMUA KATA & KALIMAT DARI BAWAH KE ATAS ====================
(function initAllTextRise() {
  const textSelectors = [
    '.cover-top p',
    '.cover-bottom > *',
    '.card-overlay-text h2',
    '.card-overlay-text p',
    '.card-overlay-text h3',
    '.profile-card .role-label',
    '.profile-card .script-name',
    '.profile-card .full-name',
    '.profile-card .parents-name',
    '.profile-card .ig-badge',
    '#events .section-icon',
    '#events .tracking-title',
    '#events .date-subtitle',
    '#events #saveDateBtn',
    '#events .time-box',
    '#events .event-block > *',
    '#gallery .section-icon',
    '#gallery .script-section-title',
    '.story-timeline .story-item h4',
    '.story-timeline .story-item p',
    'section .section-icon',
    'section .small-muted',
    'section .script-section-title',
    '#rsvp .form-group',
    '#rsvp button[type="submit"]',
    '.wishes-container h3',
    '.wish-card',
    '#gift #toggleGiftBtn',
    '.footer-overlay > *'
  ];

  document.querySelectorAll('section, footer').forEach(section => {
    const items = section.querySelectorAll(textSelectors.join(', '));
    items.forEach((el, index) => {
      if (el.closest('#giftContentWrapper')) return;

      el.classList.add('text-rise');
      el.style.transitionDelay = `${Math.min(index * 0.09, 0.72)}s`;
    });
  });

  const textObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('rise-active');
      } else {
        entry.target.classList.remove('rise-active');
      }
    });
  }, {
    threshold: 0.08,
    rootMargin: '0px 0px -20px 0px'
  });

  document.querySelectorAll('.text-rise').forEach(el => textObserver.observe(el));

  setTimeout(() => {
    document.querySelectorAll('#cover .text-rise').forEach(el => {
      el.classList.add('rise-active');
    });
  }, 150);
})();

// ==================== 11. TOGGLE HADIAH PERNIKAHAN (HIDE / SHOW) ====================
const toggleGiftBtn = document.getElementById('toggleGiftBtn');
const toggleGiftText = document.getElementById('toggleGiftText');
const giftContentWrapper = document.getElementById('giftContentWrapper');

if (toggleGiftBtn && giftContentWrapper) {
  giftContentWrapper.querySelectorAll('.reveal-up').forEach(el => {
    el.classList.remove('reveal-up');
  });

  toggleGiftBtn.addEventListener('click', () => {
    const isOpen = giftContentWrapper.classList.toggle('open');
    if (toggleGiftText) {
      if (currentLang === 'EN') {
        toggleGiftText.textContent = isOpen ? 'Hide Gift Details' : 'Send a Gift';
      } else {
        toggleGiftText.textContent = isOpen ? 'Tutup Tanda Kasih' : 'Kirim Tanda Kasih';
      }
    }
  });
}

function copyDirectAccount(accountNum, btnElement) {
  const onSuccess = () => {
    showToast(currentLang === 'EN'
      ? `Account number ${accountNum} copied!`
      : `Nomor rekening ${accountNum} berhasil disalin!`);
    const originalHTML = btnElement.innerHTML;
    btnElement.innerText = currentLang === 'EN' ? 'Copied ✓' : 'Tersalin ✓';
    setTimeout(() => {
      btnElement.innerHTML = originalHTML;
      if (typeof lucide !== 'undefined') lucide.createIcons();
    }, 2000);
  };

  if (navigator.clipboard && window.isSecureContext) {
    navigator.clipboard.writeText(accountNum)
      .then(onSuccess)
      .catch(() => {
        fallbackCopyText(accountNum);
        onSuccess();
      });
  } else {
    fallbackCopyText(accountNum);
    onSuccess();
  }
}

// ==================== 12. TOMBOL SCROLL KE ATAS (BACK TO TOP) ====================
const scrollTopBtn = document.getElementById('scrollTopBtn');

if (scrollTopBtn) {
  if (typeof lucide !== 'undefined') {
    lucide.createIcons({ nodes: [scrollTopBtn] });
  }

  const toggleScrollTopBtn = () => {
    const currentScroll = window.scrollY || document.documentElement.scrollTop || document.body.scrollTop || 0;
    if (currentScroll > 150) {
      scrollTopBtn.classList.add('show');
    } else {
      scrollTopBtn.classList.remove('show');
    }
  };

  window.addEventListener('scroll', toggleScrollTopBtn, { passive: true });
  toggleScrollTopBtn();

  scrollTopBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    window.scrollTo({ top: 0, behavior: 'smooth' });
    document.documentElement.scrollTo({ top: 0, behavior: 'smooth' });
  });
}