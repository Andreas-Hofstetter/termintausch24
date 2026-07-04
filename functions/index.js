
// Firebase Functions + Admin SDK
const { onRequest } = require("firebase-functions/v2/https");
const { onDocumentUpdated } = require("firebase-functions/v2/firestore");
const { onSchedule } = require("firebase-functions/v2/scheduler");
const admin = require("firebase-admin");

admin.initializeApp();

/**
 * HTTP Function: Glückskeks
 * Beispiel: https://europe-west1-<PROJECT_ID>.cloudfunctions.net/glueckskeks
 */
exports.glueckskeks = onRequest((req, res) => {
  const ran = Math.floor(Math.random() * 4);
  const messages = [
    "Heute findest du einen tollen Termin.",
    "Dein nächster Termin wird super!",
    "Etwas Großartiges steht dir bevor.",
    "Du wirst viel Geld sparen."
  ];
  res.send(`Dein Glückskeks sagt: ${messages[ran]}`);
});


/**
 * Firestore Trigger: wenn ein Termin auf "verkauft" springt
 */
exports.onStatusVerkauft = onDocumentUpdated("termine/{terminId}", async (event) => {
  const before = event.data.before.data();
  const after = event.data.after.data();

  if (before.status !== "verkauft" && after.status === "verkauft") {
    console.log(`Termin ${event.params.terminId} wurde verkauft.`);
    // hier deine Logik einfügen (z.B. Nachricht senden)
  }
  // 2. EMAIL AN KÄUFER (Besitzer)
const buyerId = after.besitzer;
// if (buyerId) {
//   const buyerProfileDoc = await admin.firestore().doc(`anbieter/${buyerId}`).get();
  
//   if (buyerProfileDoc.exists) {
//     const buyerProfile = buyerProfileDoc.data();
//     const buyerEmail = buyerProfile.email;
    
//     if (buyerEmail) {
//       const buyerMailOptions = {
//         from: '.com',
//         to: buyerEmail,
//         subject: 'Kaufbestätigung - Ihr neuer Termin',
//         html: `
//           <h2>Kaufbestätigung - TerminTausch24</h2>
//           <p>Hallo ${buyerProfile.name || 'Nutzer'},</p>
//           <p>Sie haben erfolgreich den Termin "<strong>${after.title}</strong>" gekauft!</p>
//           <p><strong>Ihre Termindetails:</strong></p>
//           <ul>
//             <li>Preis: ${after.fullPrice}€</li>
//             <li>Start: ${new Date(after.startTimestamp.toDate()).toLocaleString('de-DE')}</li>
//             <li>Dauer: ${after.dauer} Stunde(n)</li>
//             <li>Region: ${after.region}</li>
//             <li>Kategorie: ${after.category}</li>
//           </ul>
//           <p><strong>Weitere Informationen:</strong></p>
//           <p>${after.more || 'Keine weiteren Details'}</p>
//           <p><strong>Anbieter-Kontakt:</strong></p>
//           <p>Name: ${after.anbieter?.name || 'Nicht verfügbar'}</p>
//           <p>Bitte bewahren Sie diese Email als Kaufbestätigung auf.</p>
//           <p>Viel Erfolg mit Ihrem Termin!</p>
//           <p>Ihr Team von TerminTausch24</p>
//         `
//       };
      
//       await transporter.sendMail(buyerMailOptions);
//       console.log(`Käufer-Email an ${buyerEmail} gesendet`);
//     }
//   }
// }
  return null;
});

/**
 * Scheduled Function: Aufräumen von Resellern
 */
exports.cleanupReseller = onSchedule("every 24 hours", (event) => {
  console.log("Reseller cleanup läuft...");
  // hier deine Cleanup-Logik einfügen
  return null;
});