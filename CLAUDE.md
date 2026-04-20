# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

**Spill It** is a client-side mental wellness app that helps users externalize racing thoughts, sort them into action categories, and make decisions. It is a zero-dependency vanilla HTML/CSS/JS application — no framework, no build step, no backend.

## Running the App

Open `index.html` directly in a browser. No server, build command, or environment setup is required.

There are no tests, no linter configuration, and no package.json.

## Architecture

All logic lives in three files:

- `index.html` — Structure + six `<template>` elements (one per screen)
- `app.js` — All application logic (~1600 lines)
- `styles.css` — All styling including animations and theme (~1400 lines)

### Screen Flow

```
landing → choice → brain (textarea input)
                       ↓
                   bubbles (main interaction) ←→ history
                       ↓
                   decision (triggered from bubbles)
```

Navigation is handled by `goTo(screenName)` which fades/scales between screens via `render()`, which clones the matching `<template>` and calls the screen's setup function.

### State Management

A single global `state` object (defined around line 165) holds all runtime data. Key namespaces:

- `state.bubbles` — array of thought bubble objects
- `state.decision` — decision engine state (options, questions, scores)
- `state.quickWin` — modal state for "focus on one thing"
- `state.pendingTimers` — Set of timer IDs for cleanup between screens
- `state.drag` — active drag operation state

State is mutated directly; there is no reactive system. After state changes, the relevant DOM is updated manually.

### Bubble Lifecycle

1. User types thoughts in the **brain** screen (`#brain-template`)
2. `splitThoughts()` splits text on common delimiters, capped at 15 bubbles
3. `detectMood()` runs keyword matching to set `state.mood`
4. `buildBubbles()` creates bubble objects with random colors and positions
5. **bubbles** screen renders three drop zones: **Act** (🔥), **Decide** (🤔), **Let Go** (🌫️)
6. Drag-drop (`startBubbleDrag` / `handleBubbleDrop`) commits bubbles to zones or leaves them free

### Decision Engine

Activated when user taps "Decide" on a bubble with multiple options. Three-question framework (Peace / Growth / Overthinking) scores each option. Questions are pooled and randomized. Result is the highest-scoring option plus a personality line.

### Persistence

localStorage key `spill-it.history.v2` stores session history as a JSON array. Entries older than 7 days are auto-pruned on load.

## Key Conventions

**Naming:**
- `handle[Action]()` — event handlers (e.g., `handleBrainSubmit`, `handleBubbleDrop`)
- `prepare[Screen]()` / `render[Screen]()` — screen initialization functions
- `data-action`, `data-role`, `data-drop-zone`, `data-bubble-id` — HTML data attributes used for DOM queries and event delegation
- BEM modifier syntax in CSS: `thought-bubble--free`, `drop-zone--active`

**Patterns:**
- Event handling uses manual delegation: a single listener checks `data-action` attributes rather than binding per-element
- Templates are cloned fresh on every screen transition — no incremental patching
- Animations use `requestAnimationFrame` for deferred rendering and smooth transitions
- Touch and mouse events are both handled; touch via `pointermove`/`pointerup`

## Git

- Remote: `http://local_proxy@127.0.0.1:24568/git/Kiranatasha/aki-spill-it`
- Development branch: `claude/add-claude-documentation-dRIsj`
