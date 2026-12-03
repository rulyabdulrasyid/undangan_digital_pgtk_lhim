<script setup>
import { computed, onMounted, onUnmounted, ref } from 'vue'

const isOpening = ref(false)
const isDismissed = ref(false)
const now = ref(Date.now())
const guestName = ref('')
const attendance = ref('')
const guestCount = ref(1)
const confirmation = ref('')
const submissionError = ref('')
const isSubmitting = ref(false)
const backdropAudio = ref(null)
const isMusicPlaying = ref(false)
const audioError = ref('')
const trailerReady = ref(false)
const trailerError = ref(false)
const trailerVideoUrl = '/video/trailer.mp4'

const eventDate = new Date('2026-12-17T07:30:00+07:00')
const eventDateLabel = 'Kamis, 17 Desember 2026'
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

const agenda = [
  { icon: '🎭', title: 'Penampilan', detail: 'Anak-anak', color: 'peach' },
  { icon: '🏆', title: 'Apresiasi', detail: 'Prestasi', color: 'butter' },
  { icon: '🫶', title: 'Sesi Bersama', detail: 'Orang Tua', color: 'mint' },
  { icon: '🎁', title: 'Penutup &', detail: 'Pembagian Hadiah', color: 'lilac' },
]

let clock
let openTimer

onMounted(() => {
  clock = window.setInterval(() => {
    now.value = Date.now()
  }, 60000)
})

onUnmounted(() => {
  window.clearInterval(clock)
  window.clearTimeout(openTimer)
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
  }, 850)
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
  }

  try {
    const response = await fetch('/api/rsvp', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    })

    if (!response.ok) {
      throw new Error(`RSVP API returned HTTP ${response.status}`)
    }

    const result = await response.json()
    if (!result.ok) {
      throw new Error('RSVP API did not confirm the submission')
    }

    confirmation.value = attendance.value === 'hadir'
      ? `Terima kasih, ${name}! Konfirmasi kehadiran (${guestCount.value} orang) berhasil dikirim.`
      : `Terima kasih, ${name}. Konfirmasi berhalangan berhasil dikirim.`
  } catch (error) {
    console.error('Gagal mengirim konfirmasi RSVP ke Google Apps Script.', error)
    submissionError.value = 'Konfirmasi belum berhasil dikirim. Periksa koneksi lalu coba lagi.'
  } finally {
    isSubmitting.value = false
  }
}
</script>

