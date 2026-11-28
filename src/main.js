/* eslint-disable */
import { createApp } from 'vue'
import './assets/styles/main.css'
import App from './App.vue'
import router from './router'
import { getAnalytics } from "firebase/analytics";
import { firebaseConfig } from './firebase-config.js';
import { initializeApp } from 'firebase/app'
import {getDownloadURL, getStorage, listAll, ref,uploadBytes} from "firebase/storage"
import { GoogleAuthProvider,getAuth, signInWithPopup, signOut, onAuthStateChanged, setPersistence, browserLocalPersistence, browserSessionPersistence} from 'firebase/auth';
import { getFirestore,arrayUnion,onSnapshot, arrayRemove,doc,getDoc, addDoc,setDoc, collection, getDocs, FieldPath, query, where, GeoPoint, orderBy,updateDoc, deleteDoc, runTransaction  } from 'firebase/firestore'///lite';
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
// Initialize Firebase
const app = initializeApp(firebaseConfig);
export const auth = getAuth();
export const db = getFirestore(app)
const storage = getStorage()
const storageRef = ref(storage)
const analytics = getAnalytics(app);

export function getUserId(){
  const auth = getAuth();
  const userId = auth.currentUser ? auth.currentUser.uid : null;
  return userId;
}

function buildSoldRecord(angebotId, angebot, buyerId) {
  const price = parseFloat(angebot.price) || 0;
  const basePrice = parseFloat(angebot.basePrice) || 0;
  const fullPrice = parseFloat(angebot.fullPrice) || price + basePrice;
  const source = angebot.oldBesitzer && angebot.oldBesitzer.length > 0 ? 'resold' : 'created';

  return {
    offerId: angebotId,
    seller: angebot.besitzer || angebot.creator || null,
    buyer: buyerId,
    source,
    price,
    basePrice,
    fullPrice,
    title: angebot.title || '',
    category: angebot.category || '',
    region: angebot.region || '',
    startTimestamp: angebot.startTimestamp || null,
    dauer: angebot.dauer || 0,
    status: 'verkauft',
    soldAt: new Date()
  };
}

export async function login(){
  const auth = getAuth(); 
  if(auth.currentUser){return auth.currentUser}else{
    const provider = new GoogleAuthProvider();
    console.log(provider)
    try{
      await setPersistence(auth,browserSessionPersistence)
      const res=await signInWithPopup(auth,provider)
      alert("Willkommen, "+res.user.displayName)
      return res.user
    }catch(err){alert(`Login fehlgeschlagen! Fehler: ${err}`);console.log(err)}
  }
}

export async function logout(){
  try{
    await signOut(auth)
  }catch(err){
    console.error('Logout fehlgeschlagen', err)
    alert('Logout fehlgeschlagen')
  }
}

