# futures

## Firestore
```
GekauftView und AnbieterView laden Daten reaktiv von Firestore herunter (Stand: 28.08.), der Rest einmalig
```

### Security Rules

Die lokalen Firestore-Regeln liegen in `firestore.rules`. Die Zuordnung der
Regel- und Indexdateien steht in `firebase.json`.

Regeln lokal mit dem Firestore-Emulator prüfen:

```sh
npm run firebase:emulators
```

Nur die Firestore-Regeln in das in `.firebaserc` konfigurierte Firebase-Projekt
übertragen:

```sh
npm run firebase:deploy:rules
```

Der Deploy-Befehl ersetzt die aktuell in der Firebase Console veröffentlichten
Regeln durch den Inhalt von `firestore.rules`.

