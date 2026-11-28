<template>
<!-- eslint-disable -->
  <div class="page-shell">
    <header class="page-intro">
    <h2>TerminTausch24 - Weil Zeit Geld ist</h2>
    <p>
      TerminTausch24 ist ein digitaler Marktplatz für verfügbare Zeitfenster. 
      Ob Werkstatttermin, Handwerkerleistung, Restaurantbesuch oder Mietgerät – 
      manchmal braucht man einen Termin dringend, während dieser für andere leicht entbehrlich ist oder sogar gar nicht wahrgenommen werden kann.
    </p>
    <p>
      Unsere Plattform bietet eine einfache Möglichkeit, solche Termine weiterzugeben oder zu übernehmen.
      Die vom Dienstleister gestellten Bedingungen müssen dabei eingehalten werden.
    </p>
    </header>
    <aside class="disclaimer" role="note">
      <strong>Wichtig zum Kauf:</strong> Verkauft wird der Anspruch auf den Termin.
      Der Käufer zahlt den Gesamtpreis (Terminpreis + Basispreis) an den Verkäufer.
      Der Dienstleister erhält sein Geld weiterhin vom ursprünglichen Kunden und nicht vom Käufer.
      TerminTausch24 wickelt keine Zahlungen ab. Die Zahlungsabwicklung erfolgt außerhalb
      dieser Plattform direkt zwischen Käufer und Verkäufer.
    </aside>
    <div class="cnt">
      <div class="modeSwitch" role="tablist" aria-label="Mehrwert für verschiedene Gruppen">
        <button role="tab" @click="setActiveTab('kaeufer')" :class="{modeChosen: activeTab === 'kaeufer'}">Käufer</button>
        <button role="tab" @click="setActiveTab('verkaeufer')" :class="{modeChosen: activeTab === 'verkaeufer'}">Verkäufer</button>
        <button role="tab" @click="setActiveTab('dienstleister')" :class="{modeChosen: activeTab === 'dienstleister'}">Dienstleister</button>
      </div>
    </div>

    <!-- Käufer -->
    <div v-if="activeTab === 'kaeufer'" class="about-content">
      <h3>Vorteile für Käufer</h3>
      <div class="benefit-grid">
        <div class="benefit-card">
          <h4>⚡ Sofortige Verfügbarkeit</h4>
          <p>Erhalten Sie kurzfristig Termine, die normalerweise wochenlang ausgebucht sind.</p>
        </div>
        <div class="benefit-card">
          <h4>💰 Einfacher Preisvergleich</h4>
          <p>Zahlen Sie marktgerechte Preise für dringend benötigte Termine.</p>
        </div>
        <div class="benefit-card">
          <h4>🎯 Zielgerichtete Suche</h4>
          <p>Filtern Sie nach Region, Kategorie, Preis und Zeitraum - finden Sie genau was Sie brauchen.</p>
        </div>
        <div class="benefit-card">
          <h4>🔄 Weiterverkaufsmöglichkeit</h4>
          <p>Auch gekaufte Termine können Sie bei Bedarf wieder weiterverkaufen.</p>
        </div>
      </div>
    </div>

    <!-- Verkäufer -->
    <div v-if="activeTab === 'verkaeufer'" class="about-content">
      <h3>Vorteile für Verkäufer</h3>
      <div class="benefit-grid">
        <div class="benefit-card">
          <h4>💸 Geld statt Verlust</h4>
          <p>Verwandeln Sie schwer wahrnehmbare oder nicht dringend benötigte Termine in Geld statt sie verfallen zu lassen.</p>
        </div>
        <div class="benefit-card">
          <h4>📱 Flexibilität</h4>
          <p>Reagieren Sie spontan auf Planänderungen - jederzeit und überall.</p>
        </div>
        <div class="benefit-card">
          <h4>✅ Rechtssicherer Verkauf</h4>
          <p>bestätigte Termine von unseren Partnerdienstleisters sind garantiert weiterveräußerbar</p>
        </div>
      </div>
    </div>

    <!-- Dienstleister -->
    <div v-if="activeTab === 'dienstleister'" class="about-content">
      <h3>Vorteile für Dienstleister</h3>
      <div class="benefit-grid">
        <div class="benefit-card">
          <h4>📈 Weniger Ausfälle</h4>
          <p>Reduzieren Sie No-Shows und kurzfristige Absagen durch motivierte Ersatzkunden.</p>
        </div>
        <div class="benefit-card">
          <h4>💼 Optimale Auslastung</h4>
          <p>Füllen Sie freie Termine - maximieren Sie Ihre Kapazitäten.</p>
        </div>
        <div class="benefit-card">
          <h4>🎯 Neue Kunden</h4>
          <p>Erreichen Sie Kunden, die Ihre Dienstleistung sonst nie probiert hätten.</p>
        </div>
        <div class="benefit-card">
          <h4>👍 Höhere Kundenzufriedenheit</h4>
          <p>Bieten Sie Ihren Kunden mehr Flexibilität und steigern Sie damit den Mehrwert Ihrer Dienstleistung.</p>
        </div>
        <div class="benefit-card">
          <h4>💡 Zusatzeinnahmen</h4>
          <p>Stellen Sie selbst Premium-Termine mit hoher Nachfrage zu höheren Preisen ein.</p>
        </div>
      </div>
    </div>

    <div class="about-footer">
      <p><strong>Das Ergebnis:</strong> Eine effiziente Allokation von Zeitfenstern, die Verschwendung vermeidet.</p>
    </div>
  </div>
</template>

<script>
export default {
  name: 'AboutView',
  data() {
    return {
      activeTab: 'kaeufer'
    }
  },
  methods: {
    setActiveTab(tab) {
      this.activeTab = tab;
    }
  }
}
</script>
