<template>
  <div v-if="!user" class="login-prompt">
    Zum Einstellen eines Gesuchs müssen Sie eingeloggt sein.
  </div>
  <div v-else>
    <p class="msg">Hallo, {{ user.displayName }}!</p>
    <div class="form-card">
      <form @submit.prevent="submitRequest">

    <div class="form-grid-row">
      <label for="request-title">Gesuchte Leistung:</label>
      <input id="request-title" v-model.trim="title" maxlength="35" />
    </div>
    <div class="form-grid-row">
      <label for="request-category">Kategorie:</label>
      <select id="request-category" v-model="category">
        <option v-for="item in categories" :key="item" :value="item">{{ item }}</option>
      </select>
    </div>
    <div class="form-grid-row">
      <label for="request-region">Region:</label>
      <div class="form-stacked-inputs">
        <select id="request-region" v-model="region">
          <option v-for="item in regions" :key="item" :value="item">{{ item }}</option>
          <option :value="customRegionValue">Eigene Region hinzufügen …</option>
        </select>
        <input
          v-if="region === customRegionValue"
          id="request-custom-region"
          v-model.trim="customRegion"
          type="text"
          maxlength="80"
          placeholder="Region eingeben, z. B. Berlin und Umgebung"
          aria-label="Eigene Region"
        />
      </div>
    </div>
    <div class="form-grid-row">
      <label for="request-from-date">Frühestens:</label>
      <div class="form-inline-inputs">
        <input id="request-from-date" v-model="fromDate" type="date" />
        <input v-model="fromTime" type="time" aria-label="Früheste Uhrzeit" />
      </div>
    </div>
    <div class="form-grid-row">
      <label for="request-until-date">Spätestens:</label>
      <div class="form-inline-inputs">
        <input id="request-until-date" v-model="untilDate" type="date" />
        <input v-model="untilTime" type="time" aria-label="Späteste Uhrzeit" />
      </div>
    </div>
    <div class="form-grid-row">
      <label for="request-duration">Mindestdauer (Stunden):</label>
      <input id="request-duration" v-model="minimumDuration" type="number" min="0.1" step="0.1" />
    </div>
    <div class="form-grid-row">
      <label for="request-budget">Maximaler Gesamtpreis (€):</label>
      <input id="request-budget" v-model="maxFullPrice" type="number" min="0" step="0.01" :disabled="priceOpen" />
    </div>
    <label class="form-confirmation">
      <input v-model="priceOpen" type="checkbox" />
      Preis offen
    </label>
    <div class="form-grid-row">
      <label for="request-details">Anforderungen:</label>
      <textarea id="request-details" v-model.trim="details" maxlength="1000" rows="4" placeholder="Was muss der Termin erfüllen?" />
    </div>

        <aside class="disclaimer" role="note">
          Das Gesuch ist noch kein Kauf. Sie entscheiden erst, wenn Ihnen ein konkreter Termin mit Preis angeboten wird.
          Die Zahlungsabwicklung erfolgt anschließend außerhalb dieser Plattform direkt zwischen Käufer und Verkäufer.
        </aside>
        <div v-if="errorMsg" class="error">{{ errorMsg }}</div>
        <button class="btn form-submit" type="submit" :disabled="submitting">
          {{ submitting ? 'Gesuch wird gespeichert …' : 'Gesuch veröffentlichen' }}
        </button>
      </form>
    </div>
  </div>
</template>

<script>
import { writeGesuch } from '@/main'

const CUSTOM_REGION = '__custom_region__'

function dateParts (date) {
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000)
  const [day, time] = local.toISOString().split('T')
  return { day, time: time.slice(0, 5) }
}

