---
name: mizutext-qa-tester
description: Automated QA, UI/UX audit, tone-of-voice check, and Browser API performance stress-testing for MizuText (mizutext.vercel.app).
---

# MizuText QA & Performance Testing Protocol

## 0. Paths & Environment
- **Target URL:** `https://mizutext.vercel.app` (or local dev URL if specified in prompt).
- **Fixtures Directory:** `C:\projects\mizu\tests\fixtures\` (`stress_test_heavy.md`, `stress_test_edges.md`). Load directly from disk; never generate stress text via tokens.
- **Patchnotes Directory:** `C:\projects\mizu\patchnotes`
- **Output Report File:** Save full QA report + raw performance metrics to `C:\projects\mizu\patchnotes\patch_<patchvalue>_test1.md` (increment `test2`, `test3` on reruns).

---

## 1. Execution Pipeline

### Stage 1: Smoke Check, Persistence & Edge Cases
1. Open target URL; inspect Console & Network for `4xx/5xx` errors or React crashes.
2. Verify data persistence across page reload (`F5`) and editor focus / `Ctrl+Z` undo stability.
3. Load `C:\projects\mizu\tests\fixtures\stress_test_edges.md` into the editor. Verify parser resilience against unclosed `==` / `==/grad/`, nested highlights, empty tags (`====`, `[[]]`), and 500-char unbroken strings without layout breakage.

### Stage 2: Patchnote Regression & UI/UX Audit
1. Read the latest `Patchnote` file in `C:\projects\mizu\patchnotes`.
2. Test every newly added interaction (`Logic / UX`) end-to-end.
3. Visually inspect every new `UI` element for aesthetic harmony with MizuText's design language: alignment, spacing, animation smoothness, responsive layout, and text contrast across all themes/gradients.

### Stage 3: Tone of Voice Audit ("By Community, For Community")
Scan all visible UI copy (buttons, tooltips, empty states, onboarding, errors):
- **Human & Community Tone:** Must sound natural, warm, and peer-to-peer. Flag robotic or corporate phrasing.
- **Emoji Rule:** Only simple emojis used as functional color accents/markers are allowed. Flag decorative or "flex" emojis.
- **Banned Status Adjectives:** Strictly flag marketing fluff in any language (e.g., *дизайнерский, профессиональный, инновационный, премиальный, передовой, professional, designer-grade, cutting-edge*).
- **No Tech Stack Noise in UI:** Flag any backend/stack terms exposed to users (*PostgreSQL, Supabase, React, Vercel, API*, etc.).
- **Metric Extraction:** Technical figures (e.g., *"500ms response"*) must NOT appear in user-facing UI. Extract and log them into `patch_<patchvalue>_test1.md`.

### Stage 4: Browser API Performance Stress-Test
Load `C:\projects\mizu\tests\fixtures\stress_test_heavy.md` (~215 KB) and inject via browser console (`evaluate`):
1. **Input Lag:** Measure `performance.now()` from keystroke dispatch to `requestAnimationFrame`. Threshold: `less than 50ms` PASS, `100–300ms` Tier 2, `greater than 300ms` Tier 1.
2. **Long Tasks:** Attach `PerformanceObserver({ type: 'longtask' })` during typing & scrolling to capture main-thread freezes (`greater than 50ms`).
3. **Scroll FPS:** Measure frame rate via `requestAnimationFrame` during rapid scroll (`less than 35 FPS` = bug).
4. **Memory Leaks:** Compare `performance.memory.usedJSHeapSize` before opening, with heavy file open, and after closing/clearing.
- Write all exact numeric telemetry into `patch_<patchvalue>_test1.md`.

---

## 2. Report Format & Swarm Loop Control
Write findings to `C:\projects\mizu\patchnotes\patch_<patchvalue>_test1.md` and return a concise summary grouped strictly by Tier:

- **Tier 1 (Blocker):** App crashes, data loss, broken core feature from latest patch, severe freezes (`greater than 300ms`).
- **Tier 2 (Major):** Edge-case parser failures, broken/ugly new UI layout, noticeable input lag (`100–300ms`), banned status adjectives or tech stack jargon in UI.
- **Tier 3 (Minor):** Minor spacing/contrast polish, suboptimal emojis, slight corporate phrasing in secondary copy.

### Swarm Escalation Rule
- **If Tier 1 or Tier 2 issues exist:** Dispatch fix tasks back to swarm workers and rerun failed checks (`patch_<patchvalue>_test2.md`).
- **If ZERO Tier 1 and Tier 2 issues exist (only Tier 3 or clean pass):** **Do NOT re-invoke the swarm.** Conclude testing immediately.