//TODO: allgemeines Problem: angebote nicht aktuell=>gleichzeitige Order möglich!
export async function writeAngebot(angebot,status,newProvider){
  try {
    angebot.status=status

    if (angebot.creatorType === 'kunde') {
      if (angebot.nichtGelistetesUnternehmen === true) {
        const requiredProfileFields = ['name', 'email', 'hauptsitz', 'telefon']
        const profileIncomplete = requiredProfileFields.some(
          field => !newProvider?.[field]?.trim()
        )
        if (profileIncomplete) {
          throw new Error('Das Dienstleisterprofil muss vollständig sein.')
        }
        const providerRef = doc(collection(db, 'anbieter'))
        const offerRef = doc(collection(db, 'angebote'))
        await runTransaction(db, async transaction => {
          transaction.set(providerRef, {
            name: newProvider.name.trim(),
            email: newProvider.email.trim(),
            hauptsitz: newProvider.hauptsitz.trim(),
            telefon: newProvider.telefon.trim(),
            creator: angebot.creator,
            verified: false
          })
          transaction.set(offerRef, {
            ...angebot,
            anbieter: { id: providerRef.id, name: newProvider.name.trim() }
          })
        })
        return offerRef
      }

      const providerId = angebot.anbieter?.id
      if (!providerId) {
        throw new Error('Für ein Kundenangebot muss ein Unternehmen ausgewählt sein.')
      }

      const offerRef = doc(collection(db, 'angebote'))
      await runTransaction(db, async (transaction) => {
        const providerRef = doc(db, 'anbieter', providerId)
        const providerSnapshot = await transaction.get(providerRef)
        if (!providerSnapshot.exists()) {
          throw new Error('Das ausgewählte Unternehmen existiert nicht mehr.')
        }

        const provider = providerSnapshot.data()
        const allowedTransferability = [
          'termine_uebertragbar',
          'termine_teilweise_uebertragbar'
        ]
        if (!allowedTransferability.includes(provider.uebertragbarkeit)) {
          throw new Error('Das ausgewählte Unternehmen erlaubt keine Terminübertragung mehr.')
        }

        transaction.set(offerRef, {
          ...angebot,
          anbieter: {
            id: providerSnapshot.id,
            name: provider.name
          }
        })
      })
      console.log('Document written with ID: ', offerRef.id)
      return offerRef
    }

    const docRef = await addDoc(collection(db, "angebote"), angebot);
    console.log("Document written with ID: ", docRef.id);
    return docRef
  } catch (e) {
    alert("Fehler beim Speichern")
    console.error("Error adding document: ", e);
    throw e
  }
} 
export async function getData(maxPrice,minPrice,region,category,date1,time1,date2,time2) {
  //gets angebote on home page
  maxPrice= parseFloat(maxPrice)
  minPrice= parseFloat(minPrice)
  const angeboteCol=collection(db, "angebote");
  let angeboteQ=null;
  let constraints = [
    where("fullPrice", "<=", parseFloat(maxPrice)),
    where("fullPrice", ">=", parseFloat(minPrice)),
    where("status","==","angeboten"),
    where("startTimestamp", ">=", new Date(`${date1}T${time1}`)),
    where("startTimestamp", "<=", new Date(`${date2}T${time2}`)),
    orderBy("fullPrice","asc")
  ];
  if (region !== "Alle") {
    constraints.push(where("region", "==", region));
  }
  if (category !== "Alle") {
    constraints.push(where("category", "==", category));
  }
  angeboteQ = query(angeboteCol,...constraints)
  try{
    const angeboteSnapshot = await getDocs(angeboteQ);
    let angeboteDaten=[]
    angeboteSnapshot.forEach((doc)=>{
      const dataWithId=doc.data()
      dataWithId.id=doc.id
          angeboteDaten.push(dataWithId)
      })
    return angeboteDaten;
  }catch(e){alert(e);console.log(e)}
}

function toDate(value) {
  if (!value) return null
  return typeof value.toDate === 'function' ? value.toDate() : new Date(value)
}

export async function writeGesuch(gesuch) {
  const userId = getUserId()
  if (!userId) throw new Error('Bitte loggen Sie sich zuerst ein.')

  const request = {
    ...gesuch,
    creatorId: userId,
    status: 'aktiv',
    createdAt: new Date()
  }
  return addDoc(collection(db, 'gesuche'), request)
}

export async function getGesuche(filters = {}) {
  const snapshot = await getDocs(query(
    collection(db, 'gesuche'),
    where('status', '==', 'aktiv')
  ))
  const now = new Date()
  const minBudget = Number(filters.minBudget) || 0
  const appointmentDate = filters.appointmentDate ? new Date(filters.appointmentDate) : null

  return snapshot.docs
    .map(docSnap => ({ ...docSnap.data(), id: docSnap.id }))
    .filter(gesuch => {
      const windowEnd = toDate(gesuch.windowEnd)
      return windowEnd && windowEnd >= now &&
        (!filters.region || filters.region === 'Alle' || gesuch.region === filters.region) &&
        (!filters.category || filters.category === 'Alle' || gesuch.category === filters.category) &&
        (!appointmentDate || (appointmentDate >= toDate(gesuch.windowStart) && appointmentDate <= windowEnd)) &&
        (gesuch.priceOpen === true || Number(gesuch.maxFullPrice) >= minBudget)
    })
    .sort((a, b) => toDate(a.windowStart) - toDate(b.windowStart))
}

