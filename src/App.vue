<script setup>
import { computed, nextTick, onMounted, onUnmounted, ref } from 'vue'

const isOpening = ref(false)
const isDismissed = ref(false)
const isLetterModalOpen = ref(false)
const letterModalClose = ref(null)
const now = ref(Date.now())
const guestName = ref('')
const attendance = ref('')
const guestCount = ref(1)
const guestMessage = ref('')
const confirmation = ref('')
const submissionError = ref('')
const isSubmitting = ref(false)
const guestMessages = ref([])
const messagesLoading = ref(true)
const messagesError = ref('')
const scrollRevealEnabled = ref(false)
const backdropAudio = ref(null)
const isMusicPlaying = ref(false)
const audioError = ref('')
const trailerReady = ref(false)
const trailerError = ref(false)
const trailerVideoUrl = '/video/trailer.mp4'

const eventDate = new Date('2026-12-12T07:30:00+07:00')
const eventDateLabel = 'Sabtu, 12 Desember 2026'
const countdown = computed(() => {
  const difference = Math.max(0, eventDate.getTime() - now.value)
  const days = Math.floor(difference / 86400000)
  const hours = Math.floor((difference % 86400000) / 3600000)
  const minutes = Math.floor((difference % 3600000) / 60000)

  return [
    { value: String(days).padStart(2, '0'), label: 'Hari' },
    { value: String(hours).padStart(2, '0'), label: 'Jam' },
    { value: String(minutes).padStart(2, '0'), label: 'Menit' },
  ]
})

let clock
let openTimer
let revealObserver

onMounted(() => {
  clock = window.setInterval(() => {
    now.value = Date.now()
  }, 60000)
  loadGuestMessages()
})

onUnmounted(() => {
  window.clearInterval(clock)
  window.clearTimeout(openTimer)
  revealObserver?.disconnect()
})

function openInvitation() {
  if (isOpening.value) return

  isOpening.value = true
  audioError.value = ''
  backdropAudio.value?.play()
    .then(() => {
      isMusicPlaying.value = true
    })
    .catch(() => {
      audioError.value = 'Suara latar belum dapat diputar. Coba tekan tombol musik.'
    })
  openTimer = window.setTimeout(() => {
    isDismissed.value = true
    isLetterModalOpen.value = true
    nextTick(() => letterModalClose.value?.focus())
  }, 850)
}

function closeLetterModal() {
  isLetterModalOpen.value = false
  nextTick(enableScrollReveals)
}

function enableScrollReveals() {
  const elements = document.querySelectorAll('[data-reveal]')
  if (!('IntersectionObserver' in window)) {
    elements.forEach(element => element.classList.add('is-visible'))
    return
  }

  scrollRevealEnabled.value = true
  nextTick(() => {
    revealObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return
        entry.target.classList.add('is-visible')
        observer.unobserve(entry.target)
      })
    }, { threshold: 0.12, rootMargin: '0px 0px -36px 0px' })

    elements.forEach(element => revealObserver.observe(element))
  })
}

function toggleBackdrop() {
  const audio = backdropAudio.value
  if (!audio) return

  audioError.value = ''
  if (isMusicPlaying.value) {
    audio.pause()
    isMusicPlaying.value = false
    return
  }

  audio.play()
    .then(() => {
      isMusicPlaying.value = true
    })
    .catch(() => {
      audioError.value = 'Suara latar belum dapat diputar. Periksa file audio lalu coba lagi.'
    })
}

function handleAudioError() {
  audioError.value = 'File suara latar tidak dapat dimuat.'
}

function handleTrailerLoaded() {
  trailerReady.value = true
  trailerError.value = false
}

function handleTrailerError() {
  trailerReady.value = false
  trailerError.value = true
}

