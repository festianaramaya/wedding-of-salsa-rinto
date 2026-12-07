// ==================== KONFIGURASI GOOGLE APPS SCRIPT ====================
const SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbzaKp9qd2UWhCTXOuAV03Hmxrjpa6LhCjr6e85JDEcdI3x0dq9ngMAenZaXLKbrY_yDng/exec';

// Inisialisasi Icon Lucide
if (typeof lucide !== 'undefined') {
  lucide.createIcons();
}

// Helper Notifikasi Toast (Mencegah error jika belum ada di HTML/JS)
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

// ==================== 3. BUKA UNDANGAN & MUSIK LATAR (START DETIK 61) ====================
const openBtn = document.getElementById('openInvitationBtn');
const scrollHint = document.getElementById('scrollHint');
const bgMusic = document.getElementById('bgMusic');
const musicToggleBtn = document.getElementById('musicToggleBtn');
const START_TIME = 61; // Mulai tepat di detik ke-61 (01:01)
let isPlaying = false;
let fadeInterval = null;
let isStarting = false;
let hasInitializedStart = false;

function fadeInAudio(audio, targetVolume = 0.9, duration = 1500) {
  if (!audio) return;
  clearInterval(fadeInterval);
  audio.volume = 0.1;
  const stepTime = 50;
  const steps = duration / stepTime;
  const volumeStep = (targetVolume - 0.1) / steps;

  fadeInterval = setInterval(() => {
    if (audio.volume + volumeStep < targetVolume) {
      audio.volume = Math.min(audio.volume + volumeStep, targetVolume);
    } else {
      audio.volume = targetVolume;
      clearInterval(fadeInterval);
    }
  }, stepTime);
}

function updateMusicIcon() {
  if (!musicToggleBtn) return;
  musicToggleBtn.innerHTML = `<i data-lucide="${isPlaying ? 'pause' : 'play'}" id="musicIcon"></i>`;
  if (typeof lucide !== 'undefined') {
    lucide.createIcons({ nodes: [musicToggleBtn] });
  }
}

// Paksa lompat ke START_TIME (61) hanya jika durasi valid atau sudah bisa di-seek
function applyStartTime() {
  if (!bgMusic) return;
  const durationValid = isNaN(bgMusic.duration) || bgMusic.duration === Infinity || bgMusic.duration > START_TIME;
  if (durationValid && Math.abs(bgMusic.currentTime - START_TIME) > 1.5) {
    try {
      bgMusic.currentTime = START_TIME;
    } catch (e) {
      // Abaikan jika stream belum siap, akan ditangani event 'playing'
    }
  }
}

function playFromStart() {
  if (!bgMusic || isPlaying || isStarting) return;
  isStarting = true;

  // Pastikan loop HTML tidak memutar ulang dari detik 0 saat lagu habis
  bgMusic.loop = false;

  if (!hasInitializedStart && bgMusic.readyState >= 1) {
    applyStartTime();
  }

  const playPromise = bgMusic.play();
  if (playPromise !== undefined) {
    playPromise.then(() => {
      isStarting = false;
      isPlaying = true;

      if (!hasInitializedStart) {
        applyStartTime();
        hasInitializedStart = true;
      }

      fadeInAudio(bgMusic, 0.9, 1500);
      updateMusicIcon();
      document.removeEventListener('click', handleFirstInteraction);
      document.removeEventListener('touchstart', handleFirstInteraction);
    }).catch(() => {
      isStarting = false;
      isPlaying = false;
      updateMusicIcon();
    });
  } else {
    isStarting = false;
  }
}

// Jaga-jaga jika browser mereset currentTime ke 0 tepat saat event 'playing' dimulai pertama kali
if (bgMusic) {
  bgMusic.addEventListener('playing', () => {
    if (bgMusic.currentTime < START_TIME - 1) {
      applyStartTime();
    }
  });

  // Ulangi dari detik ke-61 setiap kali lagu selesai
  bgMusic.addEventListener('ended', () => {
    bgMusic.currentTime = START_TIME;
    bgMusic.play().catch(() => {});
  });
}

// 1. Coba putar otomatis saat halaman selesai dimuat
window.addEventListener('load', () => {
  playFromStart();
});

// 2. Putar pada klik/sentuhan pertama di mana saja jika autoplay awal diblokir browser
function handleFirstInteraction(e) {
  if (e.target.closest('#musicToggleBtn')) return;
  if (!isPlaying) {
    playFromStart();
  }
}
document.addEventListener('click', handleFirstInteraction);
document.addEventListener('touchstart', handleFirstInteraction, { passive: true });

