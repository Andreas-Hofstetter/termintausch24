<template>
  <div>
    <h2>Partnerunternehmen</h2>
    <div v-if="loading" class="loading">Lade Partnerunternehmen...</div>
    <div v-if="error" class="error">{{ error }}</div>
    <div v-if="!loading && partners.length === 0" class="empty-subsection">Keine verifizierten Partner gefunden.</div>
    <div class="anbieter-grid">
      <div v-for="p in partners" :key="p.id" class="partner-card">
        <h3>{{ p.name }}</h3>
        <div v-if="p.verified" class="verified">Verifiziert</div>
        <div v-if="p.hauptsitz">Ort: {{ p.hauptsitz }}</div>
        <p v-if="p.description">{{ p.description }}</p>
        <router-link :to="{ name: 'view-Anbieter', params: { anbieterId: p.id } }" class="btn">Details</router-link>
      </div>
    </div>
  </div>
</template>

<script>
import { getVerifiedAnbieter } from '@/main'
export default{
  name: 'PartnerView',
  data(){
    return{
      partners: [],
      loading: false,
      error: null
    }
  },
  async mounted(){
    await this.loadPartners()
  },
  methods:{
    async loadPartners(){
      this.loading = true
      this.error = null
      try{
        const list = await getVerifiedAnbieter()
        this.partners = list || []
      }catch(e){
        console.error(e)
        this.error = 'Fehler beim Laden der Partner'
      }finally{
        this.loading = false
      }
    }
  }
}
</script>

<style scoped>
.anbieter-grid{
  max-width: 1100px;
  margin: 0 auto;
  display: grid;
  grid-template-columns: 1fr;
  gap: 20px;
  justify-items: center;
  padding: 16px;
}

/* tablet */
@media (min-width: 700px){
  .anbieter-grid{ grid-template-columns: repeat(2, 1fr); }
}

/* desktop */
@media (min-width: 1100px){
  .anbieter-grid{ grid-template-columns: repeat(3, 1fr); }
}

.partner-card{
  background: var(--bg);
  border: 1px solid var(--soft-border);
  padding: 16px;
  border-radius: 12px;
  max-width: 320px;
  width: 100%;
  box-shadow: var(--elev-1);
  transition: transform .12s ease, box-shadow .12s ease;
}
.partner-card:hover{ transform: translateY(-6px); box-shadow: var(--elev-2); }
.partner-card h3{ margin: 0 0 6px 0; font-size: 1.05rem }
.verified{ color: var(--accent-success); font-weight: 800 }
</style>
