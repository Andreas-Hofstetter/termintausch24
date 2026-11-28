<template>
<!-- eslint-disable -->
  <div class="cnt">
    <div class="modeSwitch" role="tablist" aria-label="Navigation">
      <button role="tab" @click="setActiveTab('gekauft')" :class="{modeChosen: activeTab === 'gekauft'}">Gekauft</button>
      <button role="tab" @click="setActiveTab('gesuche')" :class="{modeChosen: activeTab === 'gesuche'}">Gesuche</button>
      <button role="tab" @click="setActiveTab('angeboten')" :class="{modeChosen: activeTab === 'angeboten'}">Angeboten</button>
      <button role="tab" @click="setActiveTab('verkauft')" :class="{modeChosen: activeTab === 'verkauft'}">Verkauft</button>
      <button role="tab" @click="setActiveTab('profil')" :class="{modeChosen: activeTab === 'profil'}">Dienstleisterprofil</button>
    </div>
  </div>

  <!-- SHARED AUTH CHECKING -->
  <div v-if="authChecking" class="loading">
    <div>Prüfe Login-Status...</div>
  </div>

  <!-- SHARED LOGIN PROMPT -->
  <div v-else-if="!loggedIn">
    <br />
    <div>Nicht eingeloggt! Unter „Login“ in der Navigationsleiste können Sie sich einloggen.</div>
  </div>

  <!-- CONTENT WHEN LOGGED IN -->
  <div v-else>
    <!-- GEKAUFT CONTENT -->
    <div v-if="activeTab === 'gekauft'">
      <h3>Sie haben gekauft:</h3>
      
      <div v-if="loadingGekauft" class="loading">
        Lade Ihre gekauften Termine...
      </div>
      
      <div v-if="errorGekauft" class="error">
        {{ errorGekauft }}
        <div class="modeChosen filtern" @click="retryGekauft">Erneut versuchen</div>
      </div>
      
      <div v-if="!loadingGekauft && !errorGekauft && gekaufteAngebote.length === 0" class="empty-subsection">
        Bisher nichts gekauft.
      </div>
      
      <div v-if="!loadingGekauft && !errorGekauft && gekaufteAngebote.length > 0" class="angeboteContainer">
        <Contract 
          v-for="angebot in gekaufteAngebote" 
          :key="angebot.id" 
          :a="angebot" 
          :inView="1"
        />
      </div>
    </div>

    <div v-if="activeTab === 'gesuche'">
      <h3>Ihre Gesuche:</h3>
      <div v-if="loadingGesuche" class="loading">Gesuche werden geladen …</div>
      <div v-else-if="errorGesuche" class="result-state result-state--error" role="alert">
        <p class="result-state__message">{{ errorGesuche }}</p>
        <button class="btn-details" type="button" @click="loadGesucheData">Erneut versuchen</button>
      </div>
      <div v-else-if="meineGesuche.length === 0" class="empty-subsection">Sie haben noch kein Gesuch eingestellt.</div>
      <div v-else class="my-requests">
        <section v-for="request in meineGesuche" :key="request.id" class="my-request">
          <div class="request-summary">
            <GesuchCard :gesuch="request" :show-action="false" />
            <div class="request-status">
              Status: <strong>{{ requestStatusLabel(request.status) }}</strong>
              <button
                v-if="request.status === 'aktiv'"
                class="btn-details"
                type="button"
                @click="withdrawRequest(request)"
              >Gesuch zurückziehen</button>
            </div>
          </div>

          <div class="request-offers">
            <h4>Eingegangene Terminangebote</h4>
            <div v-if="visibleRequestOffers(request).length === 0" class="empty-subsection">Noch kein Termin angeboten.</div>
            <div v-else class="angeboteContainer">
              <Contract
                v-for="offer in visibleRequestOffers(request)"
                :key="offer.id"
                :a="offer"
                :in-view="2"
              >
                <template v-if="request.status === 'aktiv' && offer.status === 'vorgeschlagen'">
                  <button class="btn" type="button" @click="acceptRequestOffer(request, offer)">Annehmen &amp; kaufen</button>
                  <button class="btn-details" type="button" @click="rejectRequestOffer(offer)">Ablehnen</button>
                </template>
              </Contract>
            </div>
          </div>
        </section>
      </div>
    </div>

    <div v-if="activeTab === 'angeboten'">
      <h3>Ihre aktiven Angebote:</h3>
      <div v-if="loadingAngeboten" class="loading">Lade Ihre Angebote...</div>
      <div v-else-if="errorAngeboten" class="result-state result-state--error" role="alert">
        <p class="result-state__message">{{ errorAngeboten }}</p>
        <button class="btn-details" type="button" @click="loadAngebotenData">Erneut versuchen</button>
      </div>
      <div v-else-if="angeboteneAngebote.length === 0" class="empty-subsection">
        Derzeit nichts angeboten.
      </div>
      <div v-else class="angeboteContainer">
        <Contract v-for="angebot in angeboteneAngebote" :key="angebot.id" :a="angebot" :inView="2" />
      </div>
    </div>

    <!-- VERKAUFT CONTENT -->
    <div v-if="activeTab === 'verkauft'">
      <div v-if="loadingVerkauft" class="loading">
        Lade Ihre verkauften Termine...
      </div>
      
      <div v-if="errorVerkauft" class="error">
        {{ errorVerkauft }}
        <button @click="retryVerkauft" class="btn-retry">Erneut versuchen</button>
      </div>
      
      <div v-if="!loadingVerkauft && !errorVerkauft">
        <h3>Erstellte Angebote:</h3>
        <div v-if="createdAngebote.length === 0" class="empty-subsection">Keine Angebote erstellt</div>
        <div v-else class="angeboteContainer">
          <Contract v-for="(a,key) in createdAngebote" :key="key" :a="a" :inView="2" />
        </div>
        
        <h3>Wieder angebotene Termine:</h3>
        <div v-if="resoldAngebote.length === 0" class="empty-subsection">Keine Angebote weiterverkauft</div>
        <div v-else class="angeboteContainer">
          <Contract v-for="(a,key) in resoldAngebote" :key="key" :a="a" :inView="2" />
        </div>
      </div>
    </div>

    <!-- PROFIL CONTENT -->
    <div v-if="activeTab === 'profil'" class="wrapper">
      <h3>Mein Dienstleisterprofil</h3>
      <ProfileComponent />
    </div>
  </div>