// 3. Tombol "Buka Undangan"
if (openBtn) {
  openBtn.addEventListener('click', () => {
    document.body.classList.remove('locked');
    openBtn.classList.add('hidden');
    if (scrollHint) scrollHint.classList.remove('hidden');

    playFromStart();

    setTimeout(() => {
      const contentSection = document.getElementById('invitationContent');
      if (contentSection) {
        contentSection.scrollIntoView({ behavior: 'smooth' });
      }
    }, 250);
  });
}

// 4. Tombol Play / Pause melayang di pojok kiri bawah
if (musicToggleBtn) {
  musicToggleBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    if (!bgMusic) return;

    if (isPlaying) {
      clearInterval(fadeInterval);
      bgMusic.pause();
      isPlaying = false;
      updateMusicIcon();
    } else {
      if (!hasInitializedStart || bgMusic.currentTime < START_TIME - 1) {
        applyStartTime();
        hasInitializedStart = true;
      }
      bgMusic.play().then(() => {
        isPlaying = true;
        bgMusic.volume = 0.9;
        updateMusicIcon();
      }).catch((err) => {
        console.error('Gagal memutar audio:', err);
      });
    }
  });
}

// 5. Otomatis jeda saat tab ditutup / layar HP dikunci
document.addEventListener('visibilitychange', () => {
  if (!bgMusic) return;
  if (document.hidden) {
    if (isPlaying) bgMusic.pause();
  } else {
    if (isPlaying) bgMusic.play().catch(() => {});
  }
});

// ==================== 4. TRANSISI VIDEO COVER KE FOTO BLUR SAAT SCROLL ====================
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
    const gCalUrl = 'https://calendar.google.com/calendar/render?action=TEMPLATE&text=Pernikahan+Rinto+%26+Salsa&dates=20261220T020000Z/20261220T150000Z&details=Kami+mengundang+Anda+untuk+hadir+di+acara+pernikahan+kami!&location=Gereja+GKPI+Simpang+Rimbo,+Jambi';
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
    const guests = document.getElementById('guestCount').value;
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
let selectedAccount = '1234567890';

function selectBank(accountNum, element) {
  selectedAccount = accountNum;
  document.querySelectorAll('.bank-card').forEach(card => card.classList.remove('active'));
  if (element) {
    element.classList.add('active');
    const radio = element.querySelector('input[type="radio"]');
    if (radio) radio.checked = true;
  }
}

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

const copyAccountBtn = document.getElementById('copyAccountBtn');
if (copyAccountBtn) {
  copyAccountBtn.addEventListener('click', () => {
    const activeCard = document.querySelector('.bank-card.active');
    const accountToCopy = activeCard?.querySelector('.account-num')?.innerText.trim() || selectedAccount;

    const handleCopySuccess = () => {
      showToast(`Nomor rekening ${accountToCopy} berhasil disalin!`);
      const originalText = copyAccountBtn.innerText;
      copyAccountBtn.innerText = `Tersalin: ${accountToCopy}`;
      setTimeout(() => {
        copyAccountBtn.innerText = originalText;
      }, 2000);
    };

    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(accountToCopy)
        .then(handleCopySuccess)
        .catch(() => {
          fallbackCopyText(accountToCopy);
          handleCopySuccess();
        });
    } else {
      fallbackCopyText(accountToCopy);
      handleCopySuccess();
    }
  });
}

