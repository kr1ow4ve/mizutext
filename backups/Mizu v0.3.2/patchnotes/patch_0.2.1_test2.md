# MizuText Stress-Test Report — patch_0.2.1_test2

**Date:** 2026-11-20 01:26 MSK  
**Target:** https://mizutext.vercel.app  
**Stage:** Stage 4 — Browser API Performance Stress-Test  
**Account:** twink2@test.mizulocal  
**Fixture:** `stress_test_heavy.md` — 148,027 chars (~228 KB raw)  
**Load Method:** «Импорт .md» UI кнопка → полный React/парсер пайплайн ✅  
**Render Confirmed:** Все хайлайты, градиенты, теги, file-ref блоки рендерятся корректно ✅

---

## Measurement A — Input Lag

| Iteration | Latency (ms) |
|-----------|-------------|
| 1 | 239.00 |
| 2 | 291.00 |
| 3 | 212.00 |
| 4 | 205.00 |
| 5 | 218.00 |

- **Min:** 205.00 ms
- **Avg:** 233.00 ms
- **Max:** 291.00 ms
- **Rating:** 🟡 **Tier 2** (100–300 ms)

---

## Measurement B — Long Tasks Observer

- **Total interaction steps:** 20
- **Steps with long task (>50 ms):** 20 / 20 (100%)
- **Iteration 1 (first keystroke):** **6,760.00 ms** ← Severe main-thread freeze при первом редактировании после импорта тяжёлого документа
- **Iterations 2–20 avg:** 195.95 ms

| # | Duration (ms) |
|---|--------------|
| 1 | **6,760.00** 🔴 |
| 2 | 210.00 |
| 3 | 167.00 |
| 4 | 199.00 |
| 5 | 184.00 |
| 6 | 256.00 |
| 7 | 176.00 |
| 8 | 179.00 |
| 9 | 171.00 |
| 10 | 178.00 |
| 11 | 171.00 |
| 12 | 200.00 |
| 13 | 208.00 |
| 14 | 218.00 |
| 15 | 188.00 |
| 16 | 192.00 |
| 17 | 241.00 |
| 18 | 176.00 |
| 19 | 197.00 |
| 20 | 174.00 |

- **Average (all 20):** 537.25 ms
- **Average (excluding initial freeze):** 195.95 ms
- **Rating:** 🔴 **Tier 1** — первый keystroke вызывает 6.76-секундный UI freeze (complete main-thread block, пользователь не может взаимодействовать с приложением ~7 секунд)

---

## Measurement C — Scroll FPS

- **Elapsed:** 2044 ms
- **Frames rendered:** 68
- **FPS:** **33.3**
- **Threshold:** 35 FPS
- **Status:** 🟡 **FAIL** (на ~5% ниже порога)
- **Rating:** 🟡 **Tier 2** (граничный случай, заметный stuttering)

---

## Measurement D — Memory

- **Status:** `performance.memory` недоступен в webview runner
- **Delta:** N/A

---

## Visual Observations (Screenshot)

✅ Все элементы рендерятся корректно:
- `==default highlight==` → цветной пилл
- `==/g/green accent==`, `==/b/blue note==`, `==/p/purple tag==`, `==/r/red alert==`, `==/c/cyan info==` → цветные акценты
- `==/grad/smooth gradient highlight==` → градиентный пилл
- `[[file-ref]]`, `[[doc/q/quote]]` → styled file-reference блоки
- `#tag` → badge-пилл
- Таблицы с inline highlights → корректный рендер

✅ Нет layout breakage, перекрытий, сдвигов макета  
✅ Sidebar, toolbar, cloud-features стабильны  
✅ 0 сетевых ошибок, 0 необработанных исключений

---

## Console / Network Errors

- Network failures: **0**
- Unhandled client exceptions: **0**

---

## Summary by Tier

### 🔴 Tier 1 (Blocker)
1. **First-keystroke freeze: 6,760 ms** — При первом нажатии клавиши в документе с тяжёлым контентом (~148K chars) приложение полностью замерзает на **~6.76 секунды**. Пользователь видит завис UI без какого-либо отклика. Вероятная причина: синхронный full-document re-parse + re-decoration при первом переходе редактора в edit mode.

### 🟡 Tier 2 (Major)
2. **Input Lag avg 233 ms** — После первого freeze последующие нажатия клавиш стабильно в диапазоне 205–291 ms (выше порога 50 ms в ~4.7×).
3. **Long Tasks 100% rate, avg 196 ms** — Каждое взаимодействие блокирует main thread.
4. **Scroll FPS 33.3** — На ~5% ниже порога 35 FPS; граничный stuttering.

### ✅ Clean
- Рендер всех MizuText элементов корректен
- Нет визуальных багов, крашей, потери данных

---

## Вердикт

**Общий рейтинг: Tier 1**  
Критический blocker: **6.76-секундный UI freeze на первом keystroke** в тяжёлом документе. Требует оптимизации стратегии первичного парсинга при входе в edit mode (lazy parsing, chunked tokenization, или отложенный re-decoration через `requestIdleCallback`/Web Worker).

---

## 💬 Комментарий агента

Три метрики (input lag, long tasks, FPS) на самом деле указывают на **одну причину**, а не на три отдельных проблемы: парсер MizuText работает синхронно на main thread и пересчитывает **весь документ целиком** при каждом изменении. На документе 148K chars это даёт ~200 ms на каждый keystroke и 6.76 s при первом «холодном» входе в edit mode.

Scroll FPS 33.3 — граничный случай, сам по себе не страшный, но в сочетании с long tasks при typing это означает, что если пользователь одновременно печатает и скроллит (что естественно), оба процесса конкурируют за main thread и взаимно деградируют.

**Что реально стоит пофиксить в первую очередь:** именно первый keystroke freeze (6.76 s) — это то, что пользователь почувствует как «приложение зависло». Последующий lag в 200–230 ms болезненный, но терпимый; заморозка на 7 секунд — нет.

Вероятный быстрый фикс без архитектурных изменений: отложить decoration pass при загрузке документа до первого `requestIdleCallback` после mount, а не запускать его синхронно при первом keystroke. Это уберёт Tier 1 и оставит только Tier 2 для дальнейшей оптимизации.
