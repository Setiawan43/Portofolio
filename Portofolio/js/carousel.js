// js/carousel.js
const track = document.getElementById('track');
const prevBtn = document.getElementById('prevBtn');
const nextBtn = document.getElementById('nextBtn');
const carousel = document.getElementById('carousel');

// duplicate content untuk membuat loop seamless
track.innerHTML += track.innerHTML;

let scrollPos = 0;
let speed = 0.7;          // kecepatan conveyor (px per frame) - ubah jika mau lebih cepat/lebih lambat
let rafId = null;        // requestAnimationFrame id untuk auto
let manualRaf = null;    // rAF id untuk animasi manual
let resumeTimeout = null; // timeout untuk resume auto setelah manual

// hitung jarak geser 1 slide (width + margin)
function getStep() {
  const slide = track.querySelector('.carousel-slide');
  if (!slide) return 0;
  const style = window.getComputedStyle(slide);
  const mLeft  = parseFloat(style.marginLeft)  || 0;
  const mRight = parseFloat(style.marginRight) || 0;
  return slide.offsetWidth + mLeft + mRight;
}

// normalisasi scrollPos supaya berada dalam rentang [0 .. -half)
function normalizeScroll() {
  const half = track.scrollWidth / 2;
  if (scrollPos <= -half) {
    scrollPos += half;
  } else if (scrollPos > 0) {
    scrollPos -= half;
  }
}

// terapkan transform berdasarkan scrollPos
function applyTransform() {
  track.style.transform = `translateX(${scrollPos}px)`;
}

/* ---------- AUTO (conveyor) ---------- */
function animateCarousel() {
  scrollPos -= speed;
  normalizeScroll();
  applyTransform();
  rafId = requestAnimationFrame(animateCarousel);
}

function startAuto() {
  if (!rafId) rafId = requestAnimationFrame(animateCarousel);
}

function stopAuto() {
  if (rafId) {
    cancelAnimationFrame(rafId);
    rafId = null;
  }
}

/* ---------- ACTIVE (fokus slide tengah) ---------- */
function setActiveSlide() {
  const slides = document.querySelectorAll('.carousel-slide');
  slides.forEach(s => s.classList.remove('active'));

  const containerRect = carousel.getBoundingClientRect();
  const containerCenter = containerRect.left + containerRect.width / 2;
  let closest = null;
  let minDist = Infinity;

  slides.forEach(slide => {
    const slideRect = slide.getBoundingClientRect();
    const slideCenter = slideRect.left + slideRect.width / 2;
    const dist = Math.abs(containerCenter - slideCenter);

    if (dist < minDist) {
      minDist = dist;
      closest = slide;
    }
  });

  if (closest) {
    closest.classList.add('active');
  }
}

const slides = document.querySelectorAll('.carousel-slide');
slides.forEach(slide => {
  slide.addEventListener('mouseenter', () => {
    stopAuto();
    slides.forEach(s => s.classList.remove('active'));
    slide.classList.add('active'); // fokus ke gambar yang di-hover
  });

  slide.addEventListener('mouseleave', () => {
    slides.forEach(s => s.classList.remove('active'));
    setActiveSlide(); // kembali ke tengah
  });
});

/* ---------- ANIMASI MANUAL (geser 1 slide) ---------- */
function animateTo(target, duration = 300) {
  return new Promise(resolve => {
    if (manualRaf) cancelAnimationFrame(manualRaf);

    const start = scrollPos;
    const change = target - start;
    const t0 = performance.now();

    function step(now) {
      const elapsed = now - t0;
      const t = Math.min(elapsed / duration, 1);
      // easeInOutQuad
      const eased = (t < 0.5) ? (2 * t * t) : (-1 + (4 - 2 * t) * t);

      scrollPos = start + change * eased;
      normalizeScroll(); // menjaga continuity saat animasi
      applyTransform();

      if (t < 1) {
        manualRaf = requestAnimationFrame(step);
      } else {
        manualRaf = null;
        normalizeScroll();
        applyTransform();
        resolve();
      }
    }

    manualRaf = requestAnimationFrame(step);
  });
}

async function moveManual(direction) {
  // direction: -1 untuk next (geser ke kiri), +1 untuk prev (geser ke kanan)
  stopAuto();
  if (manualRaf) cancelAnimationFrame(manualRaf);

  const step = getStep();
  const target = scrollPos + direction * step;
  await animateTo(target, 300);
  setActiveSlide();
  scheduleAutoResume();
}

/* ---------- UTILITY resume auto ---------- */
function scheduleAutoResume() {
  if (resumeTimeout) clearTimeout(resumeTimeout);
  resumeTimeout = setTimeout(() => {
    // hapus kelas active saat resume supaya conveyor normal kembali
    document.querySelectorAll('.carousel-slide.active').forEach(s => s.classList.remove('active'));
    startAuto();
  }, 2500); // resume setelah 2.5 detik tidak ada interaksi
}

/* ---------- PERILAKU INTERAKSI ---------- */
// saat user menyentuh tombol => beri fokus pada gambar tengah langsung (intent)
function startManualIntent() {
  stopAuto();
  setActiveSlide();
  if (resumeTimeout) clearTimeout(resumeTimeout);
}

// events tombol (desktop/mobile)
nextBtn.addEventListener('mousedown', startManualIntent);
prevBtn.addEventListener('mousedown', startManualIntent);
nextBtn.addEventListener('touchstart', startManualIntent, { passive: true });
prevBtn.addEventListener('touchstart', startManualIntent, { passive: true });

nextBtn.addEventListener('click', () => moveManual(-1)); // next -> geser ke kiri
prevBtn.addEventListener('click', () => moveManual(1));  // prev -> geser ke kanan

// hover pada carousel: pause & fokus tengah
carousel.addEventListener('mouseenter', (e) => {
  if (!e.target.classList.contains('carousel-slide')) {
    // jika hover di container tapi bukan gambar → fokus ke tengah
    stopAuto();
    setActiveSlide();
  }
});

carousel.addEventListener('mouseleave', () => {
  // hapus fokus sementara
  document.querySelectorAll('.carousel-slide.active').forEach(s => s.classList.remove('active'));

  // atur delay sebelum conveyor jalan lagi
  if (resumeTimeout) clearTimeout(resumeTimeout);
  resumeTimeout = setTimeout(() => {
    speed = 0.7; // ubah kecepatan saat jalan lagi (misalnya lebih cepat dari normal)
    startAuto();
  }, 400); // jeda 1 detik sebelum jalan lagi
});

// ketika mouse masuk, pastikan conveyor berhenti dan speed balik normal
carousel.addEventListener('mouseenter', () => {
  stopAuto();
  speed = 0.7; // speed normal saat hover/pause (buat jaga-jaga kalau manual)
  setActiveSlide();
});


/* ---------- INIT ---------- */
applyTransform();
startAuto();