</template>

<script>
import { getAuth, onAuthStateChanged } from "firebase/auth";
import {
  acceptGesuchAngebot,
  getGesuchAngebote,
  getMyGesuche,
  rejectGesuchAngebot,
  subscribeToWarenkorb,
  getAngeboten,
  getVerkauft1,
  getVerkauft2,
  withdrawGesuch
} from "@/main";
import Contract from "@/components/Contract.vue";
import GesuchCard from "@/components/GesuchCard.vue";
import ProfileComponent from "@/components/Profilform.vue";

export default {
  name: 'MeinsView',
  components: {
    Contract,
    GesuchCard,
    ProfileComponent
  },
  data() {
    return {
      // Tab Control
      activeTab: 'gekauft',
      
      // Auth States
      authChecking: true,
      loggedIn: false,
      userId: null,
      
      // Gekauft States
      gekaufteAngebote: [],
      loadingGekauft: false,
      errorGekauft: null,
      unsubscribeWarenkorb: null,

      meineGesuche: [],
      loadingGesuche: false,
      errorGesuche: null,

      angeboteneAngebote: [],
      loadingAngeboten: false,
      errorAngeboten: null,
      
      // Verkauft States
      createdAngebote: [],
      resoldAngebote: [],
      loadingVerkauft: false,
      errorVerkauft: null
    }
  },
  mounted() {
    this.initAuthListener();
  },
  beforeUnmount() {
    this.cleanupSubscriptions();
  },
  methods: {
    setActiveTab(tab) {
      this.activeTab = tab;
      
      // Daten laden wenn zu jeweiligem Tab gewechselt wird
      if (this.loggedIn) {
        if (tab === 'gekauft' && this.gekaufteAngebote.length === 0) {
          this.setupWarenkorbSubscription();
        } else if (tab === 'gesuche' && this.meineGesuche.length === 0) {
          this.loadGesucheData();
        } else if (tab === 'angeboten' && this.angeboteneAngebote.length === 0) {
          this.loadAngebotenData();
        } else if (tab === 'verkauft' && this.createdAngebote.length === 0 && this.resoldAngebote.length === 0) {
          this.loadVerkauftData();
        }
        // Profil-Tab lädt sich selbst
      }
    },

    initAuthListener() {
      const auth = getAuth();
      
      onAuthStateChanged(auth, (user) => {
        console.log("Auth state changed:", user ? "logged in" : "logged out");
        
        this.authChecking = false;
        
        if (user) {
          this.loggedIn = true;
          this.userId = user.uid;
          
          // Initial data loading basierend auf aktuellem Tab
          if (this.activeTab === 'gekauft') {
            this.setupWarenkorbSubscription();
          } else if (this.activeTab === 'gesuche') {
            this.loadGesucheData();
          } else if (this.activeTab === 'angeboten') {
            this.loadAngebotenData();
          } else if (this.activeTab === 'verkauft') {
            this.loadVerkauftData();
          }
          // Profil-Tab lädt sich selbst
        } else {
          this.loggedIn = false;
          this.userId = null;
          this.resetData();
        }
      });
    },

    resetData() {
      this.gekaufteAngebote = [];
      this.meineGesuche = [];
      this.angeboteneAngebote = [];
      this.createdAngebote = [];
      this.resoldAngebote = [];
      this.cleanupSubscriptions();
    },

    // GEKAUFT METHODS
    setupWarenkorbSubscription() {
      this.cleanupSubscriptions();
      
      this.loadingGekauft = true;
      this.errorGekauft = null;

      console.log("Setting up subscription for user:", this.userId);

      this.unsubscribeWarenkorb = subscribeToWarenkorb(
        this.userId,
        (angebote) => {
          console.log("Warenkorb callback received:", angebote.length, "items");
          this.gekaufteAngebote = angebote;
          this.loadingGekauft = false;
          this.errorGekauft = null;
        }
      );
    },

    cleanupSubscriptions() {
      if (this.unsubscribeWarenkorb) {
        console.log("Cleaning up subscription");
        this.unsubscribeWarenkorb();
        this.unsubscribeWarenkorb = null;
      }
    },

    retryGekauft() {
      if (this.userId) {
        this.setupWarenkorbSubscription();
      }
    },

    requestStatusLabel(status) {
      return {
        aktiv: 'Aktiv',
        erfuellt: 'Erfüllt',
        zurueckgezogen: 'Zurückgezogen',
        abgelaufen: 'Abgelaufen'
      }[status] || status;
    },

    visibleRequestOffers(request) {
      return (request.offers || []).filter(offer =>
        offer.status === 'vorgeschlagen' || offer.id === request.acceptedOfferId
      );
    },

    async loadGesucheData() {
      this.loadingGesuche = true;
      this.errorGesuche = null;
      try {
        const requests = await getMyGesuche();
        this.meineGesuche = await Promise.all(requests.map(async request => ({
          ...request,
          offers: await getGesuchAngebote(request.id)
        })));
      } catch (error) {
        console.error('Fehler beim Laden der Gesuche:', error);
        this.meineGesuche = [];
        this.errorGesuche = 'Die Gesuche konnten nicht geladen werden.';
      } finally {
        this.loadingGesuche = false;
      }
    },

    async withdrawRequest(request) {
      if (!window.confirm(`Gesuch „${request.title}“ wirklich zurückziehen?`)) return;
      try {
        await withdrawGesuch(request.id);
        await this.loadGesucheData();
      } catch (error) {
        window.alert(error.message || 'Das Gesuch konnte nicht zurückgezogen werden.');
      }
    },

    async rejectRequestOffer(offer) {
      try {
        await rejectGesuchAngebot(offer.id);
        await this.loadGesucheData();
      } catch (error) {
        window.alert(error.message || 'Das Angebot konnte nicht abgelehnt werden.');
      }
    },

    async acceptRequestOffer(request, offer) {
      if (offer.test) {
        window.alert('Beispielangebote dienen nur zur Ansicht und können nicht gekauft werden.');
        return;
      }
      if (!window.confirm(`Termin „${offer.title}“ für ${offer.fullPrice} € annehmen und kaufen?`)) return;
      const result = await acceptGesuchAngebot(offer.id);
      if (!result.success) {
        window.alert(result.error);
        return;
      }
      await this.loadGesucheData();
      window.alert(`Das Gesuch „${request.title}“ wurde erfüllt.`);
    },

    async loadAngebotenData() {
      this.loadingAngeboten = true;
      this.errorAngeboten = null;
      try {
        this.angeboteneAngebote = await getAngeboten();
      } catch (error) {
        console.error("Error loading angeboten data:", error);
        this.angeboteneAngebote = [];
        this.errorAngeboten = "Die Angebote konnten nicht geladen werden.";
      } finally {
        this.loadingAngeboten = false;
      }
    },

    // VERKAUFT METHODS
    async loadVerkauftData() {
      if (!this.userId) return;
      
      this.loadingVerkauft = true;
      this.errorVerkauft = null;
      
      try {
        const [created, resold] = await Promise.all([
          getVerkauft1(),
          getVerkauft2()
        ]);
        
        this.createdAngebote = created || [];
        this.resoldAngebote = resold || [];
      } catch (error) {
        console.error("Error loading verkauft data:", error);
        this.errorVerkauft = "Fehler beim Laden der Verkaufsdaten";
      } finally {
        this.loadingVerkauft = false;
      }
    },

    retryVerkauft() {
      this.loadVerkauftData();
    }
  }
}
</script>
<style scoped>
.wrapper {
  max-width: 600px;
  margin: 0 auto;
  padding: 1rem;
  background-color: var(--bg);
}
.my-requests { display: grid; gap: 22px; }
.my-request {
  padding: 18px;
  border: 1px solid var(--soft-border);
  border-radius: var(--card-radius);
  background: var(--surface);
}
.request-summary { display: flex; align-items: flex-start; justify-content: center; gap: 16px; }
.request-status { display: grid; gap: 10px; min-width: 180px; padding: 12px; text-align: left; }
.request-offers { margin-top: 18px; }
@media (max-width: 680px) {
  .request-summary { align-items: center; flex-direction: column; }
}
</style>
