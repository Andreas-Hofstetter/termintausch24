<template>
  <div class="searchDiv">
    <form>
      <div>Kategorie:</div>
      <select v-model="category">
        <option v-for="item in categories" :key="item" :value="item">{{ item }}</option>
      </select>
    </form>
    <form>
      <div>Region:</div>
      <select v-model="region">
        <option v-for="item in regions" :key="item" :value="item">{{ item }}</option>
      </select>
    </form>
    <form>
      <div>Mein Termin:</div>
      <input v-model="appointmentDate" type="datetime-local" />
    </form>
    <form>
      <div>Mindestbudget (€):</div>
      <input v-model="minBudget" type="number" min="0" step="0.01" />
    </form>
    <div class="modeChosen filtern" @click="loadRequests">Filtern</div>
  </div>

  <div v-if="loading" class="result-state result-state--loading">Gesuche werden geladen …</div>
  <div v-else-if="errorMsg" class="result-state result-state--error" role="alert">
    <p class="result-state__message">{{ errorMsg }}</p>
    <button class="btn-details" type="button" @click="loadRequests">Erneut versuchen</button>
  </div>
  <div v-else-if="requests.length === 0" class="result-state result-state--empty">
    <p class="result-state__message">Keine passenden aktiven Gesuche gefunden.</p>
  </div>
  <div v-else class="angeboteContainer">
    <GesuchCard v-for="request in requests" :key="request.id" :gesuch="request" @offer="$emit('offer', $event)" />
  </div>
</template>

<script>
import { getGesuche } from '@/main'
import GesuchCard from '@/components/GesuchCard.vue'

export default {
  name: 'GesucheView',
  components: { GesuchCard },
  emits: ['offer'],
  data () {
    return {
      requests: [],
      category: 'Alle',
      region: 'Alle',
      appointmentDate: '',
      minBudget: 0,
      loading: false,
      errorMsg: null,
      categories: ['Alle', 'Handwerk', 'Mieten und Leihen', 'Events', 'Gastronomie', 'Sonstiges'],
      regions: ['Alle', 'Sonstige', 'Bayreuth', 'Bayreuth Umland']
    }
  },
  mounted () {
    this.loadRequests()
  },
  methods: {
    async loadRequests () {
      this.loading = true
      this.errorMsg = null
      try {
        this.requests = await getGesuche({
          category: this.category,
          region: this.region,
          appointmentDate: this.appointmentDate,
          minBudget: this.minBudget
        })
      } catch (error) {
        console.error('Gesuche konnten nicht geladen werden:', error)
        this.errorMsg = 'Die Gesuche konnten nicht geladen werden.'
      } finally {
        this.loading = false
      }
    }
  }
}
</script>
