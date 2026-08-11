<template>
  <p3 id="testbanner">Website im Testmodus, Angebote sind (noch) nicht echt!</p3>
  <nav class="nav1 nav-card">
    <div class="nav-brand">
      <img class="brand-logo" src="/favicon2.ico" alt="Futures Logo" />
    </div>
    <div class="nav-links">
      <router-link to="/">Home</router-link>
      <router-link to="/meins">Meins</router-link>
      <router-link to="/uebertragbarkeit">Übertragbarkeit</router-link>
      <router-link to="/about">About</router-link>
      <router-link to="/rechtliches">Rechtliches</router-link>
      <router-link to="/kontakt">Kontakt</router-link>
    </div>
    <div class="nav-actions">
      <button type="button" class="mobile-toggle" @click="toggleMobileMenu" :aria-expanded="showMobileMenu">
        {{ showMobileMenu ? '✕' : '☰' }}
      </button>
      <template v-if="user">
        <button class="btn btn-logout" @click="logoutUser">Logout</button>
      </template>
      <button v-else class="btn btn-login" @click="loginUser">Login</button>
      
    </div>
  </nav>

  <div v-if="showMobileMenu" class="mobile-nav" @click.self="closeMobileMenu">
    <router-link @click="closeMobileMenu" to="/">Home</router-link>
    <router-link @click="closeMobileMenu" to="/meins">Meins</router-link>
    <router-link @click="closeMobileMenu" to="/uebertragbarkeit">Übertragbarkeit</router-link>
    <router-link @click="closeMobileMenu" to="/about">About</router-link>
    <router-link @click="closeMobileMenu" to="/rechtliches">Rechtliches</router-link>
    <router-link @click="closeMobileMenu" to="/kontakt">Kontakt</router-link>
  </div>

  <main class="app-content">
  <router-view v-slot="{ Component }">
    <component :is="Component" :user="user" />
  </router-view>
</main>
</template>

<script>
import { login, logout, auth } from '@/main'
import { onAuthStateChanged } from 'firebase/auth'

export default {
  data() {
    return {
      user: auth.currentUser,
      showMobileMenu: false
    }
  },
  mounted() {
    onAuthStateChanged(auth, (user) => {
      this.user = user
    })
  },
  
  methods: {
    toggleMobileMenu() {
      console.log('toggleMobileMenu clicked — current:', this.showMobileMenu)
      this.showMobileMenu = !this.showMobileMenu
    },
    closeMobileMenu() {
      this.showMobileMenu = false
    },
    async loginUser() {
      const loggedInUser=await login()
      if (loggedInUser) {
        this.user = loggedInUser
      }
    },
    async logoutUser() {
      await logout()
      this.closeMobileMenu()
    }
  }
}
</script>

<style scoped>
#testbanner{
  display: block;
  width: 100%;
  padding: 7px 12px;
  color: #b42318;
  background: #fff4f2;
  text-align: center;
  font-size: 0.82rem;
  font-weight: bold;
  overflow-wrap: anywhere;
}
.nav1 {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 14px 18px;
  background: linear-gradient(180deg, var(--surface), #ffffffcc);
  border: 1px solid var(--soft-border);
  border-radius: var(--card-radius);
  box-shadow: var(--elev-1);
  margin: 0 auto;
}
.nav-brand {
  flex: 0 0 auto;
  width: 50px;
}
.brand-logo {
  width: 100%;
  height: auto;
}
.nav-links {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  align-items: center;
  justify-content: flex-start;
  flex: 1 1 auto;
}
.nav-links a {
  color: var(--text);
  text-decoration: none;
  padding: 10px 14px;
  border-radius: 10px;
  font-weight: 700;
  transition: none;
  background: transparent;
  color: var(--text);
}
.nav-links a.router-link-exact-active,
.nav-links a.router-link-active {
  background: var(--primary);
  color: white;
  box-shadow: 0 6px 18px rgba(67,56,202,0.08);
}
.nav-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
  justify-content: flex-end;
  margin-left: auto;
  flex: 0 0 auto;
}

.btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 0.72rem 1rem;
  border-radius: 10px;
  font-weight: 700;
  border: none;
  cursor: pointer;
  transition: transform .14s ease, box-shadow .14s ease, background .14s ease;
}
.btn-login {
  background: var(--primary);
  color: white;
  box-shadow: 0 8px 20px rgba(79,70,229,0.12);
}
.btn-login:hover {
  transform: translateY(-1px);
  box-shadow: 0 10px 28px rgba(79,70,229,0.16);
  background: var(--primary-600);
}
.btn-logout {
  background: transparent;
  color: var(--primary-600);
  border: 1px solid rgba(67,56,202,0.12);
}
.btn-logout:hover {
  background: var(--primary-600);
  color: white;
}
.mobile-toggle {
  display: none;
  width: 42px;
  height: 42px;
  align-items: center;
  justify-content: center;
  border-radius: 12px;
  border: 1px solid var(--soft-border);
  background: var(--bg);
  color: var(--primary);
  font-size: 1.25rem;
  cursor: pointer;
  align-self: center;
}
.mobile-nav {
  position: fixed;
  top: calc(var(--nav-height, 64px) + 8px);
  left: 50%;
  right: auto;
  transform: translateX(-50%);
  width: min(92%, 520px);
  padding: 16px;
  background: var(--bg);
  border-radius: 18px;
  border: 1px solid var(--soft-border);
  box-shadow: var(--elev-2);
  z-index: 999;
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.mobile-nav a {
  display: block;
  padding: 12px 14px;
  border-radius: 12px;
  color: var(--text);
  text-decoration: none;
  font-weight: 700;
  background: transparent;
}
.mobile-nav a.router-link-exact-active, .mobile-nav a.router-link-active {
  background: var(--primary);
  color: white;
  box-shadow: 0 6px 18px rgba(67,56,202,0.08);
}
.mobile-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  justify-content: flex-start;
}
.app-content {
  
  padding: 20px 18px 28px;
  max-width: 1200px;
  margin: 0 auto;
  text-align: center;
}
@media (max-width: 780px) {
  .nav-links a:nth-last-child(-n+1) {
    display: none;
  }
  .mobile-toggle {
    display: inline-flex;
  }
}
@media (max-width: 720px) {
  .nav-links a:nth-last-child(-n+2) {
    display: none;
  }

}
@media (max-width: 660px) {
  .nav-links a:nth-last-child(-n+3) {
    display: none;
  }
}
@media (max-width: 600px) {
  .nav-links a:nth-last-child(-n+4) {
    display: none;
  }
 
}

@media (max-width: 520px) {
  .nav1 {
    width: calc(100% - 16px);
    padding: 10px 12px;
  }

  .nav-links {
    display: none;
  }

  .nav-actions {
    flex-wrap: nowrap;
  }
}


</style>
