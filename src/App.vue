<script setup>
import { computed, onMounted, onUnmounted, ref } from 'vue'

const isOpening = ref(false)
const isDismissed = ref(false)
const now = ref(Date.now())
const guestName = ref('')
const attendance = ref('')
const guestCount = ref(1)
const confirmation = ref('')
const backdropAudio = ref(null)
const isMusicPlaying = ref(false)
const audioError = ref('')

const eventDate = new Date('2026-12-20T08:00:00+07:00')
const eventDateLabel = 'Minggu, 20 Desember 2026'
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

function submitRsvp() {
  const response = attendance.value === 'hadir'
    ? `Kami tunggu ${guestName.value.trim()} dan keluarga (${guestCount.value} orang), ya!`
    : `Terima kasih sudah memberi kabar, ${guestName.value.trim()}.`

  confirmation.value = `${response} Ini masih demo, jadi konfirmasi belum dikirim ke sekolah.`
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
        <a class="brand" href="#beranda" aria-label="PG TK Lukmanul Hakim Insan Madani">
          <span class="brand-mark" aria-hidden="true">✿</span>
          <span class="brand-copy">
            <strong>PG TK</strong>
            <span>Lukmanul Hakim<br />Insan Madani</span>
          </span>
        </a>
        <nav class="site-nav" aria-label="Navigasi undangan">
          <a href="#beranda">Beranda</a>
          <a href="#acara">Rangkaian Acara</a>
          <a href="#konfirmasi">Konfirmasi</a>
        </nav>
        <a class="header-cta" href="#konfirmasi">Simpan tanggal <span aria-hidden="true">↗</span></a>
      </header>

      <section id="beranda" class="hero container">
        <div class="hero-copy">
          <span class="eyebrow"><span class="eyebrow-dot"></span> Petualangan seru di alam</span>
          <h1>Hari kecil,<br /><span>cerita besar!</span></h1>
          <p class="hero-intro">
            Mari rayakan tawa, keberanian, dan semua hal hebat yang sudah tumbuh
            bersama si kecil tahun ini.
          </p>
          <div class="hero-event">
            <span class="event-icon" aria-hidden="true">✳</span>
            <div>
              <span class="event-kicker">ASSEMBLY AKHIR TAHUN</span>
              <strong>PG TK Lukmanul Hakim Insan Madani</strong>
            </div>
          </div>
          <div class="hero-actions">
            <a class="button button-primary" href="#acara">Lihat detail acara <span aria-hidden="true">↓</span></a>
            <span class="hero-note">Datang bersama keluarga, ya!</span>
          </div>
        </div>

        <div class="hero-art" aria-label="Ilustrasi anak-anak sedang merayakan">
          <div class="sun-glow"></div>
          <span class="floating-shape shape-star" aria-hidden="true">✳</span>
          <span class="floating-shape shape-sparkle" aria-hidden="true">✦</span>
          <span class="floating-shape shape-heart" aria-hidden="true">♥</span>
          <span class="floating-shape shape-cloud" aria-hidden="true">☁</span>
          <div class="hill hill-back"></div>
          <div class="hill hill-front"></div>
          <div class="art-caption">
            <span class="caption-icon" aria-hidden="true">🌿</span>
            <span><strong>Menjelajah Bersama,</strong><br />Tumbuh dengan Ceria</span>
          </div>
          <div class="child child-left">
            <span class="child-shadow"></span>
            <span class="child-emoji" aria-hidden="true">👦🏻</span>
            <span class="child-label">teman berani</span>
          </div>
          <div class="child child-right">
            <span class="child-shadow"></span>
            <span class="child-emoji" aria-hidden="true">👧🏻</span>
            <span class="child-label">teman ceria</span>
          </div>
          <span class="art-flower flower-one" aria-hidden="true">🌿</span>
          <span class="art-flower flower-two" aria-hidden="true">🍄</span>
          <span class="art-flower flower-three" aria-hidden="true">🍃</span>
          <span class="art-flower flower-four" aria-hidden="true">🌱</span>
          <div class="art-badge"><span aria-hidden="true">🦋</span> Jelajah hutan!</div>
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
            <div><span class="detail-label">WAKTU</span><strong>08.00 – 11.00 WIB</strong></div>
          </article>
          <article class="detail-item">
            <span class="detail-icon icon-place" aria-hidden="true">⌖</span>
            <div><span class="detail-label">LOKASI</span><strong>Aula Sekolah PG TK<br />Lukmanul Hakim Insan Madani</strong></div>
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
          <span class="section-kicker">SATU PAGI, BANYAK KENANGAN</span>
          <h2>Yang seru-seru <span>di hari itu</span></h2>
          <p>Setiap momen kecil punya cerita besar. Ini yang sudah kami siapkan!</p>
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

      <section id="konfirmasi" class="rsvp-section container">
        <div class="rsvp-decoration" aria-hidden="true"><span>✿</span><span>✦</span><span>✿</span></div>
        <div class="rsvp-copy">
          <span class="rsvp-kicker">15 DESEMBER 2026</span>
          <h2>Boleh kami<br />menantikan kehadiranmu?</h2>
          <p>Kehadiran keluarga adalah hadiah terindah untuk anak-anak kami.</p>
        </div>
        <form class="rsvp-form" @submit.prevent="submitRsvp">
          <label for="guest-name">Nama orang tua</label>
          <input id="guest-name" v-model="guestName" class="form-control" type="text" placeholder="Tulis nama Ayah / Bunda" required />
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
          <button class="button button-primary rsvp-submit" type="submit">Kirim konfirmasi <span aria-hidden="true">→</span></button>
          <p v-if="confirmation" class="confirmation-message" role="status">{{ confirmation }}</p>
          <p v-else class="form-note">Konfirmasi ini demo tampilan dan belum dikirim ke sekolah.</p>
        </form>
      </section>

      <footer class="site-footer container">
        <a class="brand footer-brand" href="#beranda" aria-label="Kembali ke atas">
          <span class="brand-mark" aria-hidden="true">✿</span>
          <span class="brand-copy"><strong>PG TK</strong><span>Lukmanul Hakim<br />Insan Madani</span></span>
        </a>
        <p>Terima kasih atas perhatian dan dukungannya.<br /><strong>Wassalamu’alaikum warahmatullahi wabarakatuh.</strong></p>
        <a class="back-top" href="#beranda" aria-label="Kembali ke atas">↑</a>
      </footer>
    </section>

    <div v-if="isDismissed" class="music-widget">
      <button
        class="music-control"
        type="button"
        :aria-label="isMusicPlaying ? 'Matikan suara hutan' : 'Nyalakan suara hutan'"
        :aria-pressed="isMusicPlaying"
        @click="toggleBackdrop"
      >
        <span class="music-icon" aria-hidden="true">{{ isMusicPlaying ? '♫' : '♪' }}</span>
        {{ isMusicPlaying ? 'Suara hutan aktif' : 'Putar suara hutan' }}
      </button>
      <span v-if="audioError" class="music-error" role="status">{{ audioError }}</span>
    </div>

    <Transition name="gate">
      <section v-if="!isDismissed" class="welcome-screen" :class="{ 'welcome-screen-opening': isOpening }">
        <div class="welcome-decoration welcome-decoration-top" aria-hidden="true">✿</div>
        <div class="welcome-decoration welcome-decoration-side" aria-hidden="true">✳</div>
        <div class="welcome-content">
          <div class="welcome-school"><span class="brand-mark" aria-hidden="true">✿</span><span>PG TK LUKMANUL HAKIM<br />INSAN MADANI</span></div>
          <span class="welcome-sparkle sparkle-left" aria-hidden="true">✦</span>
          <div class="envelope-scene" aria-hidden="true">
            <div class="envelope-letter">
              <span>UNDANGAN</span>
              <strong>Hari kecil,<br />cerita besar!</strong>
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
          <p class="welcome-kicker">ADA YANG SPESIAL UNTUK AYAH & BUNDA</p>
          <h1>Undangan<br /><span>Assembly Akhir Tahun</span></h1>
          <p class="welcome-message">Satu tahun penuh cerita, tawa, dan petualangan.<br />Yuk, rayakan bersama!</p>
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
