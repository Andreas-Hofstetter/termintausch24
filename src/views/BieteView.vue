<template>
  <div v-if="user == null">
    <br />
    <div>Nicht eingeloggt! Unter „Login“ in der Navigationsleiste können Sie sich einloggen.</div>
  </div>

  <div v-else>
    <p class="msg">Hallo, {{ user.displayName }}!</p>

    <div class="form-card">
      <fieldset class="form-choice-group">
        <legend>Wer stellt den Termin ein?</legend>
        <label>
          <input v-model="offerCreatorType" type="radio" value="dienstleister" />
          Ich bin Dienstleister und biete meinen eigenen Termin an
        </label>
        <label>
          <input v-model="offerCreatorType" type="radio" value="kunde" />
          Ich bin Kunde und biete einen Termin eines Unternehmens an
        </label>
      </fieldset>

      <div v-if="isProviderOffer" class="form-actions form-actions--centered">
        <button type="button" @click="showProfileModal = true" class="btn">
          Dienstleisterprofil bearbeiten
        </button>
      </div>

      <div v-else class="form-section">
        <label for="customer-provider">Unternehmen des Termins:</label>
        <select
          id="customer-provider"
          v-model="selectedProviderId"
          :disabled="providersLoading"
        >
          <option value="" disabled>
            {{ providersLoading ? 'Unternehmen werden geladen …' : 'Unternehmen auswählen' }}
          </option>
          <optgroup
            v-if="fullyTransferableProviders.length"
            label="Termin übertragbar"
          >
            <option
              v-for="provider in fullyTransferableProviders"
              :key="provider.id"
              :value="provider.id"
            >
              {{ provider.name }}
            </option>
          </optgroup>
          <optgroup
            v-if="partiallyTransferableProviders.length"
            label="Termin teilweise übertragbar"
          >
            <option
              v-for="provider in partiallyTransferableProviders"
              :key="provider.id"
              :value="provider.id"
            >
              {{ provider.name }}
            </option>
          </optgroup>
        </select>
        <p v-if="providersError" class="error">{{ providersError }}</p>
        <p
          v-else-if="!providersLoading && transferableProviders.length === 0"
          class="empty-subsection"
        >
          Derzeit ist kein Unternehmen für übertragbare Termine freigeschaltet.
        </p>
        <p
          v-if="selectedProvider?.uebertragbarkeit === 'termine_teilweise_uebertragbar'"
          class="notice notice--warning"
        >
          Dieses Unternehmen erlaubt Termine nur teilweise bzw. unter Bedingungen.
          Übernehmen Sie sämtliche Einschränkungen vollständig in „Details“.
        </p>
      </div>

      <form @submit.prevent="createAngebot">
        <div class="form-grid-row">
          <label for="offer-title">Terminname:</label>
          <input id="offer-title" v-model.trim="title" />
        </div>

        <div class="form-grid-row">
          <label for="offer-date">Start:</label>
          <div class="form-inline-inputs">
            <input id="offer-date" v-model="startDate" type="date" />
            <input v-model="startTime" type="time" aria-label="Startzeit" />
          </div>
        </div>

        <div class="form-grid-row">
          <label for="offer-duration">Dauer (in Stunden):</label>
          <input id="offer-duration" v-model="dauer" type="number" min="0.1" step="0.1" />
        </div>

        <div class="form-grid-row">
          <label for="offer-region">Region:</label>
          <select id="offer-region" v-model="selectedRegion">
            <option v-for="region in regions" :key="region" :value="region">
              {{ region }}
            </option>
          </select>
        </div>

        <div class="form-grid-row">
          <label for="offer-category">Kategorie:</label>
          <select id="offer-category" v-model="selectedCategory">
            <option v-for="category in categories" :key="category" :value="category">
              {{ category }}
            </option>
          </select>
        </div>

        <div class="form-grid-row">
          <label for="offer-base-price">Leistungspreis (€):</label>
          <input id="offer-base-price" v-model="basePrice" type="number" min="0" step="0.01" />
        </div>

        <div class="form-grid-row">
          <label for="offer-price">Preis des Terminanspruchs (€):</label>
          <input id="offer-price" v-model="price" type="number" step="0.01" />
        </div>

        <aside class="disclaimer" role="note">
          <span v-if="isCustomerOffer">
            Verkauft wird der Anspruch auf den Termin. Der Käufer zahlt Ihnen als Verkäufer
            den vollständigen Gesamtpreis aus Leistungspreis und Preis des Terminanspruchs.
            Der Dienstleister wird weiterhin von Ihnen als ursprünglichem Kunden bezahlt,
            nicht vom Käufer.
          </span>
          <span v-else>
            Verkauft wird der Anspruch auf den Termin. Da Sie den Termin als Dienstleister
            selbst anbieten, sind Sie zugleich Verkäufer und erhalten den vollständigen
            Gesamtpreis vom Käufer.
          </span>
        </aside>

        <div class="form-grid-row">
          <label for="offer-details">Details:</label>
          <textarea
            id="offer-details"
            v-model.trim="more"
            placeholder="Beschreiben Sie Ihr Angebot mit allen Bedingungen und Optionen …"
            rows="4"
          />
        </div>

        <label v-if="isCustomerOffer" class="form-confirmation notice notice--warning">
          <input v-model="confirmCompanyConditions" type="checkbox" />
          <span>
            Warnhinweis: Ich bestätige, dass ich die Bedingungen des ausgewählten
            Unternehmens 1:1 in den Bereich „Details“ übernommen habe.
          </span>
        </label>

        <label class="form-confirmation">
          <input v-model="confirmTerms" type="checkbox" />
          <span>
            Ich bestätige, dass ich Veranstalter des Termins bin oder die
            Erlaubnis des Veranstalters zur Weitergabe habe.
          </span>
        </label>

        <label class="form-confirmation">
          <input v-model="confirmLegal" type="checkbox" />
          <span>
            Ich bestätige, dass ich die
            <RouterLink to="/rechtliches">AGBs und Datenschutzhinweise</RouterLink>
            gelesen habe und akzeptiere.
          </span>
        </label>

        <div v-if="errorMsg" class="error">{{ errorMsg }}</div>
        <button type="submit" class="btn form-submit" :disabled="submitting">
          {{ submitting ? 'Angebot wird gespeichert …' : 'Angebot abgeben' }}
        </button>
      </form>
    </div>
  </div>

  <div v-if="showProfileModal" class="modal-overlay" @click="closeProfileModal">
    <iCard
      title="Dienstleisterprofil bearbeiten"
      text=""
      @close="closeProfileModal"
      @click.stop
    >
      <template #inputs>
        <ProfileComponent
          :show-cancel="false"
          @saved="handleProfileSaved"
        />
      </template>
    </iCard>
  </div>
