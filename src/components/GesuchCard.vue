<template>
  <article class="contract request-card">
    <div class="request-label">Gesuch</div>
    <div class="contractTitle">{{ gesuch.title }}</div>
    <div :class="['category-pill', categoryKey]">{{ gesuch.category }}</div>
    <div><strong>Zeitraum:</strong> {{ formatDate(gesuch.windowStart) }} – {{ formatDate(gesuch.windowEnd) }}</div>
    <div><strong>Mindestdauer:</strong> {{ gesuch.minimumDuration }} Stunden</div>
    <div><strong>Region:</strong> {{ gesuch.region }}</div>
    <div class="contract-total">
      {{ gesuch.priceOpen ? 'Preis offen' : `Maximal ${gesuch.maxFullPrice} € gesamt` }}
    </div>
    <div class="request-details">{{ gesuch.details }}</div>
    <div v-if="showAction">
      <button class="btn" type="button" @click="$emit('offer', gesuch)">Termin anbieten</button>
    </div>
    <slot />
  </article>
</template>

<script>
export default {
  name: 'GesuchCard',
  emits: ['offer'],
  props: {
    gesuch: { type: Object, required: true },
    showAction: { type: Boolean, default: true }
  },
  computed: {
    categoryKey () {
      const value = (this.gesuch.category || '').toLowerCase()
      if (value.includes('handwerk')) return 'handwerk'
      if (value.includes('mieten') || value.includes('leihen')) return 'mieten'
      if (value.includes('event')) return 'events'
      if (value.includes('gastronomie')) return 'gastronomie'
      return 'sonstiges'
    }
  },
  methods: {
    formatDate (value) {
      if (!value) return ''
      const date = typeof value.toDate === 'function' ? value.toDate() : new Date(value)
      return date.toLocaleString('de-DE', { dateStyle: 'short', timeStyle: 'short' })
    }
  }
}
</script>

<style scoped>
.request-card { border-top: 4px solid var(--primary); }
.request-label { color: var(--primary-600); font-size: 0.78rem; font-weight: 800; text-transform: uppercase; }
.request-details { color: var(--muted); white-space: pre-line; }
</style>