<template>
  <main>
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
      :aria-hidden="!isDismissed"
    >
      <header class="site-header container">
        <a class="brand" href="#beranda" aria-label="PG-TKIT Luqmanul Hakim Insan Madani">
          <img class="brand-mark" src="/image/lhim-logo-transparent.png" alt="" />
          <span class="brand-copy">
            <strong>PG-TKIT</strong>
            <span>Luqmanul Hakim<br />Insan Madani</span>
          </span>
        </a>
        <nav class="site-nav" aria-label="Navigasi undangan">
          <a href="#beranda">Beranda</a>
          <a href="#acara">Rangkaian Acara</a>
          <a href="#trailer">Trailer</a>
          <a href="#konfirmasi">Konfirmasi</a>
        </nav>
        <a class="header-cta" href="#konfirmasi">Simpan tanggal <span aria-hidden="true">↗</span></a>
      </header>

      <section id="beranda" class="hero container">
        <div class="hero-copy text-center">
          <span class="eyebrow"><span class="eyebrow-dot"></span> Assembly · Keunikan ciptaan Allah</span>
          <h1>Aku Ciptaan<br /><span>Allah Yang Unik</span></h1>
          <p class="hero-intro">
            Setiap anak adalah ciptaan Allah yang unik. Dengan penuh syukur, kami
            mengundang Ayah &amp; Bunda untuk merayakan keistimewaan mereka bersama.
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

        <div class="hero-art" role="img" aria-label="Ilustrasi anak-anak tumbuh bersama di hutan yang asri">
          <div class="hero-scene" aria-hidden="true">
            <div class="sun-glow"></div>
            <span class="floating-shape shape-star">✳</span>
            <span class="floating-shape shape-sparkle">✦</span>
            <span class="floating-shape shape-heart">♥</span>
            <span class="floating-shape shape-cloud">☁</span>
            <div class="hill hill-back"></div>
            <div class="hill hill-front"></div>
            <div class="child child-left">
              <span class="child-shadow"></span>
              <span class="child-emoji">👦🏻</span>
              <span class="child-label">ciptaan yang unik</span>
            </div>
            <div class="child child-right">
              <span class="child-shadow"></span>
              <span class="child-emoji">👧🏻</span>
              <span class="child-label">tumbuh bersama</span>
            </div>
            <span class="art-flower flower-one">🌿</span>
            <span class="art-flower flower-two">🍄</span>
            <span class="art-flower flower-three">🍃</span>
            <span class="art-flower flower-four">🌱</span>
          </div>
          <div class="art-caption">
            <span class="caption-icon" aria-hidden="true">🌿</span>
            <span><strong>Berbeda &amp; Istimewa,</strong><br />Tumbuh dalam kebaikan</span>
          </div>
        </div>
      </section>

      <section class="details-wrap container" aria-label="Informasi acara">
        <div class="details-panel">
          <article class="detail-item">
            <span class="detail-icon icon-date" aria-hidden="true">▦</span>
            <div><span class="detail-label">TANGGAL</span><strong>{{ eventDateLabel }}</strong></div>
          </article>
          <article class="detail-item">
            <span class="detail-icon icon-time" aria-hidden="true">◷</span>
            <div><span class="detail-label">WAKTU</span><strong>07.30 WIB – selesai</strong></div>
          </article>
          <article class="detail-item">
            <span class="detail-icon icon-place" aria-hidden="true">⌖</span>
            <div><span class="detail-label">LOKASI</span><strong>Aula Sekolah PG-TKIT<br />Luqmanul Hakim Insan Madani</strong></div>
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
      </section>

      <section id="acara" class="agenda-section container">
        <div class="section-heading">
          <span class="section-kicker">MERAYAKAN SETIAP KEISTIMEWAAN</span>
          <h2>Setiap anak <span>punya cahaya</span></h2>
          <p>Yuk, saksikan keceriaan dan potensi istimewa anak-anak bersama.</p>
        </div>
        <div class="agenda-grid">
          <article v-for="(item, index) in agenda" :key="item.title" class="agenda-card" :class="`agenda-${item.color}`">
            <span class="agenda-number">0{{ index + 1 }}</span>
            <span class="agenda-icon" aria-hidden="true">{{ item.icon }}</span>
            <h3>{{ item.title }}<br />{{ item.detail }}</h3>
            <span class="agenda-arrow" aria-hidden="true">↗</span>
          </article>
        </div>
      </section>

      <section id="trailer" class="trailer-section container">
        <div class="section-heading">
          <span class="section-kicker">CERITA DI BALIK ACARA</span>
          <h2>Yuk, saksikan <span>trailer assembly</span></h2>
          <p>Intip keseruan dan keistimewaan anak-anak sebelum hari perayaan.</p>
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

      <section id="konfirmasi" class="rsvp-section container">
        <div class="rsvp-decoration" aria-hidden="true"><span>✿</span><span>✦</span><span>✿</span></div>
        <div class="rsvp-copy">
          <span class="rsvp-kicker">KAMIS, 17 DESEMBER 2026</span>
          <h2>Bersama merayakan<br />ciptaan Allah yang unik</h2>
          <p>Kehadiran Ayah &amp; Bunda menjadi dukungan berharga bagi anak-anak.</p>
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
          <button class="button button-primary rsvp-submit" type="submit" :disabled="isSubmitting">
            {{ isSubmitting ? 'Mengirim...' : 'Kirim konfirmasi' }}
            <span aria-hidden="true">{{ isSubmitting ? '…' : '→' }}</span>
          </button>
          <p v-if="confirmation" class="confirmation-message" role="status">{{ confirmation }}</p>
          <p v-else-if="submissionError" class="submission-error" role="alert">{{ submissionError }}</p>
          <p v-else class="form-note">Konfirmasi kehadiran akan direkap oleh sekolah.</p>
        </form>
      </section>

      <footer class="site-footer container">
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
        <div class="welcome-decoration welcome-decoration-top" aria-hidden="true">✿</div>
        <div class="welcome-decoration welcome-decoration-side" aria-hidden="true">✳</div>
        <div class="welcome-content">
          <div class="welcome-school"><img class="brand-mark" src="/image/lhim-logo-transparent.png" alt="" /><span>PG-TKIT LUQMANUL HAKIM<br />INSAN MADANI</span></div>
          <span class="welcome-sparkle sparkle-left" aria-hidden="true">✦</span>
          <div class="envelope-scene" aria-hidden="true">
            <div class="envelope-letter">
              <span>UNDANGAN</span>
              <strong>Aku Ciptaan<br />Allah Yang Unik</strong>
              <span class="letter-flower">✿</span>
            </div>
            <div class="envelope">
              <div class="envelope-back"></div>
              <div class="envelope-flap"></div>
              <div class="envelope-front"></div>
              <span class="envelope-seal">✿</span>
            </div>
            <span class="envelope-flower flower-a" aria-hidden="true">🌼</span>
            <span class="envelope-flower flower-b" aria-hidden="true">🌱</span>
          </div>
          <span class="welcome-sparkle sparkle-right" aria-hidden="true">✧</span>
          <p class="welcome-kicker">UNDANGAN ASSEMBLY UNTUK AYAH &amp; BUNDA</p>
          <h1>Assembly<br /><span>Aku Ciptaan Allah Yang Unik</span></h1>
          <p class="welcome-message">Mari bersyukur dan merayakan keistimewaan<br />setiap anak bersama-sama.</p>
          <button class="button button-primary welcome-button" type="button" :disabled="isOpening" @click="openInvitation">
            {{ isOpening ? 'Membuka undangan...' : 'Buka undangan' }}
            <span aria-hidden="true">{{ isOpening ? '✦' : '→' }}</span>
          </button>
          <span class="welcome-hint">Ketuk untuk melihat undangan</span>
        </div>
        <div class="welcome-bottom" aria-hidden="true"><span>🌿</span><span>🍄</span><span>🍃</span></div>
      </section>
    </Transition>
  </main>
</template>