const downloadPassBtn = document.getElementById('downloadPassBtn');
if (downloadPassBtn) {
  downloadPassBtn.addEventListener('click', () => {
    showToast('Silakan tangkap layar (screenshot) Kartu Masuk ini untuk disimpan.');
  });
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

function openVideoModal() {
  window.open('https://youtube.com', '_blank');
}

// ==================== 8. TOGGLE BAHASA (ID <-> EN) STABIL BOLAK-BALIK ====================
const langToggleBtn = document.getElementById('langToggleBtn');
const langText = document.getElementById('langText');
let currentLang = 'ID';
const originalIndonesianMap = new WeakMap();

const translations = [
  ['Doa dan restu Anda adalah hadiah terindah bagi kami. Namun, apabila Anda berkenan memberikan tanda kasih, silakan klik tombol di bawah ini.', 'Your love and blessings are the greatest gift. However, should you wish to honor us with a token of love, please click the button below.'],
  ['Doa dan restu Anda adalah hadiah terindah bagi kami. Namun, apabila Anda berkenan memberikan tanda kasih, kami menyediakan informasi rekening berikut.', 'Your love and blessings are the greatest gift. However, should you wish to honor us with a token of love, we provide our details below.'],
  ['Jika Anda ingin mengirimkan hadiah fisik, mohon konfirmasi terlebih dahulu dengan menghubungi kontak berikut', "If you'd like to send a physical gift, please let us know beforehand by reaching out to this contact"],
  ['Kehadiran dan doa restu Anda sangat berarti bagi kami', 'Your presence and prayers mean the world to us'],
  ['Ucapan dari Sahabat & Keluarga Terkasih', 'Wishes from Beloved Friends & Family'],
  ['Konfirmasi Kehadiran & Kirim Ucapan', 'Confirm RSVP & Send Wishes'],
  ['Konfirmasi Kehadiran & Ucapan', 'RSVP & Wishes'],
  ['perjalanan kita baru saja dimulai.”', "we're only getting started.”"],
  ['“Dua hati, satu cerita, dan', '“Two hearts, one story, and'],
  ['Gulir ke bawah untuk menjelajahi', 'Scroll to explore'],
  ['Ucapan Hangat & Doa Restu Anda', 'Your Warm Wishes & Prayers'],
  ['Setiap cinta memiliki awal...', 'Every love has a beginning...'],
  ['akan melangsungkan pernikahan', 'are getting married'],
  ['kami akan mengikat janji suci', "we're tying the knot"],
  ['dan Anda termasuk dalam', "and you're on the"],
  ['Maaf, Berhalangan Hadir', 'Regretfully Not Attend'],
  ['Dengan cinta & kehangatan', 'With love & warmth'],
  ['Hadir dengan Sukacita', 'Joyfully Attend'],
  ['Apakah Anda akan hadir?', 'Will you attend?'],
  ['Minggu, 20 Desember 2026', 'Sunday, December 20, 2026'],
  ['Rumah Mempelai Wanita', "The Bride's Residence"],
  ['Rumah Mempelai Pria', "The Groom's Residence"],
  ['Salin Nomor Rekening', 'Copy Account Number'],
  ['Tutup Tanda Kasih', 'Hide Gift Details'],
  ['Kirim Tanda Kasih', 'Send a Gift'],
  ['Kirim Hadiah Fisik', 'Send Physical Gift'],
  ['Hadiah Pernikahan', 'Wedding Gift'],
  ['Nama Lengkap Anda', 'Your Full Name'],
  ['Pemberkatan Nikah', 'Holy Matrimony'],
  ['Resepsi Pernikahan', 'Wedding Reception'],
  ['Mempelai Wanita', 'The Bride'],
  ['Mempelai Pria', 'The Groom'],
  ['Putra dari Bapak', 'The Son of Mr.'],
  ['Putri dari Bapak', 'The Daughter of Mr.'],
  ['Putri dari St.', 'The Daughter of St.'],
  ['SIMPAN TANGGAL', 'SAVE THE DATE'],
  ['Simpan Tanggal', 'Save the Date'],
  ['Buka Undangan', 'Open Invitation'],
  ['Jumlah Tamu', 'Number of Guests'],
  ['Tamu Undangan', 'Invited Guest'],
  ['Daftar Tamu', 'Guest List'],
  ['Upacara Adat', 'Cultural Ceremony'],
  ['Galeri Kami', 'Our Gallery'],
  ['Kisah Kami', 'Ours Became'],
  ['Masih Ragu', 'Still Deciding'],
  ['Kepada Yth.,', 'Dear,'],
  ['Lihat Peta', 'View Maps'],
  ['Selamanya', 'Forever'],
  ['Resepsi', 'Reception'],
  ['Sampul', 'Cover'],
  ['Acara', 'Events'],
  ['Galeri', 'Gallery'],
  ['1 Orang', '1 Guest'],
  ['2 Orang', '2 Guests'],
  ['3 Orang', '3 Guests'],
  ['4 Orang', '4 Guests'],
  ['& Ibu', '& Mrs.'],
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
      toggleGiftText.textContent = isOpen ? 'Tutup Tanda Kasih' : 'Kirim Tanda Kasih';
    }
  });
}

function copyDirectAccount(accountNum, btnElement) {
  const onSuccess = () => {
    showToast(`Nomor rekening ${accountNum} berhasil disalin!`);
    const originalHTML = btnElement.innerHTML;
    btnElement.innerText = 'Tersalin ✓';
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