async function loadGuestMessages() {
  messagesLoading.value = true
  messagesError.value = ''

  try {
    const response = await fetch('/api/messages')
    if (!response.ok) {
      const result = await response.json().catch(() => null)
      throw new Error(typeof result?.error === 'string'
        ? result.error
        : `Messages API returned HTTP ${response.status}`)
    }

    const result = await response.json()
    if (!result.ok || !Array.isArray(result.messages)) {
      throw new Error('Messages API returned an invalid response')
    }

    guestMessages.value = result.messages
  } catch (error) {
    console.error('Gagal memuat pesan dan doa dari Google Sheets.', error)
    messagesError.value = error instanceof Error && error.message.includes('Google Apps Script')
      ? error.message
      : 'Pesan dan doa belum dapat dimuat. Silakan coba beberapa saat lagi.'
  } finally {
    messagesLoading.value = false
  }
}

async function submitRsvp() {
  if (isSubmitting.value) return

  const name = guestName.value.trim()
  isSubmitting.value = true
  confirmation.value = ''
  submissionError.value = ''

  const data = {
    name,
    attendance: attendance.value,
    guestCount: attendance.value === 'hadir' ? guestCount.value : 0,
    message: guestMessage.value.trim(),
  }

  try {
    const response = await fetch('/api/rsvp', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    })

    if (!response.ok) {
      const result = await response.json().catch(() => null)
      throw new Error(typeof result?.error === 'string'
        ? result.error
        : `RSVP API returned HTTP ${response.status}`)
    }

    const result = await response.json()
    if (!result.ok) {
      throw new Error('RSVP API did not confirm the submission')
    }

    confirmation.value = attendance.value === 'hadir'
      ? `Terima kasih, ${name}! Konfirmasi kehadiran (${guestCount.value} orang) berhasil dikirim.`
      : `Terima kasih, ${name}. Konfirmasi berhalangan berhasil dikirim.`
    await loadGuestMessages()
  } catch (error) {
    console.error('Gagal mengirim konfirmasi RSVP ke Google Apps Script.', error)
    submissionError.value = error instanceof Error && error.message.includes('Google Apps Script')
      ? error.message
      : 'Konfirmasi belum berhasil dikirim. Periksa koneksi lalu coba lagi.'
  } finally {
    isSubmitting.value = false
  }
}
</script>