export async function getMyGesuche() {
  const userId = getUserId()
  if (!userId) return []
  const snapshot = await getDocs(query(
    collection(db, 'gesuche'),
    where('creatorId', '==', userId)
  ))
  return snapshot.docs
    .map(docSnap => ({ ...docSnap.data(), id: docSnap.id }))
    .sort((a, b) => toDate(b.createdAt) - toDate(a.createdAt))
}

export async function getGesuchAngebote(gesuchId) {
  const userId = getUserId()
  if (!userId) return []
  const snapshot = await getDocs(query(
    collection(db, 'angebote'),
    where('requestId', '==', gesuchId),
    where('recipientId', '==', userId)
  ))
  return snapshot.docs
    .map(docSnap => ({ ...docSnap.data(), id: docSnap.id }))
}

export async function withdrawGesuch(gesuchId) {
  const userId = getUserId()
  if (!userId) throw new Error('Bitte loggen Sie sich zuerst ein.')
  const gesuchRef = doc(db, 'gesuche', gesuchId)
  const snapshot = await getDoc(gesuchRef)
  if (!snapshot.exists() || snapshot.data().creatorId !== userId) {
    throw new Error('Gesuch nicht gefunden.')
  }
  if (snapshot.data().status !== 'aktiv') {
    throw new Error('Nur aktive Gesuche können zurückgezogen werden.')
  }
  await updateDoc(gesuchRef, { status: 'zurueckgezogen', closedAt: new Date() })
  await closeOutstandingRequestOffers(gesuchId)
}

export async function rejectGesuchAngebot(angebotId) {
  const userId = getUserId()
  if (!userId) throw new Error('Bitte loggen Sie sich zuerst ein.')
  const angebotRef = doc(db, 'angebote', angebotId)
  const snapshot = await getDoc(angebotRef)
  if (!snapshot.exists()) throw new Error('Angebot nicht gefunden.')
  const angebot = snapshot.data()
  if (angebot.recipientId !== userId || angebot.status !== 'vorgeschlagen') {
    throw new Error('Dieses Angebot kann nicht abgelehnt werden.')
  }
  await updateDoc(angebotRef, { status: 'abgelehnt', rejectedAt: new Date() })
}

export async function acceptGesuchAngebot(angebotId) {
  const userId = getUserId()
  if (!userId) throw new Error('Bitte loggen Sie sich zuerst ein.')
  let acceptedRequestId = null

  try {
    await runTransaction(db, async transaction => {
      const angebotRef = doc(db, 'angebote', angebotId)
      const angebotSnapshot = await transaction.get(angebotRef)
      if (!angebotSnapshot.exists()) throw new Error('Angebot nicht gefunden.')

      const angebot = angebotSnapshot.data()
      if (angebot.test) {
        throw new Error('Beispielangebote dienen nur zur Ansicht und können nicht gekauft werden.')
      }
      if (!angebot.requestId || angebot.recipientId !== userId || angebot.status !== 'vorgeschlagen') {
        throw new Error('Dieses Angebot ist nicht mehr verfügbar.')
      }
      if (angebot.creator === userId) throw new Error('Das eigene Angebot kann nicht gekauft werden.')
      acceptedRequestId = angebot.requestId

      const gesuchRef = doc(db, 'gesuche', angebot.requestId)
      const gesuchSnapshot = await transaction.get(gesuchRef)
      if (!gesuchSnapshot.exists()) throw new Error('Gesuch nicht gefunden.')

      const gesuch = gesuchSnapshot.data()
      if (gesuch.creatorId !== userId || gesuch.status !== 'aktiv') {
        throw new Error('Das Gesuch ist nicht mehr aktiv.')
      }

      transaction.update(angebotRef, {
        status: 'verkauft',
        besitzer: userId,
        soldAt: new Date()
      })
      transaction.update(gesuchRef, {
        status: 'erfuellt',
        acceptedOfferId: angebotId,
        closedAt: new Date()
      })

      const soldRef = doc(collection(db, 'verkaufteAngebote'))
      transaction.set(soldRef, {
        ...buildSoldRecord(angebotId, angebot, userId),
        requestId: angebot.requestId
      })
    })
    if (acceptedRequestId) await closeOutstandingRequestOffers(acceptedRequestId, angebotId)
    return { success: true }
  } catch (error) {
    console.error('Gesuchsangebot konnte nicht angenommen werden:', error)
    return { success: false, error: error.message || error.toString() }
  }
}

