<template>
  <div class="page-shell">
    <header class="page-intro">
      <h2>Übertragbarkeit von Terminen</h2>
      <p>
        Hier sehen Sie, ob Termine der aufgeführten Unternehmen auf andere Personen
        übertragen werden können, wenn die vom Unternehmen gestellten Bedingungen erfüllt werden.
      </p>
    </header>

    <div v-if="loading" class="loading">Lade Unternehmen …</div>
    <div v-else-if="error" class="error">{{ error }}</div>

    <template v-else>
      <p v-if="companies.length === 0" class="empty-subsection">
        Derzeit sind keine Unternehmen eingetragen.
      </p>

      <div v-else class="status-board">
        <section
          v-for="status in statusSections"
          :key="status.value"
          class="status-section"
          :class="`status-section--${status.color}`"
        >
          <div class="status-section__header">
            <div>
              <h3>{{ status.title }}</h3>
              <p>{{ status.description }}</p>
            </div>
            <span class="status-count">{{ groupedCompanies[status.value].length }}</span>
          </div>

          <div
            v-if="groupedCompanies[status.value].length"
            class="benefit-grid benefit-grid--compact"
          >
            <article
              v-for="company in groupedCompanies[status.value]"
              :key="company.id"
              class="benefit-card"
            >
              <h4>{{ company.name || 'Unbenanntes Unternehmen' }}</h4>
              <p v-if="company.hauptsitz">Ort: {{ company.hauptsitz }}</p>
              <p v-if="company.description">{{ company.description }}</p>
              <router-link
                :to="{ name: 'view-Anbieter', params: { anbieterId: company.id } }"
                class="btn-details"
              >
                Details
              </router-link>
            </article>
          </div>

          <p v-else class="empty-subsection">
            Keine Unternehmen in diesem Bereich.
          </p>
        </section>
      </div>

      <p v-if="unclassifiedCount" class="data-note">
        {{ unclassifiedCount }} Unternehmen konnten nicht eingeordnet werden, weil
        kein unterstützter Wert in „uebertragbarkeit“ hinterlegt ist.
      </p>
    </template>
  </div>
</template>

<script>
import { getAllAnbieter } from '@/main'

const SUPPORTED_TRANSFERABILITY = [
  {
    value: 'termine_uebertragbar',
    title: 'Termine übertragbar',
    description: 'Termine können auf andere Personen übertragen werden.',
    color: 'success'
  },
  {
    value: 'termine_teilweise_uebertragbar',
    title: 'Termine teilweise übertragbar',
    description: 'Eine Übertragung ist nur bei bestimmten Terminen möglich.',
    color: 'warning'
  },
  {
    value: 'termine_nicht_uebertragbar',
    title: 'Termine nicht übertragbar',
    description: 'Termine können nicht auf andere Personen übertragen werden.',
    color: 'danger'
  },
  {
    value: 'keine_rueckmeldung',
    title: 'Keine Rückmeldung',
    description: 'Vom Unternehmen liegt bislang keine Auskunft vor.',
    color: 'neutral'
  }
]

export default {
  name: 'UebertragbarkeitView',
  data () {
    return {
      companies: [],
      loading: false,
      error: null,
      statusSections: SUPPORTED_TRANSFERABILITY
    }
  },
  computed: {
    groupedCompanies () {
      return this.statusSections.reduce((groups, status) => {
        groups[status.value] = this.companies.filter(
          company => company.uebertragbarkeit === status.value
        )
        return groups
      }, {})
    },
    unclassifiedCount () {
      const supportedValues = new Set(this.statusSections.map(status => status.value))
      return this.companies.filter(
        company => !supportedValues.has(company.uebertragbarkeit)
      ).length
    }
  },
  async mounted () {
    await this.loadCompanies()
  },
  methods: {
    async loadCompanies () {
      this.loading = true
      this.error = null
      try {
        this.companies = await getAllAnbieter()
      } catch (error) {
        console.error('Fehler beim Laden der Übertragbarkeit:', error)
        this.error = 'Die Informationen zur Übertragbarkeit konnten nicht geladen werden.'
      } finally {
        this.loading = false
      }
    }
  }
}
</script>
