<template>
<!-- eslint-disable -->
  <div class="cnt">
    <div class="modeSwitch sub-mode" role="tablist" aria-label="Termin suchen">
      <button role="tab" :class="{ modeChosen: activeMode === 'offers' }" @click="activeMode = 'offers'">Angebote finden</button>
      <button role="tab" :class="{ modeChosen: activeMode === 'request' }" @click="activeMode = 'request'">Gesuch einstellen</button>
    </div>
  </div>
  <GesuchForm
    v-if="activeMode === 'request'"
    :user="user"
    :initial-criteria="requestCriteria"
    @created="handleRequestCreated"
  />
  <div v-show="activeMode === 'offers'" class="searchDiv">
    <form><div style="display: inline-block;">ab: </div><input v-model="date" type="date"  style="display: inline-block;"><input  type="time" v-model="time" style="display: inline-block;"></form>
    <form><div style="display: inline-block;">bis: </div><input v-model="date2" type="date"  style="display: inline-block;"><input  type="time" v-model="time2" style="display: inline-block;"></form>
    <form><div style="display: inline-block;">Niedrigster Gesamtpreis: </div><input v-model="minPrice" style="display: inline-block;"></form>
    <form><div style="display: inline-block;">Höchster Gesamtpreis: </div><input v-model="maxPrice" style="display: inline-block;"></form>
    <form><div style="display: inline-block;">Region: </div><select v-model="selectedRegion" style="display: inline-block;">
        <option v-for="region in this.regions" :key="region" :value="region">
          {{ region }}
        </option>
      </select></form>
    <form><div style="display: inline-block;">Kategorie: </div><select v-model="selectedCategory" style="display: inline-block;">
        <option v-for="category in this.categories" :key="category" :value="category">
          {{ category }}
        </option>
      </select></form>
    <form><div style="display: inline-block;">Anbieter: </div><select v-model="selectedProvider" style="display: inline-block;">
        <option v-for="provider in this.providers" :key="provider" :value="provider">
          {{ provider }}
        </option>
      </select></form>
      <div @click="filterAngebote" class="modeChosen filtern">Filtern</div>
  </div>
  <div v-if="activeMode === 'offers' && loading" class="result-state result-state--loading">
    Angebote werden geladen …
  </div>
  <div v-else-if="activeMode === 'offers' && errorMsg" class="result-state result-state--error" role="alert">
    <p class="result-state__message">{{ errorMsg }}</p>
    <button class="btn-details" type="button" @click="filterAngebote">Erneut versuchen</button>
  </div>
  <div v-else-if="activeMode === 'offers' && angebote.length === 0" class="result-state result-state--empty request-cta">
    <p class="result-state__message">Keine passenden aktiven Angebote gefunden.</p>
    <button class="btn" type="button" @click="activeMode = 'request'">Gesuch mit diesen Kriterien einstellen</button>
  </div>
  <div v-show="activeMode === 'offers' && !loading && !errorMsg && angebote.length > 0" class="angeboteContainer">
    <Contract v-for="(a,key) in angebote" :key=key :a="a" :inView="0"/>
  </div>

</template>
<script>
/* eslint-disable */
import {} from '@/main';
import {readAngebote, getData} from "../main.js"
import Contract from '../components/Contract.vue';
import GesuchForm from '../components/GesuchForm.vue';
export default {
name: 'BieteView',
components:{
    Contract,
    GesuchForm
},
props: {
  user: {
    type: Object,
    default: null
  }
},
data(){
  const datum = new Date().toISOString().split('T')
  const datum2= new Date("2096-03-25").toISOString().split('T')
  console.log("test")
  console.log(datum2)
    return{

    activeMode: 'offers',
    maxPrice: 10000,
    minPrice:0,
    plz: null,
    date: datum[0],
    time: datum[1].slice(0, 5),
    date2: datum2[0],
    time2: datum2[1].slice(0, 5),
    regions: ["Alle","Bayreuth","Bayreuth Umland"],
    categories:["Alle","Handwerk","Mieten und Leihen","Events","Gastronomie","Sonstiges"],
    providers:["Alle"],
    imageUrl:"https://cdn.pixabay.com/photo/2023/06/21/15/07/butterfly-8079524_1280.jpg",
    angebote:[],
    loading: false,
    errorMsg: null,
    selectedRegion:"Alle",
    selectedCategory:"Alle",
    selectedProvider:"Alle",
    }
},
computed: {
  requestCriteria(){
    return {
      fromDate: this.date,
      fromTime: this.time,
      untilDate: this.date2,
      untilTime: this.time2,
      maxPrice: this.maxPrice,
      region: this.selectedRegion,
      category: this.selectedCategory
    }
  }
},
  async beforeMount(){
    this.filterAngebote()
  },
  methods: {
    handleRequestCreated(){
      this.activeMode = 'offers'
    },
    async filterAngebote(){
      this.loading = true
      this.errorMsg = null
      try {
        const result = await getData(this.maxPrice,this.minPrice,this.selectedRegion,this.selectedCategory,this.date,this.time,this.date2,this.time2)
        const providerNames = [...new Set(result
          .map((angebot) => angebot?.anbieter?.name)
          .filter(Boolean))].sort()

        this.providers = ["Alle", ...providerNames]
        this.angebote = this.selectedProvider === "Alle"
          ? result
          : result.filter((angebot) => angebot?.anbieter?.name === this.selectedProvider)
      } catch (error) {
        console.error('Angebote konnten nicht geladen werden:', error)
        this.angebote = []
        this.errorMsg = 'Die Angebote konnten nicht geladen werden.'
      } finally {
        this.loading = false
      }
    }
  }
}
</script>
<style scoped>
.sub-mode { margin-bottom: 20px; }
</style>
