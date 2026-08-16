<!-- Geschrieben von claude -->
<template>
    <!-- Loading Anbieter Data -->
    <div v-if="loading" class="loading">
        Lade Anbieter-Daten...
    </div>
    <!-- Error State -->
    <div v-if="error" class="error">
        {{ error }}
        <button @click="retry" class="btn-retry">Erneut versuchen</button>
    </div>
    <!-- Anbieter Content -->
    <div class="anbieter" v-if="anbieter && !loading">
        <h2>{{ anbieter.name }}
            <span title="Verifizierter Anbieter" v-if="anbieter.verified" class="verified-provider">
                <CheckCircle class="verified-icon" />
            </span>
        </h2>
        
        <div>Id: {{ anbieterId }}</div>
        <div>Hauptsitz: {{ anbieter.hauptsitz }}</div>
        <div>Email: {{ anbieter.email }}</div>
        <div>Telefonnummer: {{ anbieter.telefon }}</div>  
        <br>  
        <!-- Comment Section -->
        <div class="comment-section">
            <!-- Auth Checking -->
            <div v-if="authChecking" class="loading">
                Prüfe Login-Status...
            </div>            
            <!-- Not Logged In -->
            <div v-else-if="!loggedIn" class="login-prompt">
                <button class="btn btn-login" @click="handleLogin" :disabled="loggingIn">
                    {{ loggingIn ? 'Wird eingeloggt...' : 'Zum Kommentieren einloggen' }}
                </button>
            </div>            
            <!-- Logged In - Comment Form -->
            <div v-else class="comment-form">
                <input 
                    v-model="comment" 
                    placeholder="Hier Kommentieren"
                    @keyup.enter="submitComment"
                >
                <button 
                    class="btn" 
                    @click="submitComment"
                    :disabled="!comment || commenting"
                >
                    {{ commenting ? 'Sendet...' : 'Senden' }}
                </button>
            </div>
        </div>        
        <!-- Comments Display -->
        <div class="commentContainer">
            <Comment v-for="(c,ckey) in anbieter.comments" :key="ckey" :comment="c"/>
        </div>
    </div>
    <div v-if="errorMsg" class="error">{{ errorMsg }}</div>
</template>

<script>
import { getAuth, onAuthStateChanged } from "firebase/auth";
import { commentAnbieter, getAnbieter, login } from '@/main';
import Comment from '@/components/Comment.vue';
import { CheckCircle } from "lucide-vue-next";

export default {
    name: 'AnbieterView',
    components: { Comment,CheckCircle },
    data() {
        return {
            // Data States
            anbieter: null,
            anbieterId: null,
            loading: true,
            error: null,
            
            // Auth States
            authChecking: true,
            loggedIn: false,
            loggingIn: false,
            
            // Comment States
            comment: '',
            commenting: false,

            errorMsg:null
        }
    },
    mounted() {
        this.initAuthListener();
        this.loadAnbieter();
    },
    methods: {
        initAuthListener() {
            const auth = getAuth();
            onAuthStateChanged(auth, (user) => {
                this.authChecking = false;
                this.loggedIn = !!user;
                this.loggingIn = false;
            });
        },

        async loadAnbieter() {
            try {
                this.loading = true;
                this.error = null;
                this.anbieterId = this.$route.params.anbieterId;
                
                const anbieterData = await getAnbieter(this.anbieterId);
                if (!anbieterData) {
                    throw new Error('Anbieter nicht gefunden');
                }
                this.anbieter = anbieterData;
            } catch (error) {
                console.error('Error loading anbieter:', error);
                this.error = 'Fehler beim Laden der Anbieter-Daten';
            } finally {
                this.loading = false;
            }
        },

        async handleLogin() {
            try {
                this.loggingIn = true;
                await login();
            } catch (error) {
                this.loggingIn = false;
            }
        },

        async submitComment() {
            if (!this.comment.trim()) return;
            try {
                this.commenting = true;
                // if(this.comment.length > 500) {
                //     this.errorMsg="Kommentar zu lang! Maximal 500 Zeichen."
                //     return;
                // }
                await commentAnbieter(this.anbieterId, this.comment);
                this.comment = '';
                // Reload anbieter to show new comment
                await this.loadAnbieter();
            } catch (error) {
                console.error('Comment error:', error);
                this.errorMsg="Fehler beim Senden des Kommentars."
            } finally {
                this.commenting = false;
            }
        },

        retry() {
            this.loadAnbieter();
        }
    },
    
    watch: {
        '$route'() {
            this.loadAnbieter();
        }
    }
}
</script>