export default {
  name: 'GesuchForm',
  emits: ['created'],
  props: {
    user: { type: Object, default: null },
    initialCriteria: { type: Object, default: () => ({}) }
  },
  data () {
    const start = new Date()
    const end = new Date()
    end.setDate(end.getDate() + 30)
    const from = dateParts(start)
    const until = dateParts(end)
    return {
      title: '',
      category: 'Sonstiges',
      region: 'Sonstige',
      customRegion: '',
      fromDate: from.day,
      fromTime: from.time,
      untilDate: until.day,
      untilTime: '23:59',
      minimumDuration: 1,
      maxFullPrice: 100,
      priceOpen: false,
      details: '',
      errorMsg: null,
      submitting: false,
      categories: ['Handwerk', 'Mieten und Leihen', 'Events', 'Gastronomie', 'Sonstiges'],
      regions: ['Sonstige', 'Bayreuth', 'Bayreuth Umland']
    }
  },
  computed: {
    customRegionValue () {
      return CUSTOM_REGION
    },
    effectiveRegion () {
      return this.region === CUSTOM_REGION
        ? this.customRegion.trim()
        : this.region
    }
  },
  mounted () {
    this.applyInitialCriteria()
  },
  methods: {
    applyInitialCriteria () {
      const criteria = this.initialCriteria || {}
      if (this.categories.includes(criteria.category)) this.category = criteria.category
      if (criteria.region && this.regions.includes(criteria.region)) {
        this.region = criteria.region
      } else if (criteria.region && criteria.region !== 'Alle') {
        this.region = CUSTOM_REGION
        this.customRegion = criteria.region
      }
      if (criteria.fromDate) this.fromDate = criteria.fromDate
      if (criteria.fromTime) this.fromTime = criteria.fromTime
      if (Number(criteria.maxPrice) > 0 && Number(criteria.maxPrice) < 100000) {
        this.maxFullPrice = Number(criteria.maxPrice)
      }
      if (criteria.untilDate) {
        const proposedEnd = new Date(`${criteria.untilDate}T${criteria.untilTime || '23:59'}`)
        const oneYearFromNow = new Date()
        oneYearFromNow.setFullYear(oneYearFromNow.getFullYear() + 1)
        if (proposedEnd <= oneYearFromNow) {
          this.untilDate = criteria.untilDate
          this.untilTime = criteria.untilTime || '23:59'
        }
      }
    },
    async submitRequest () {
      this.errorMsg = null
      const windowStart = new Date(`${this.fromDate}T${this.fromTime}`)
      const windowEnd = new Date(`${this.untilDate}T${this.untilTime}`)
      const budget = Number(this.maxFullPrice)
      const duration = Number(this.minimumDuration)
      const effectiveRegion = this.effectiveRegion

      if (!this.title || !this.details) return this.errorMsg = 'Bitte füllen Sie Leistung und Anforderungen aus.'
      if (!effectiveRegion) return this.errorMsg = 'Bitte geben Sie eine eigene Region ein.'
      if (effectiveRegion.length > 80) return this.errorMsg = 'Die Region darf maximal 80 Zeichen lang sein.'
      if (Number.isNaN(windowStart.getTime()) || Number.isNaN(windowEnd.getTime()) || windowEnd <= windowStart) {
        return this.errorMsg = 'Der späteste Zeitpunkt muss nach dem frühesten Zeitpunkt liegen.'
      }
      if (windowEnd <= new Date()) return this.errorMsg = 'Der Zeitraum muss in der Zukunft liegen.'
      if (!duration || duration <= 0) return this.errorMsg = 'Bitte geben Sie eine gültige Mindestdauer an.'
      if (!this.priceOpen && (!Number.isFinite(budget) || budget < 0)) {
        return this.errorMsg = 'Bitte geben Sie ein gültiges Maximalbudget an.'
      }

      this.submitting = true
      try {
        await writeGesuch({
          title: this.title,
          category: this.category,
          region: effectiveRegion,
          windowStart,
          windowEnd,
          minimumDuration: duration,
          maxFullPrice: this.priceOpen ? null : budget,
          priceOpen: this.priceOpen,
          details: this.details
        })
        window.alert('Gesuch veröffentlicht!')
        this.$emit('created')
      } catch (error) {
        console.error('Gesuch konnte nicht gespeichert werden:', error)
        this.errorMsg = error.message || 'Das Gesuch konnte nicht gespeichert werden.'
      } finally {
        this.submitting = false
      }
    }
  }
}
</script>
