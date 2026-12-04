# .specs — Handy

> Specification registry for Handy. All artifacts produced by LiveSpec are indexed here.
>
> Last updated: 2026-12-04

---

## System Files

| Document | Description |
|---|---|
| [spec-system.md](spec-system.md) | Universal spec rules (read first) |
| [constitution.md](constitution.md) | Architecture principles |
| [project.md](project.md) | Project profile (vision, users, constraints) |
| [stacks/_default.md](stacks/_default.md) | Current tech stack |
| [testing/strategy.md](testing/strategy.md) | Testing strategy |
| [changelog.md](changelog.md) | Global changelog |
| [roadmap.md](roadmap.md) | Feature backlog (MVP / Post-MVP / Future) |

---

## Design

| Document | Description |
|---|---|
| [design/](design/) | UI mockups and screen references |
| [design/changelog.md](design/changelog.md) | Design change history |

---

## Features

<!-- readme:features:start -->
| # | Feature | Status | Created | Updated | Spec |
|---|---|---|---|---|---|
| 001 | Microphone Priority | Planned | 2026-10-09 | 2026-10-12 | [spec](features/001-microphone-priority/spec.md) |
| 002 | Word Replacements | Planned | 2026-10-12 | 2026-10-12 | [spec](features/002-word-replacements/spec.md) |
| 003 | Recognition Vocabulary | Planned | 2026-10-12 | 2026-11-17 | [spec](features/003-recognition-vocabulary/spec.md) |
| 004 | Multiple Dictation Shortcuts | Planned | 2026-10-12 | 2026-10-12 | [spec](features/004-multiple-dictation-shortcuts/spec.md) |
| 005 | Custom AI Prompts | Planned | 2026-10-12 | 2026-10-14 | [spec](features/005-custom-ai-prompts/spec.md) |
| 006 | Destination Application | Planned | 2026-10-12 | 2026-10-14 | [spec](features/006-destination-application/spec.md) |
| 007 | Smart Paste | In Progress | 2026-10-12 | 2026-10-14 | [spec](features/007-smart-paste/spec.md) |
| 008 | Settings CLI | In Progress | 2026-10-12 | 2026-10-13 | [spec](features/008-settings-cli/spec.md) |
| 009 | PIN Mode and Enter Rule | In Progress | 2026-10-12 | 2026-10-15 | [spec](features/009-pin-mode-and-enter-rule/spec.md) |
| 010 | Recovery Bubble | In Progress | 2026-10-12 | 2026-10-15 | [spec](features/010-recovery-bubble/spec.md) |
| 011 | Dictation Field Return | In Progress | 2026-10-15 | 2026-10-15 | [spec](features/011-dictation-field-return/spec.md) |
| 012 | Destination Favorites | In Progress | 2026-10-29 | 2026-10-29 | [spec](features/012-destination-favorites/spec.md) |
| 013 | Default Input per App | In Progress | 2026-10-29 | 2026-10-29 | [spec](features/013-default-input-per-app/spec.md) |
| 014 | Keys During a Dictation | In Progress | 2026-10-29 | 2026-10-29 | [spec](features/014-in-dictation-keys/spec.md) |
| 016 | Smart Paragraphs | In Progress | 2026-10-29 | 2026-10-29 | [spec](features/016-smart-paragraphs/spec.md) |
| 015 | Smart Capitalization | In Progress | 2026-10-29 | 2026-10-29 | [spec](features/015-smart-capitalization/spec.md) |
| 017 | Smart Spacing | In Progress | 2026-10-29 | 2026-10-29 | [spec](features/017-smart-spacing/spec.md) |
| 018 | Quick Add from the Tray | In Progress | 2026-10-31 | 2026-10-31 | [spec](features/018-quick-add-from-tray/spec.md) |
| 019 | Recent Transcripts in the Tray | In Progress | 2026-11-02 | 2026-11-02 | [spec](features/019-tray-recent-transcripts/spec.md) |
| 020 | Long Dictations Transcribed in Pieces | In Progress | 2026-11-03 | 2026-11-03 | [spec](features/020-long-dictation-chunks/spec.md) |
| 021 | Long Transcripts Scroll in the History | In Progress | 2026-11-03 | 2026-11-03 | [spec](features/021-history-transcript-height/spec.md) |
| 022 | Long Dictations Transcribed While Recorded | In Progress | 2026-11-03 | 2026-11-05 | [spec](features/022-transcribe-while-recording/spec.md) |
| 023 | Settings Survive Another Handy Version | In Progress | 2026-11-07 | 2026-11-07 | [spec](features/023-settings-backups/spec.md) |
| 024 | Transcription Engine Selector | In Progress | 2026-11-23 | 2026-11-23 | [spec](features/024-transcription-engine/spec.md) |
| 025 | Reset a Live Dictation | Implemented | 2026-12-03 | 2026-12-03 | [spec](features/025-reset-live-dictation/spec.md) |
| 026 | Edit the Live Transcript | Implemented | 2026-12-04 | 2026-12-04 | [spec](features/026-edit-live-transcript/spec.md) |
<!-- readme:features:end -->


