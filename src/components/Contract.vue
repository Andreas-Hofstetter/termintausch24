<template>
<!-- eslint-disable -->
    
    <div v-if="showModal" class="modal-overlay">
        <i-card :title="modalData.title" :text="modalData.text" @close="closeModal">
          <template #inputs>
            <div v-if="modalData.showInput" style="width: 100%; margin-bottom: 8px;">
              <input v-model="inputValue" :type="modalData.inputType"
                     :placeholder="modalData.inputPlaceholder" />
            </div>
          </template>
          <template #actions>
            <div>
              <button class="btn-details" @click="closeModal">{{ modalData.cancelText || 'Abbrechen' }}</button>
              <button v-if="modalData.confirmAction" class="btn" @click="modalData.confirmAction" 
                      :disabled="modalData.showInput && !inputValue">
                {{ modalData.confirmText }}
              </button>
            </div>     
          </template>
        </i-card>
    </div>
    <div
      class="contract"
      :class="{
        verkauft: a.status === 'verkauft' && (inView === 2),
        'contract--test': a.test
      }"
    >
      <div v-if="a.test" class="testangebot-banner">beispielangebote</div>
      <span title="Verifiziertes Angebot" v-if="a.verified" >
        <CheckCircle  
        class="verified-icon" 
        style="position: absolute; top: 8px; right: 8px" 
      />
      </span>
      <div v-if="a.marketMode === 'request'" class="targeted-offer">
        Auf Gesuch · {{ requestOfferStatus }}
      </div>
      <div class="contractTitle">{{ this.a.title }}</div>
      <div :class="['category-pill', catKey]" title="Kategorie">
        <component :is="catIcon" class="icon" v-if="catIcon" />
        <span class="category-text">{{ a.category }}</span>
      </div>
        <div>Basispreis der Leistung (€): <span class="contract-price">{{ this.a.basePrice }}</span></div>
        <div>Preis des Terminanspruchs (€): <span class="contract-price">{{ this.a.price }}</span></div>
        <div class="contract-total">Gesamtpreis: {{ this.a.fullPrice }} €</div>
      <div v-if="this.a.startTimestamp">Start: {{ formatTimestamp(this.a.startTimestamp) }} </div>
      <div>Dauer: {{ this.a.dauer }} Stunden</div>
      <div v-if="this.a.soldAt">Verkauft am: {{ soldAtLabel }}</div>
      <div v-if="this.a.source">Ursprung: {{ soldSourceLabel }}</div>
      <div v-if="a.anbieter">
        Anbieter:
        <RouterLink :to="{ name: 'view-Anbieter', params: { anbieterId: a.anbieter.id } }">
          {{ a.anbieter.name }}
        </RouterLink>
        <span v-if="a.nichtGelistetesUnternehmen"> (nicht verifiziert)</span>
      </div>
      <div v-if="this.a.privat">Privates Angebot</div>
      <div v-if="!this.a.privat">Geschäftliches Angebot</div>
      <div>{{ "Region: "+a.region }}</div>
      <div>
  <button class="btn-details" @click="showDetailsModal">Details</button>
        <button v-if="this.inView===0" class="btn" @click="handleBuy">Kaufen</button>
        <button v-if="this.inView===1" class="btn" @click="handleResell">Weiterverkaufen</button>
        <slot></slot>
      </div>
    </div>
  </template>
<script>
/* eslint-disable */
  import {login, updateAngebot, saveOrderSafe} from '@/main';
  import {getAuth} from "firebase/auth";
  import "../assets/carticon.png"
  import router from '@/router';
