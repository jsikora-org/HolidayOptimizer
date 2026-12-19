# Holiday Optimizer

Kalendarz z polskimi świętami, który podpowiada, kiedy wziąć urlop, żeby z jak najmniejszej
liczby dni urlopu zrobić jak najdłuższe wolne.

- święta stałe i ruchome (Wielkanoc, Zielone Świątki, Boże Ciało), z uwzględnieniem zmian
  w ustawie (Trzech Króli od 2011, Wigilia od 2025),
- **Gites urlopik** — wyszukuje „mostki” (dni robocze między wolnymi), sortuje je według
  opłacalności i dopasowuje do pozostałej puli urlopu,
- lista długich weekendów w wybranym roku,
- pula urlopu per rok, zapis w `localStorage`, jasny/ciemny motyw.

Live: https://holidays.jsikora.uk/

## Development

```bash
npm ci
npm start          # http://localhost:4200/
npm test           # testy jednostkowe (vitest)
npm run build      # dist/holiday-optimizer
```

Podgląd przez proxy code-servera: `npx ng serve -c codeserver --host 0.0.0.0` →
`https://<code-server>/absproxy/4200/`.

Stack: Angular 21 (standalone, signals, zoneless), Angular Material 3.

## Deployment

Push na `develop` → GitHub Actions (self-hosted runner w jsikora-org) buduje obraz do GHCR
i wdraża na k3s (`deployment/k8s`, namespace `holiday-optimizer`, VIP `192.168.0.81:5592`).