</template>

<script>
import iCard from '@/components/iCard.vue'
import ProfileComponent from '@/components/Profilform.vue'
import {
  getProfil,
  getTransferableAnbieter,
  writeAngebot
} from '@/main'
import router from '@/router'

const TRANSFERABLE = 'termine_uebertragbar'
const PARTIALLY_TRANSFERABLE = 'termine_teilweise_uebertragbar'

export default {
  name: 'BieteView',
  components: {
    iCard,
    ProfileComponent
  },
  props: {
    user: {
      type: Object,
      default: null
    }
  },
  data () {
    const dateParts = new Date().toISOString().split('T')
    return {
      showProfileModal: false,
      offerCreatorType: 'dienstleister',
      transferableProviders: [],
      selectedProviderId: '',
      providersLoading: false,
      providersError: null,
      startDate: dateParts[0],
      dauer: 1,
      startTime: dateParts[1].slice(0, 5),
      price: 0,
      basePrice: 0,
      selectedRegion: 'Sonstige',
      selectedCategory: 'Sonstiges',
      regions: ['Sonstige', 'Bayreuth', 'Bayreuth Umland'],
      categories: ['Handwerk', 'Mieten und Leihen', 'Events', 'Gastronomie', 'Sonstiges'],
      title: '',
      more: '',
      confirmCompanyConditions: false,
      confirmTerms: false,
      confirmLegal: false,
      errorMsg: null,
      submitting: false
    }
  },
  computed: {
    isProviderOffer () {
      return this.offerCreatorType === 'dienstleister'
    },
    isCustomerOffer () {
      return this.offerCreatorType === 'kunde'
    },
    selectedProvider () {
      return this.transferableProviders.find(
        provider => provider.id === this.selectedProviderId
      ) || null
    },
    fullyTransferableProviders () {
      return this.transferableProviders.filter(
        provider => provider.uebertragbarkeit === TRANSFERABLE
      )
    },
    partiallyTransferableProviders () {
      return this.transferableProviders.filter(
        provider => provider.uebertragbarkeit === PARTIALLY_TRANSFERABLE
      )
    }
  },
  watch: {
    offerCreatorType (newType) {
      this.errorMsg = null
      this.confirmCompanyConditions = false
      if (newType === 'kunde' && this.transferableProviders.length === 0) {
        this.loadTransferableProviders()
      }
    }
  },
  methods: {
    closeProfileModal () {
      this.showProfileModal = false
    },

    handleProfileSaved () {
      this.showProfileModal = false
    },

    async loadTransferableProviders () {
      if (this.providersLoading) return

      this.providersLoading = true
      this.providersError = null
      try {
        this.transferableProviders = await getTransferableAnbieter()
      } catch (error) {
        console.error('Fehler beim Laden der übertragbaren Unternehmen:', error)
        this.providersError = 'Die freigeschalteten Unternehmen konnten nicht geladen werden.'
      } finally {
        this.providersLoading = false
      }
    },

    validateOffer (offer) {
      const requiredValues = [
        offer.region,
        offer.startTimestamp,
        offer.dauer,
        offer.title,
        offer.creator,
        offer.category,
        offer.price,
        offer.basePrice,
        offer.fullPrice,
        offer.more,
        offer.anbieter?.id,
        offer.anbieter?.name
      ]
      const hasInvalidValue = requiredValues.some(value =>
        value === null ||
        value === undefined ||
        value === '' ||
        (typeof value === 'number' && Number.isNaN(value))
      )

      if (hasInvalidValue) return 'Bitte füllen Sie alle Felder aus!'
      if (Number(offer.dauer) <= 0) return 'Die Dauer muss größer als 0 sein.'
      if (offer.basePrice < 0) return 'Der Basispreis darf nicht negativ sein.'
      if (offer.startTimestamp.toString() === 'Invalid Date') {
        return 'Bitte geben Sie einen gültigen Startzeitpunkt an.'
      }
      if (offer.title.length > 35) return 'Titel zu lang! Maximal 35 Zeichen.'
      if (offer.more.length > 1000) {
        return 'Beschreibung zu lang! Maximal 1000 Zeichen. Fügen Sie ggf. einen Link zu weiteren Informationen ein.'
      }
      if (!this.confirmTerms || !this.confirmLegal) {
        return 'Bitte bestätigen Sie alle Bedingungen!'
      }
      if (this.isCustomerOffer && !this.confirmCompanyConditions) {
        return 'Bitte bestätigen Sie, dass die Bedingungen des Unternehmens 1:1 in „Details“ übernommen wurden.'
      }
      return null
    },

    async resolveProvider () {
      if (this.isCustomerOffer) {
        if (!this.selectedProvider) {
          this.errorMsg = 'Bitte wählen Sie das Unternehmen aus, bei dem der Termin stattfindet.'
          return null
        }
        return this.selectedProvider
      }

      const savedProfile = await getProfil(this.user.uid)
      const requiredProfileFields = ['name', 'email', 'hauptsitz', 'telefon']
      const profileIncomplete = !savedProfile || requiredProfileFields.some(
        field => !savedProfile[field] || savedProfile[field].toString().trim() === ''
      )
      if (profileIncomplete) {
        this.errorMsg = 'Bitte vervollständigen Sie zuerst Ihr Dienstleisterprofil!'
        return null
      }
      return {
        ...savedProfile,
        id: this.user.uid
      }
    },

    async createAngebot () {
      this.errorMsg = null

      if (!this.user) {
        this.errorMsg = 'Fehler: Kein User gefunden! Bitte neu einloggen!'
        return
      }

      this.submitting = true
      try {
        const provider = await this.resolveProvider()
        if (!provider) return

        const price = parseFloat(this.price)
        const basePrice = parseFloat(this.basePrice)
        const offer = {
          region: this.selectedRegion,
          startTimestamp: new Date(`${this.startDate}T${this.startTime}`),
          dauer: parseFloat(this.dauer),
          title: this.title,
          creator: this.user.uid,
          creatorType: this.offerCreatorType,
          category: this.selectedCategory,
          price,
          basePrice,
          fullPrice: price + basePrice,
          more: this.more,
          anbieter: {
            name: provider.name,
            id: provider.id
          }
        }

        if (this.isCustomerOffer) {
          offer.kundenangebot = true
          offer.uebertragbarkeit = provider.uebertragbarkeit
          offer.unternehmensbedingungenBestaetigt = true
        }

        const validationError = this.validateOffer(offer)
        if (validationError) {
          this.errorMsg = validationError
          return
        }

        const confirmationText = this.isCustomerOffer
          ? `Angebot für „${provider.name}“ verbindlich abgeben?\n\nSie bestätigen damit erneut, dass die Bedingungen des Unternehmens 1:1 im Bereich „Details“ übernommen wurden.`
          : 'Angebot verbindlich abgeben?'
        if (!window.confirm(confirmationText)) return

        await writeAngebot(offer, 'angeboten')
        window.alert('\nAngebot abgegeben!')
        router.push('/meins')
      } catch (error) {
        console.error('Fehler beim Erstellen des Angebots:', error)
        this.errorMsg = error?.message ||
          'Das Angebot konnte nicht gespeichert werden. Bitte versuchen Sie es erneut.'
      } finally {
        this.submitting = false
      }
    }
  }
}
</script>