async function closeOutstandingRequestOffers(requestId, exceptOfferId = null) {
  const userId = getUserId()
  if (!userId) return
  try {
    const snapshot = await getDocs(query(
      collection(db, 'angebote'),
      where('requestId', '==', requestId),
      where('recipientId', '==', userId)
    ))
    const updates = snapshot.docs
      .filter(docSnap => docSnap.id !== exceptOfferId && docSnap.data().status === 'vorgeschlagen')
      .map(docSnap => updateDoc(docSnap.ref, {
        status: 'abgelehnt',
        rejectedAt: new Date()
      }))
    await Promise.all(updates)
  } catch (error) {
    console.error('Offene Terminangebote konnten nicht vollständig geschlossen werden:', error)
  }
}
export function subscribeToWarenkorb(userId,callback){ //Echtzeit-Updates des Warenkorbs (Geschrieben von claude)

  if (!userId) {
    callback([]); // Leeres Array wenn kein User
    return () => {}; // Dummy unsubscribe
  }
    const q = query(
    collection(db, "angebote"),
    where("status", "==", "verkauft"),
    where("besitzer", "==", userId)
  );

  // onSnapshot gibt automatisch eine unsubscribe-Funktion zurück
  const unsubscribe = onSnapshot(q, 
    (querySnapshot) => {
      const angebote = [];
      querySnapshot.forEach((doc) => {
        const dataWithId = doc.data();
        dataWithId.id = doc.id;
        angebote.push(dataWithId);
      });
      
      console.log("Warenkorb aktualisiert:", angebote.length, "Artikel");
      callback(angebote); // Vue Component wird automatisch updated
    },
    (error) => {
      console.error("Warenkorb subscription error:", error);
      callback([]); // Bei Fehler leeres Array
    }
  );
  return unsubscribe; 
}
export async function getVerkauft1(){
  const userId= getUserId()
  if(userId!=null){
    const angeboteArr=[]
    try{
      const q = query(
        collection(db, "verkaufteAngebote"),
        where("seller", "==", userId),
        where("source", "==", "created")
      );
      const querySnapshot = await getDocs(q);
      querySnapshot.forEach((a)=>{
        const dataWithId=a.data()
        dataWithId.id=a.id
        angeboteArr.push(dataWithId)
      })
      return angeboteArr
    }catch(e){
      alert("Fehler beim Laden der Termine")
      console.log(e)}
  }else{
    return null
  }
}
export async function getVerkauft2(){
  const userId= getUserId()
  if(userId!=null){
    const angeboteArr=[]
    try{
      const q = query(
        collection(db, "verkaufteAngebote"),
        where("seller", "==", userId),
        where("source", "==", "resold")
      )
      const querySnapshot = await getDocs(q);
      querySnapshot.forEach((a)=>{
        const dataWithId=a.data()
        dataWithId.id=a.id
        angeboteArr.push(dataWithId)
      })
      return angeboteArr
    }catch(e){
      alert("Fehler beim Laden der Termine")
      console.log(e)}
  }else{
    return null
  }
}

export async function getAngeboten(){
  const userId = getUserId()
  if (!userId) return []
  const angeboteRef = collection(db, 'angebote')
  const [createdSnapshot, ownedSnapshot] = await Promise.all([
    getDocs(query(angeboteRef, where('creator', '==', userId))),
    getDocs(query(angeboteRef, where('besitzer', '==', userId)))
  ])
  const uniqueOffers = new Map()
  ;[...createdSnapshot.docs, ...ownedSnapshot.docs].forEach(docSnap => {
    uniqueOffers.set(docSnap.id, { ...docSnap.data(), id: docSnap.id })
  })
  return [...uniqueOffers.values()]
    .filter(angebot => ['angeboten', 'vorgeschlagen'].includes(angebot.status))
    .filter(angebot => angebot.besitzer
      ? angebot.besitzer === userId
      : angebot.creator === userId)
}