---

## Architecture Decisions

<!-- readme:decisions:start -->
| ADR | Decision | Date | Status |
|---|---|---|---|
| [ADR-001](stacks/decisions/ADR-001-handy-app-stack.md) | React + Vite as web application stack | 2026-10-09 | Active |
| [ADR-002](stacks/decisions/ADR-002-testing-strategy.md) | Browser evidence testing strategy | 2026-10-09 | Active |
| [Observed stack](stacks/decisions/ADR-bootstrap-f36751c3f59c.md) | Observed stack retention | 2026-10-09 | Accepted |
<!-- readme:decisions:end -->

---

## Recent Activity

> Latest entries from [changelog.md](changelog.md).

<!-- readme:activity:start -->

| Date | Type | Description |
|---|---|---|
| 2026-12-04 | Bugfix | An edited Chinese live transcript is no longer duplicated when the final text converts its script (0.11.2). Read [026](features/026-edit-live-transcript/implementation.md). |
| 2026-12-04 | Bugfix | Text typed after a reset is delivered even when VAD kept no audio (0.11.1). Read [026](features/026-edit-live-transcript/implementation.md). |
| 2026-12-04 | Feature | Edit the live transcript before insertion; new speech appends at the end. Read [026](features/026-edit-live-transcript/implementation.md). |
| 2026-12-03 | Feature | Reset the live transcript and its audio while recording; read [025](features/025-reset-live-dictation/implementation.md). |
| 2026-11-23 | Feature | Transcription engine setting (local / ChatGPT live with local fallback); read [024](features/024-transcription-engine/implementation.md). |
| 2026-11-17 | Bugfix | Exact vocabulary occurrences protected from overlapping fuzzy corrections; read the [003 correction](features/003-recognition-vocabulary/implementation.md#exact-vocabulary-protection--2026-11-17). |
| 2026-11-13 | Bugfix | First recovery drag after native handoff corrected; read the [010 evidence](features/010-recovery-bubble/implementation.md#first-gesture-after-native-drag-2026-11-13). |
| 2026-11-13 | Maintenance | Migrated to LiveSpec 23 and pinned the current qualified runtime; read the [migration entry](changelog.md). |
| 2026-10-29 | Feature | [Feature 017] Smart spacing: spaces at the two edges of a dictation fitted to the text before and after the selection (bounded read extended from 015), punctuation and unspaced scripts respected, one final space without context, subsumes the trailing space option; on for new installs, off on upgrade (automated evidence; native proof pending) |
| 2026-10-29 | Feature | [Feature 013] Default input per app: remember a field (accessibility fingerprint) or a cmux terminal from the badge menu; when the destination's active element is not a text field, Handy focuses the unique matching field or types through `cmux send`, else the recovery bubble (automated evidence; native proof pending) |
| 2026-10-29 | Feature | [Feature 014] Keys during a dictation: Option left pressed alone sends the dictation in progress to the app in front at the end without unpinning (press again to undo), Control left pressed alone inserts it without the automatic Enter (`Suppressed(UserSkipped)`, indicator mark); one modifier key each, configurable in the shortcut settings and the CLI, observed only during a dictation (automated evidence; native proof pending) |
| 2026-10-29 | Feature | [Feature 016] Smart paragraphs: long dictations split at sentence boundaries (45 words or 4 substantial sentences, blank line), local, off by default, NaturalLanguage on macOS and UAX #29 elsewhere; lists, code and line breaks kept (automated evidence; native proof pending) |
| 2026-10-29 | Feature | [Feature 015] Smart capitalization: first letter adapted to the text before the cursor, bounded macOS context read, "Text formatting" section, on for new installs and off on upgrade (automated evidence; native proof pending) |
| 2026-10-29 | Feature | [Feature 012] Destination favorites: a star on every app of the badge menu (settings service, at most 10, bottom-up nearest the badge, not-open favorites never launched) and 009's Pin/Unpin moved to a fixed footer (automated evidence; native proof pending) |
| 2026-10-15 | Feature | [Feature 011] Implementation in progress: input focused at the dictation start remembered, given focus back, range restored and verified before the paste, behind destination-return (automated evidence in four feature combinations; macOS native proofs pending with Julien) |
| 2026-10-15 | Feature | [Feature 010] Implementation in progress: recovery bubble, bounded field classification, deliberate Copy and the no-text-field setting behind destination-return (automated evidence in four feature combinations; macOS native proofs pending with Julien) |
<!-- readme:activity:end -->

---

*Maintained automatically by LiveSpec commands. Do not remove section markers.*

<!-- finalize:spec-specify:2026-10-12:efcdfaa5 -->

<!-- finalize:spec-specify:2026-10-12:eba866f3 -->

<!-- finalize:spec-specify:2026-10-12:d5c7ff88 -->

<!-- finalize:spec-specify:2026-10-12:bf4ea80d -->

<!-- finalize:spec-specify:2026-10-12:e57cf592 -->

<!-- finalize:spec-specify:2026-10-12:aa9ea82f -->

<!-- finalize:spec-specify:2026-10-12:2ddb4fdd -->

<!-- finalize:spec-specify:2026-10-12:04b5e2f9 -->

<!-- finalize:spec-specify:2026-10-12:f1da6064 -->

<!-- finalize:spec-specify:2026-10-12:d83a0c90 -->

<!-- finalize:spec-plan:2026-10-12:4dabd6e8 -->

<!-- finalize:spec-plan:2026-10-12:7f8d42a3 -->

<!-- finalize:spec-plan:2026-10-12:218e2fcd -->

<!-- finalize:spec-plan:2026-10-12:cbfc6dff -->

<!-- finalize:spec-plan:2026-10-12:ea4a26ff -->

<!-- finalize:spec-plan:2026-10-12:86a3d72b -->

<!-- finalize:spec-plan:2026-10-12:688a7be7 -->

<!-- finalize:spec-plan:2026-10-12:1f19f822 -->

<!-- finalize:spec-plan:2026-10-12:5e13c1dd -->

<!-- finalize:spec-plan:2026-10-12:5e51aa59 -->

<!-- finalize:spec-plan:2026-10-12:70754b4a -->

<!-- finalize:spec-plan:2026-10-12:12d2f055 -->

<!-- finalize:spec-plan:2026-10-12:32171392 -->

<!-- finalize:spec-refine:2026-10-12:3471b770 -->

<!-- finalize:spec-plan:2026-10-12:7b940570 -->

<!-- finalize:spec-plan:2026-10-12:134acf63 -->

<!-- finalize:spec-plan:2026-10-12:307d8e77 -->

<!-- finalize:spec-plan:2026-10-12:6e7fa9b3 -->

<!-- finalize:spec-plan:2026-10-12:1cac4499 -->

<!-- finalize:spec-plan:2026-10-13:dd714906 -->

<!-- finalize:spec-plan:2026-10-13:53c4754c -->

<!-- finalize:spec-plan:2026-10-13:183e40c6 -->

<!-- finalize:spec-plan:2026-10-13:09d4dd98 -->

<!-- finalize:spec-plan:2026-10-13:17322c07 -->

<!-- finalize:spec-feature:2026-10-13:72e02927 -->

<!-- finalize:spec-plan:2026-10-13:e428ba3d -->

<!-- finalize:spec-implement:2026-10-13:61bf0cb4 -->

<!-- finalize:spec-implement:2026-10-13:9b1995bc -->

<!-- finalize:spec-plan:2026-10-13:ff08720c -->

<!-- finalize:spec-plan:2026-10-13:1953f656 -->

<!-- finalize:spec-refine:2026-10-14:d424af86 -->

<!-- finalize:spec-refine:2026-10-14:b0be88bc -->

<!-- finalize:spec-refine:2026-10-14:0feee4a1 -->

<!-- finalize:spec-refine:2026-10-14:8325a713 -->

<!-- finalize:spec-refine:2026-10-14:f275f226 -->

<!-- finalize:spec-refine:2026-10-14:61308064 -->

<!-- finalize:spec-refine:2026-10-14:86e43d44 -->

<!-- finalize:spec-refine:2026-10-14:2190dbf9 -->

<!-- finalize:spec-refine:2026-10-14:d7cad1e7 -->

<!-- finalize:spec-refine:2026-10-14:e2c204ed -->

<!-- finalize:spec-refine:2026-10-14:48c67c3f -->

<!-- finalize:spec-refine:2026-10-14:19f333f0 -->

<!-- finalize:spec-refine:2026-10-14:fb255547 -->

<!-- finalize:spec-refine:2026-10-14:b5422949 -->

<!-- finalize:spec-refine:2026-10-14:8ecc2640 -->

<!-- finalize:spec-refine:2026-10-14:3d66e47e -->

<!-- finalize:spec-specify:2026-10-15:5625200d -->

<!-- finalize:spec-plan:2026-10-15:67c12fe0 -->

<!-- finalize:spec-implement:2026-10-15:851e4c61 -->

<!-- finalize:spec-implement:2026-10-15:0ab0ed79 -->

<!-- finalize:spec-implement:2026-10-15:28770870 -->