<template>
  <main :class="{ 'scroll-reveal-enabled': scrollRevealEnabled }">
    <audio
      ref="backdropAudio"
      src="/sounds/forest-ambience.wav"
      loop
      preload="auto"
      @error="handleAudioError"
    ></audio>
    <section
      class="invitation-page"
      :class="{ 'is-revealed': isDismissed }"
      :aria-hidden="!isDismissed || isLetterModalOpen"
      :inert="isLetterModalOpen"
    >
      <header class="site-header container" data-reveal="down">
        <a class="brand" href="#beranda" aria-label="PG-TKIT Luqmanul Hakim Insan Madani">
          <img class="brand-mark" src="/image/lhim-logo-transparent.png" alt="" />
          <span class="brand-copy">
            <strong>PG-TKIT</strong>
            <span>Luqmanul Hakim<br />Insan Madani</span>
          </span>
        </a>
        <nav class="site-nav" aria-label="Navigasi undangan">
          <a href="#beranda">Beranda</a>
          <a href="#informasi-acara">Informasi Acara</a>
          <a href="#trailer">Trailer</a>
          <a href="#konfirmasi">Konfirmasi</a>
          <a href="#pesan-doa">Pesan &amp; Doa</a>
        </nav>
        <a class="header-cta" href="#konfirmasi">Simpan tanggal <span aria-hidden="true">↗</span></a>
      </header>

      <section id="beranda" class="hero container">
        <div class="hero-copy text-center" data-reveal="left">
          <span class="eyebrow"><span class="eyebrow-dot"></span> Assembly · Harmoni untuk Ibu Pertiwi</span>
          <h1>Nada untuk<br /><span>Ibu Pertiwi</span></h1>
          <p class="hero-intro">
            Mari menikmati harmoni dan penampilan istimewa anak-anak dalam perayaan
            yang mengangkat semangat cinta tanah air.
          </p>
          <!-- <div class="hero-event">
            <span class="event-icon" aria-hidden="true">✳</span>
            <div>
              <span class="event-kicker">TEMA ASSEMBLY</span>
              <strong>PG-TKIT Luqmanul Hakim Insan Madani</strong>
            </div>
          </div>
          <div class="hero-actions">
            <a class="button button-primary" href="#acara">Lihat detail acara <span aria-hidden="true">↓</span></a>
            <span class="hero-note">Kehadiran Ayah &amp; Bunda berarti bagi kami.</span>
          </div> -->
        </div>

        <div class="hero-art" data-reveal="right" role="img" aria-label="Ilustrasi hutan hijau dengan pepohonan yang bergerak lembut">
          <div class="hero-scene" aria-hidden="true">
            <div class="sun-glow"></div>
            <span class="floating-shape shape-star">✳</span>
            <span class="floating-shape shape-sparkle">✦</span>
            <span class="floating-shape shape-leaf">🍃</span>
            <span class="floating-shape shape-cloud">☁</span>
            <div class="hill hill-back"></div>
            <div class="hill hill-front"></div>
            <div class="forest-path"></div>
            <div class="forest-tree forest-tree-left"></div>
            <div class="forest-tree forest-tree-center"></div>
            <div class="forest-tree forest-tree-right"></div>
            <span class="art-flower flower-one">🌿</span>
            <span class="art-flower flower-two">🍄</span>
            <span class="art-flower flower-three">🍃</span>
            <span class="art-flower flower-four">🌱</span>
          </div>
          <div class="art-caption">
            <span class="caption-icon" aria-hidden="true">🌿</span>
            <span><strong>Harmoni Alam,</strong><br />Semangat Ibu Pertiwi</span>
          </div>
        </div>
      </section>

      <section id="informasi-acara" class="details-wrap container" data-reveal="left" aria-label="Informasi acara">
        <div class="details-panel">
          <article class="detail-item detail-date">
            <span class="detail-label">TANGGAL</span>
            <time class="detail-date-lockup" datetime="2026-12-12" :aria-label="eventDateLabel">
              <span class="detail-date-copy" aria-hidden="true">Sabtu<br />Desember 2026</span>
              <span class="detail-day" aria-hidden="true">12</span>
            </time>
          </article>
          <article class="detail-item detail-time">
            <span class="detail-label">WAKTU</span>
            <time class="detail-time-value" datetime="07:30">07.30</time>
            <span class="detail-secondary">WIB · SELESAI</span>
          </article>
          <article class="detail-item detail-place">
            <span class="detail-label">LOKASI</span>
            <strong class="detail-place-value"><i class="fa-map-marker-alt"></i> Balatkop Jabar</strong>
          </article>
        </div>
        <aside class="countdown-panel" aria-label="Hitung mundur menuju acara">
          <div class="countdown-heading"><span aria-hidden="true">⏳</span> Menuju hari seru</div>
          <div class="countdown-units">
            <div v-for="unit in countdown" :key="unit.label" class="countdown-unit">
              <strong>{{ unit.value }}</strong><span>{{ unit.label }}</span>
            </div>
          </div>
        </aside>
        <div class="location-card">
          <div class="location-card-heading">
            <span class="location-kicker">LOKASI ACARA</span>
            <h2>Balatkop Jabar</h2>
            <p>Temukan lokasi acara dan rencanakan perjalanan Ayah &amp; Bunda.</p>
            <a
              class="location-directions"
              href="https://maps.app.goo.gl/HaQW7cn8HgKocDiAA"
              target="_blank"
              rel="noopener noreferrer"
            >
              Buka petunjuk arah <span aria-hidden="true">↗</span>
            </a>
          </div>
          <div class="location-map">
            <iframe
              title="Peta lokasi Balatkop Jabar"
              src="https://www.google.com/maps?q=-6.9378939,107.6857952&z=16&output=embed"
              loading="lazy"
              referrerpolicy="no-referrer-when-downgrade"
              allowfullscreen
            ></iframe>
          </div>
        </div>
      </section>

      <section id="trailer" class="trailer-section container" data-reveal="right">
        <div class="section-heading">
          <span class="section-kicker">CERITA DI BALIK ACARA</span>
          <h2>Cuplikan <span>Nada untuk Ibu Pertiwi</span></h2>
          <p>Lihat cuplikan persiapan menuju perayaan yang penuh harmoni.</p>
        </div>
        <div class="trailer-card">
          <div class="trailer-player">
            <video
              v-show="trailerReady"
              class="trailer-video"
              controls
              playsinline
              preload="metadata"
              @loadeddata="handleTrailerLoaded"
              @error="handleTrailerError"
            >
              <source :src="trailerVideoUrl" type="video/mp4" />
              Browser Anda tidak mendukung pemutaran video.
            </video>
            <div v-if="!trailerReady" class="trailer-placeholder" role="status">
              <span class="trailer-play-mark" aria-hidden="true">{{ trailerError ? '!' : '▶' }}</span>
              <strong>{{ trailerError ? 'Trailer belum dapat dimuat' : 'Trailer segera hadir' }}</strong>
              <p>
                {{ trailerError
                  ? 'Periksa file video di public/video/trailer.mp4.'
                  : 'Video akan diputar di sini setelah tersedia.' }}
              </p>
            </div>
          </div>
        </div>
      </section>

      <section id="konfirmasi" class="rsvp-section container" data-reveal="left">
        <div class="rsvp-decoration" aria-hidden="true"><span>✿</span><span>✦</span><span>✿</span></div>
        <div class="rsvp-copy">
          <span class="rsvp-kicker">SABTU, 12 DESEMBER 2026</span>
          <h2>Merayakan harmoni<br />untuk Ibu Pertiwi</h2>
          <p>Kehadiran Ayah &amp; Bunda akan menambah semarak perayaan bersama.</p>
        </div>
        <form class="rsvp-form" @submit.prevent="submitRsvp">
          <label for="guest-name">Nama orang tua</label>
          <input id="guest-name" v-model="guestName" class="form-control" type="text" placeholder="Tulis nama Ayah / Bunda" maxlength="100" required />
          <fieldset>
            <legend>Insyaallah kami akan</legend>
            <div class="attendance-options">
              <label class="attendance-option">
                <input v-model="attendance" type="radio" name="attendance" value="hadir" required />
                <span>Hadir <span aria-hidden="true">☺</span></span>
              </label>
              <label class="attendance-option">
                <input v-model="attendance" type="radio" name="attendance" value="belum" />
                <span>Berhalangan <span aria-hidden="true">♡</span></span>
              </label>
            </div>
          </fieldset>
          <label v-if="attendance === 'hadir'" for="guest-count">Jumlah keluarga yang hadir</label>
          <select v-if="attendance === 'hadir'" id="guest-count" v-model.number="guestCount" class="form-select">
            <option :value="1">1 orang</option>
            <option :value="2">2 orang</option>
            <option :value="3">3 orang</option>
            <option :value="4">4 orang atau lebih</option>
          </select>
          <label for="guest-message">Pesan dan Doa Ayah Bunda</label>
          <textarea
            id="guest-message"
            v-model="guestMessage"
            class="form-control message-input"
            maxlength="500"
            rows="4"
            placeholder="Tuliskan pesan dan doa untuk acara kita dan anak-anak."
          ></textarea>
          <p class="message-help-note">Pesan maksimal 500 karakter. Nama dan pesan akan terlihat oleh pengunjung undangan.</p>
          <button class="button button-primary rsvp-submit" type="submit" :disabled="isSubmitting">
            {{ isSubmitting ? 'Mengirim...' : 'Kirim konfirmasi' }}
            <span aria-hidden="true">{{ isSubmitting ? '…' : '→' }}</span>
          </button>
          <p v-if="confirmation" class="confirmation-message" role="status">{{ confirmation }}</p>
          <p v-else-if="submissionError" class="submission-error" role="alert">{{ submissionError }}</p>
          <p v-else class="form-note">Konfirmasi kehadiran akan direkap oleh sekolah.</p>
        </form>
      </section>

      <section id="pesan-doa" class="messages-section container" data-reveal="right" aria-labelledby="messages-title">
        <div class="messages-panel">
          <div class="messages-heading">
            <span class="messages-kicker">DARI AYAH &amp; BUNDA</span>
            <h2 id="messages-title">Pesan dan <span>Doa</span></h2>
            <p>Harapan dan doa hangat dari keluarga untuk anak-anak dan acara kita.</p>
          </div>
          <p v-if="messagesLoading" class="messages-feedback" role="status">Memuat pesan dan doa...</p>
          <p v-else-if="messagesError" class="messages-feedback messages-error" role="alert">{{ messagesError }}</p>
          <p v-else-if="guestMessages.length === 0" class="messages-feedback messages-empty">
            Belum ada pesan. Jadilah yang pertama menyampaikan doa dan dukungan.
          </p>
          <div v-else class="messages-grid">
            <article v-for="(entry, index) in guestMessages" :key="`${entry.name}-${index}`" class="message-card">
              <span class="message-quote" aria-hidden="true">“</span>
              <p>{{ entry.message }}</p>
              <strong>{{ entry.name }}</strong>
              <span class="message-signoff">Ayah &amp; Bunda</span>
            </article>
          </div>
        </div>
      </section>

      <footer class="site-footer container" data-reveal="up">
        <a class="brand footer-brand" href="#beranda" aria-label="Kembali ke atas">
          <img class="brand-mark" src="/image/lhim-logo-transparent.png" alt="" />
          <span class="brand-copy"><strong>PG-TKIT</strong><span>Luqmanul Hakim<br />Insan Madani</span></span>
        </a>
        <p>Dengan hormat,<br /><strong>PG-TKIT Luqmanul Hakim Insan Madani</strong></p>
        <a class="back-top" href="#beranda" aria-label="Kembali ke atas">↑</a>
      </footer>
    </section>

    <div v-if="isDismissed" class="music-widget">
      <button
        class="music-control"
        type="button"
        :aria-label="isMusicPlaying ? 'Matikan musik' : 'Nyalakan musik'"
        :aria-pressed="isMusicPlaying"
        @click="toggleBackdrop"
      >
        <span class="music-icon" aria-hidden="true">{{ isMusicPlaying ? '♫' : '♪' }}</span>
        {{ isMusicPlaying ? 'Matikan Musik' : 'Putar Musik' }}
      </button>
      <span v-if="audioError" class="music-error" role="status">{{ audioError }}</span>
    </div>

    <Transition name="gate">
      <section v-if="!isDismissed" class="welcome-screen" :class="{ 'welcome-screen-opening': isOpening }">
        <div class="welcome-decoration welcome-decoration-top" aria-hidden="true">♫</div>
        <div class="welcome-decoration welcome-decoration-side" aria-hidden="true">🍃</div>
        <div class="welcome-forest" aria-hidden="true">
          <span class="welcome-tree welcome-tree-left"></span>
          <span class="welcome-tree welcome-tree-middle"></span>
          <span class="welcome-tree welcome-tree-right"></span>
          <span class="welcome-tree welcome-tree-edge"></span>
        </div>
        <div class="welcome-content">
          <div class="welcome-school"><img class="brand-mark" src="/image/lhim-logo-transparent.png" alt="" /><span>PG-TKIT LUQMANUL HAKIM<br />INSAN MADANI</span></div>
          <span class="welcome-sparkle sparkle-left" aria-hidden="true">♫</span>
          <div class="envelope-scene" aria-hidden="true">
            <div class="envelope">
              <div class="envelope-back"></div>
              <div class="envelope-letter">
                <span>UNDANGAN</span>
                <strong>Kepada Yth. <br> Ayah/Bunda & Tamu Undangan</strong>
                <!-- <span class="letter-flower">✿</span> -->
              </div>
              <div class="envelope-flap"></div>
              <div class="envelope-front"></div>
              <span class="envelope-seal">✿</span>
            </div>
            <span class="envelope-flower flower-a" aria-hidden="true">🌼</span>
            <span class="envelope-flower flower-b" aria-hidden="true">🌱</span>
          </div>
          <span class="welcome-sparkle sparkle-right" aria-hidden="true">♪</span>
          <p class="welcome-kicker">UNDANGAN ASSEMBLY UNTUK <br> AYAH, BUNDA &amp; TAMU UNDANGAN</p>
          <!-- <span class="welcome-flag" aria-hidden="true"><span></span><span></span></span> -->
          <!-- <h1>Nada untuk<br /><span>Ibu Pertiwi</span></h1> -->
          <!-- <p class="welcome-message">Harmoni suara dan semangat cinta tanah air dalam satu perayaan.</p> -->
          <div class="welcome-event">
            <!-- <span>Sabtu, 12 Desember 2026</span> -->
            <!-- <span>Balatkop Jabar</span> -->
          </div>
          <button class="button button-primary welcome-button" type="button" :disabled="isOpening" @click="openInvitation">
            {{ isOpening ? 'Membuka undangan...' : 'Buka undangan' }}
            <span aria-hidden="true">{{ isOpening ? '✦' : '→' }}</span>
          </button>
          <span class="welcome-hint">Ketuk untuk membuka undangan</span>
        </div>
      </section>
    </Transition>

    <Transition name="letter-modal">
      <div
        v-if="isLetterModalOpen"
        class="letter-modal-overlay"
        role="presentation"
        @click.self="closeLetterModal"
        @keydown.esc.window="closeLetterModal"
      >
        <section
          class="letter-modal"
          role="dialog"
          aria-modal="true"
          aria-labelledby="letter-modal-title"
        >
          <button
            ref="letterModalClose"
            class="letter-modal-close"
            type="button"
            aria-label="Tutup surat undangan"
            @click="closeLetterModal"
          >×</button>
          <div class="letter-modal-brand">
            <img src="/image/lhim-logo-transparent.png" alt="" />
            <span>PG-TKIT LUQMANUL HAKIM<br />INSAN MADANI</span>
          </div>
          <p class="letter-modal-greeting">Yth. Ayah &amp; Bunda<br />Tamu Undangan<br />di Tempat</p>
          <p class="letter-modal-salam">Assalamualaikum Warahmatullah Wabarakatuh.</p>
          <p class="letter-modal-copy">
            Dengan segala kerendahan hati, kami mengundang Ayah &amp; Bunda untuk menghadiri acara Assembly PGTKIT Lukmanul Hakim Insan Madani dengan tema:
          </p>
          <div class="letter-modal-theme">
            <!-- <span>ASSEMBLY</span> -->
            <h2 id="letter-modal-title">“Nada untuk Ibu Pertiwi”</h2>
          </div>
          <div class="letter-modal-details">
            <div><span>TANGGAL</span><strong>{{ eventDateLabel }}</strong></div>
            <div><span>WAKTU</span><strong>07.30 WIB – selesai</strong></div>
            <div><span>TEMPAT</span><strong>Balatkop Jabar</strong></div>
          </div>
          <p class="letter-modal-copy">
            Kehadiran Ayah &amp; Bunda menjadi kebahagiaan dan dukungan berharga bagi anak-anak.
          </p>
          <p class="letter-modal-closing">
            Wassalamualaikum Warahmatullah Wabarakatuh<br />
            Hormat kami,<br />
            <strong>PG-TKIT Luqmanul Hakim Insan Madani</strong>
          </p>
          <button class="button button-primary letter-modal-action" type="button" @click="closeLetterModal">
            Lanjut melihat undangan <span aria-hidden="true">→</span>
          </button>
        </section>
      </div>
    </Transition>
  </main>
</template>
