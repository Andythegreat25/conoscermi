# Conoscermi

Web app personale con diario, statistiche, serie di giorni consecutivi e promemoria push.

## Sviluppo locale

Prerequisito: Node.js.

1. Installa le dipendenze con `npm install`.
2. Copia `.env.example` in `.env.local` e configura le variabili necessarie.
3. Avvia l'app con `npm run dev`.

## Promemoria push in background

I promemoria usano Web Push, un Cloudflare Worker con esecuzione programmata e un
database D1. Il Worker controlla ogni ora l'orario locale del dispositivo e non
invia il promemoria se l'attività corrispondente è già stata registrata. Testo del
diario e umore restano nel browser e non vengono inviati al servizio push.

### Configurazione

1. Abilita l'accesso **Anonimo** in Firebase Authentication.
2. In `worker/wrangler.jsonc`, collega il database D1 e imposta le variabili pubbliche.
3. Salva la chiave VAPID privata come secret Cloudflare `VAPID_PRIVATE_KEY`: non va mai committata.
4. Distribuisci il Worker dalla cartella `worker` con `npm run deploy`.
5. Imposta `VITE_PUSH_API_URL` sull'indirizzo pubblico del Worker, quindi esegui
   `npm run build` e pubblica l'app (oggi su Vercel). Il Worker accetta solo gli indirizzi
   elencati in `ALLOWED_ORIGINS`.

### Echi del Cuore e chiave di Gemini

Gli Echi non usano nessuna chiave del progetto: ogni persona incolla la propria in
Impostazioni > Echi del Cuore (si crea gratis su Google AI Studio). La chiave resta sul
dispositivo, cifrata con il resto se la cifratura è attiva, e le richieste vanno dal
telefono direttamente a Google: nel Worker e nelle variabili di Vercel non serve nessun
segreto per questa funzione. Il modello predefinito è `DEFAULT_GEMINI_MODEL` in
`src/utils/gemini.ts`; chi usa l'app può cambiarlo da Impostazioni > Echi del Cuore > Avanzate.

Su iPhone/iPad serve iOS/iPadOS 16.4 o successivo e la web app deve essere aggiunta
alla schermata Home. Il permesso va richiesto usando l'interruttore nell'app.