export async function getAnbieter(anbId){
  const anbRef=doc(db, "anbieter", anbId);
  try{const anbSnapshot=await getDoc(anbRef);console.log(anbSnapshot.data());
    return anbSnapshot.data()
  }catch(e){alert(e)}
}

export async function getVerifiedAnbieter(){
  try{
    const anbieterCol = collection(db, 'anbieter')
    const q = query(anbieterCol, where('verified','==', true))
    const snap = await getDocs(q)
    const list = []
    snap.forEach((docSnap)=>{
      const d = docSnap.data()
      d.id = docSnap.id
      list.push(d)
    })
    return list
  }catch(e){
    console.error('getVerifiedAnbieter error', e)
    return []
  }
}

export async function getAllAnbieter(){
  try{
    const snap = await getDocs(collection(db, 'anbieter'))
    const list = []
    snap.forEach((docSnap)=>{
      list.push({
        ...docSnap.data(),
        id: docSnap.id
      })
    })
    return list.sort((a, b) =>
      (a.name || '').localeCompare(b.name || '', 'de', { sensitivity: 'base' })
    )
  }catch(e){
    console.error('getAllAnbieter error', e)
    throw e
  }
}

export async function getTransferableAnbieter(){
  try{
    const anbieterCol = collection(db, 'anbieter')
    const q = query(
      anbieterCol,
      where('uebertragbarkeit', 'in', [
        'termine_uebertragbar',
        'termine_teilweise_uebertragbar'
      ])
    )
    const snap = await getDocs(q)
    const list = []
    snap.forEach((docSnap)=>{
      const data = docSnap.data()
      list.push({
        ...data,
        id: docSnap.id
      })
    })
    return list.sort((a, b) =>
      (a.name || '').localeCompare(b.name || '', 'de', { sensitivity: 'base' })
    )
  }catch(e){
    console.error('getTransferableAnbieter error', e)
    throw e
  }
}
// export async function saveOrder(angebot,anbieterId, angebotId){ //deprecated
//   const userId = getUserId()
//   if (!userId) {
//     alert("Bitte loggen Sie sich zuerst ein!");
//     return;
//   }
//   const aDoc=doc(db,"angebote",angebotId)
//   try{
//     await changeAngebotStatus(angebotId,"verkauft")
//     await updateDoc(aDoc,{
//       besitzer: userId
//     }); 
//   }catch(e){
//     alert("Fehler beim Speichern")
//     console.log(e)
//   }
// }
export async function saveOrderSafe(angebotId) {
  const userId = getUserId()
  if (!userId) {
    alert("Bitte loggen Sie sich zuerst ein!");
    return;
  }
  try {
    await runTransaction(db, async (transaction) => {
      const angebotRef = doc(db, "angebote", angebotId);
      const angebotDoc = await transaction.get(angebotRef);
      
      if (!angebotDoc.exists()) {
        throw "Angebot nicht gefunden";
      }
      
      const angebot = angebotDoc.data();
      if (angebot.test) {
        throw new Error('Beispielangebote dienen nur zur Ansicht und können nicht gekauft werden.');
      }
      if (angebot.status !== "angeboten") {
        throw "Angebot nicht mehr verfügbar";
      }
      
      transaction.update(angebotRef, {
        status: "verkauft",
        besitzer: userId,
      });

      const soldRef = doc(collection(db, 'verkaufteAngebote'));
      const soldRecord = buildSoldRecord(angebotId, angebot, userId);
      transaction.set(soldRef, soldRecord);
    });
    
    return { success: true };
  } catch (error) {
    console.error("Transaction error:", error);
    return { success: false, error: error.toString() };
  }
}
export async function commentAnbieter(anbieterId,comment){
  const aRef= doc(db,"anbieter",anbieterId)
  let user= getAuth().currentUser
  if(!user){
    console.log("no user")
    try{ await login()}catch(e){alert("login fehlgeschlagen!");console.log(e)}
    user= getAuth().currentUser
  }
  try{ 
      await updateDoc(aRef,{
        comments: arrayUnion({"text":comment,"uid":user.uid,"uname":user.displayName})
      })}catch(e){alert(e)}
  
}
export async function getProfil(aId){
  const aRef= doc(db,"anbieter",aId)
  const snapshot = await getDoc(aRef);
  console.log(aId,snapshot)
  return snapshot.data()
}
export async function writeProfil(aid, profil) {
  const aRef = doc(db, "anbieter", aid);
  
  try {
    // Check if document exists
    const docSnap = await getDoc(aRef);
    await setDoc(aRef, profil, { merge: true });
    
    // if (docSnap.exists()) {
    //   // Document exists - update with merge to preserve comments
    //   await updateDoc(aRef, profil);
    // } else {
    //   // Document doesn't exist - create new one
    //   await setDoc(aRef, profil);
    // }
  } catch (e) {
    alert("Fehler beim Speichern des Profils");
    console.log(e);
    throw e
  }
}