import ICard from './iCard.vue'
import { CheckCircle, Hammer, Key as LucideKey, Ticket, Utensils, Tag } from 'lucide-vue-next'
  export default {
    name: 'AngebotTemplate',
    components:{
      ICard,
      Hammer, LucideKey, Ticket, Utensils, Tag, CheckCircle
    },
    props: {
      a:Object,
      inView:Number
    },
    data(){
      return{
        inputValue: null,//for resell price
        showModal: false,
        modalData: {}
      }
    },
    computed: {
      catKey(){
        if(!this.a||!this.a.category) return 'sonstiges'
        const c=this.a.category.toString().toLowerCase()
        if(c.includes('handwerk')) return 'handwerk'
        if(c.includes('mieten')||c.includes('leihen')) return 'mieten'
        if(c.includes('event')) return 'events'
        if(c.includes('gastronomie')) return 'gastronomie'
        return 'sonstiges'
      },
      catIcon(){
        switch(this.catKey){
          case 'handwerk': return Hammer
          case 'mieten': return LucideKey
          case 'events': return Ticket
          case 'gastronomie': return Utensils
          default: return Tag
        }
      },
      soldAtLabel(){
        if(!this.a||!this.a.soldAt) return ''
        const soldAt = this.a.soldAt && typeof this.a.soldAt.toDate === 'function'
          ? this.a.soldAt.toDate()
          : new Date(this.a.soldAt)
        return soldAt.toLocaleString()
      },
      soldSourceLabel(){
        if(!this.a||!this.a.source) return ''
        return this.a.source === 'resold' ? 'Weiterverkauft' : 'Erstverkauf'
      },
      isCustomerTransfer(){
        return this.a?.creatorType === 'kunde' ||
          this.a?.kundenangebot === true ||
          (Array.isArray(this.a?.oldBesitzer) && this.a.oldBesitzer.length > 0)
      },
      transactionNotice(){
        const saleNotice = 'Verkauft wird der Anspruch auf den Termin. Der vollständige Gesamtpreis ist an den Verkäufer zu zahlen. Die Zahlungsabwicklung erfolgt außerhalb dieser Plattform direkt zwischen Käufer und Verkäufer.'
        return this.isCustomerTransfer
          ? `${saleNotice} Der Dienstleister wird weiterhin vom ursprünglichen Kunden bezahlt, nicht vom Käufer.`
          : saleNotice
      },
      requestOfferStatus(){
        return {
          vorgeschlagen: 'Entscheidung offen',
          verkauft: 'Angenommen',
          abgelehnt: 'Abgelehnt'
        }[this.a?.status] || this.a?.status || ''
      }
    },
    methods: {
      formatTimestamp(value){
        if(!value) return ''
        return typeof value.toDate === 'function'
          ? value.toDate().toLocaleString()
          : new Date(value).toLocaleString()
      },
      closeModal(){
        this.showModal = false
        this.inputValue = null
      },

      showDetailsModal(){
        console.log("Details anzeigen")
        this.modalData = {
          title: this.a.title,
          text: `${this.a.more}\n\n${this.transactionNotice}`,
          confirmText: 'Schließen',
        }
        this.showModal = true
      },
      async handleBuy(){ 
        if(this.a?.test){
          window.alert('Beispielangebote dienen nur zur Ansicht und können nicht gekauft werden.')
          return
        }
        if(getAuth().currentUser===null){ 
          if(confirm("Sie sind nicht eingeloggt! Jetzt einloggen?")){
            await login() 
          }
        } else {
          this.modalData = {
            title: 'Kauf bestätigen',
            text: `Möchten Sie den Termin '${this.a.title}' für ${this.a.fullPrice}€
            (${this.a.price}€ für den Terminanspruch + ${this.a.basePrice}€ Leistungspreis)
            kaufen? ${this.transactionNotice} Sie stimmen außerdem den Bedingungen unter "Details" zu.`,
            confirmText: 'Kaufen',
            confirmAction: this.confirmBuy
          }
          this.showModal = true
        }
      },
      
      async confirmBuy(){
        this.closeModal()
        if(this.a?.test){
          window.alert('Beispielangebote dienen nur zur Ansicht und können nicht gekauft werden.')
          return
        }
        try{
          const result = await saveOrderSafe(this.a.id)
          if(result.success){
            console.log("Kauf erfolgreich!")
            router.push("/meins")
          } else {
            alert(result.error)
          }
        } catch(e) {
          alert("Fehler beim Kauf: "+e)
        }
      },

      handleResell(){
        this.modalData = {
          title: 'Termin weiterverkaufen',
          text: 'Geben Sie den Preis für den Terminanspruch ein. Beim Verkauf erhalten Sie den vollständigen Gesamtpreis vom Käufer. Die Zahlungspflicht gegenüber dem Dienstleister bleibt beim ursprünglichen Kunden.',
          showInput: true,
          inputType: 'number',
          inputPlaceholder: 'Verkaufspreis in €',
          confirmText: 'Verbindlich verkaufen',
          confirmAction: this.confirmResell
        }
        this.inputValue = null
        this.showModal = true
      },

      async confirmResell(){
        const user = getAuth().currentUser
        const normalizedPrice = parseFloat(this.inputValue)
        
        if (isNaN(normalizedPrice)) {
          alert("Bitte geben Sie einen gültigen Preis ein.");
          return;
        }

        this.closeModal()
        
        if(user){
          const angebot = { ...this.a, price: normalizedPrice};
          if(!angebot.oldBesitzer){angebot.oldBesitzer=[]}
          angebot.oldBesitzer.push(angebot.besitzer)
          if(!angebot.oldPrices){angebot.oldPrices=[]}
          angebot.oldPrices.push(normalizedPrice)
          angebot.status="angeboten"
          await updateAngebot(this.a.id, angebot)
        }
      }
    }
  }
</script>

<style scoped>
.contract--test {
  padding-top: 58px;
}

.testangebot-banner {
  position: absolute;
  inset: 0 0 auto;
  margin: 0 !important;
  padding: 9px 14px;
  border-bottom: 2px solid #dc2626;
  border-radius: var(--card-radius) var(--card-radius) 0 0;
  background: #fff1f2;
  color: #dc2626;
  font-size: 1rem;
  font-weight: 900;
  letter-spacing: 0.16em;
  line-height: 1.2;
  text-align: center;
  text-transform: uppercase;
}

.targeted-offer {
  display: inline-flex;
  margin: 0 0 8px;
  padding: 3px 8px;
  border-radius: 999px;
  background: rgba(112, 106, 228, 0.08);
  color: var(--primary-600);
  font-size: 0.78rem;
  font-weight: 800;
}
</style>
