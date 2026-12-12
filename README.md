# ONDA Arena

Picchiaduro a due in vista laterale, nel browser. Si gioca da telefono (comandi a tocco) e da computer (tastiera). L'interfaccia è in italiano. Non c'è account: si scrive un nome.

## Avvio

```bash
npm install
npm start
```

Poi apri `http://localhost:8741`. Per un indirizzo pubblico (telefoni su rete diversa) usa `./start.sh`: stampa l'URL e il server lo mette nel QR.

Su Render il file `render.yaml` descrive il servizio. La classifica sta in `data/arena.db` (SQLite). Se il disco dell'host è effimero, si azzera al riavvio della macchina.

## Comandi

- Movimento: WASD o frecce. W salta, S si abbassa. Tieni avanti per correre. Due tocchi indietro: passo indietro con qualche fotogramma invulnerabile.
- J pugno, K calcio, L arma, I abilità, U o spazio blocco.
- Sul telefono: leva a sinistra, pulsanti a destra. In basso sulla leva si abbassa, in alto si salta.

Un round dura 60 secondi, si vince a due round. I colpi alti si schivano in basso, i bassi vanno bloccati accovacciati, gli overhead in piedi. Parata: premi il blocco all'ultimo momento.

## Come si estende

- Abilità, armi, difese, vestiti e arene: `shared/content.js` (e la mossa in `MOVES`).
- Effetto visivo: `public/js/fx.js`.
- Suono: `public/js/audio.js`, funzione `skill` o `impact`.
- Regole di colpo, fisica, combo: `shared/sim.js`.
- Il robot: `shared/ai.js`.

Il client e il server usano la stessa simulazione. Il risultato contro il robot viene rifatto girare sul server prima di entrare in classifica.