async function changeAngebotStatus(aId,newStatus) {
  const aRef= doc(db,"angebote",aId)
  try{
    await updateDoc(aRef,{"status":newStatus})
  }catch(e){
    alert("Fehler beim Ändern des Status")
    console.log(e)}
}
export async function updateAngebot(aId, angebot) {
  const aRef = doc(db, "angebote", aId);

  console.log("DIAGNOSE UPDATE-DATEN:", JSON.stringify(angebot, null, 2));

  try {
    if (angebot.price !== undefined && angebot.basePrice !== undefined) {
      const price = parseFloat(angebot.price);
      const basePrice = parseFloat(angebot.basePrice);
      if (!isNaN(price) && !isNaN(basePrice)) {
        angebot.fullPrice = price + basePrice;
      }
    }

    const { id, ...updateData } = angebot;
    await updateDoc(aRef, updateData);
    console.log("UPDATE ERFOLGREICH");
  } catch (e) {
    console.error("UPDATE FEHLGESCHLAGEN:", e.code, e.message);
    console.error("UPDATE-DATEN BEIM FEHLER:", angebot);
    throw e;
  }
}
// export async function updateAngebot(aId,angebot){
//   const aRef = doc(db, "angebote", aId)
//   console.log("=== updateAngebot ===");
//   console.log("Angebot-ID:", aId);
//   console.log("Update-Daten:", angebot);
//   console.log("Betroffene Felder:", Object.keys(angebot));
//   try{
//     await updateDoc(aRef,angebot)
//   }catch(e){
//     console.error("updateAngebot error:", e);
//     console.error("Fehlercode:", e.code);
//     console.error("Fehlermeldung:", e.message);
//     console.error("Gesendete Felder:", Object.keys(angebot));
//     console.error("Gesendete Daten:", angebot);
//     try{
//       const code = e.code || 'unknown'
//       const msg = e.message || JSON.stringify(e)
//       alert(`Fehler beim Aktualisieren: ${code} - ${msg}`)
//     }catch(_){}
//     throw e
//   }
// }
//Hilfsfunktionen 
export async function updateAllParams(newParam,newParamWert,collectionName,dId){
  const colRef=collection(db,collectionName)
  const snapshot = await getDocs(colRef);
  const updates = [];
  snapshot.forEach((docSnap) => {
    const docRef = doc(db, collectionName, docSnap.id);
    const updatePromise = updateDoc(docRef, {
      [newParam]: newParamWert
    });
    updates.push(updatePromise);
  });

  try {
    await Promise.all(updates);
    console.log(`Alle Dokumente in '${collectionName}' wurden mit ${newParam} = ${newParamWert} aktualisiert.`);
  } catch (e) {
    console.error("Fehler beim Aktualisieren:", e);
  }
}
// export async function updateAllStatus() {
//   const aRef = collection(db, "angebote");
//   const snapshot = await getDocs(aRef);
//   snapshot.forEach(async (doc)=>{
//     console.log(doc.id)
//     await changeAngebotStatus(doc.id,"angeboten")
//   })
// }
export async function deleteAngebot(aId){
  const aRef = doc(db,"angebote",aId)
  try{
    await deleteDoc(aRef)
  }catch(e){console.log(e)}
}

createApp(App).use(router).mount('#app')
