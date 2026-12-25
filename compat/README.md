# Anki compatibility

Anki has no engine of its own: each app renders cards in a different web engine.

| App | Engine | Check against |
| --- | --- | --- |
| Anki desktop 26.11 | Qt WebEngine 6.11.2 = Chromium 140 | caniuse "Chrome 140" |
| Anki desktop, Qt 6.8 builds | Chromium 122 | "Chrome 122" |
| AnkiDroid | Android System WebView (device-dependent; AnkiDroid warns below 116) | "Chrome 116+" |
| AnkiMobile | iOS WebKit (iOS 15.2+) | "Safari on iOS 15.2+" |
| AnkiWeb | the user's browser | — |

Sources and the date checked are in `anki-targets.js`. Re-check them when Anki,
AnkiDroid or AnkiMobile raise their requirements.

There are two tools, and they cover different gaps.

## 1. `pnpm check:anki` — predicts, from caniuse data

Checks every built-in theme's CSS against the targets above (doiuse plus the
value rules in `valueRules.js`) and fails on CSS an Anki app does not
support, unless it is listed in `accepted.json` with a reason. Runs in CI.
Add `--verbose` to list accepted gaps and partial-support warnings.

Limits: it only knows features caniuse and doiuse know. It did not know
`text-wrap: balance`, for example. caniuse's "partial" marks are only precise
where a value rule exists.

## 2. The probe card — measures, inside the real engine

`probe/` holds a card template for Anki's **Basic** note type that tests, in
whatever engine renders it, every CSS declaration, selector, media query and
at-rule the built-in themes use, and lists what that engine does not support.

To use it in Anki:

1. In Anki desktop: **Tools → Manage Note Types → Add → Add: Basic**, name it
   "Compatibility Probe".
2. Select it, click **Cards…**, and paste `probe/front.html` into the Front
   Template, `probe/back.html` into the Back Template, and `probe/styling.css`
   into Styling. Save.
3. Add one note of that type (any text in Front) and sync.
4. Open the card on each device (preview or review). The card shows what is
   unsupported, and a JSON report you can copy.

`probe/probe.html` runs the same probe as a plain web page, in any browser.

Regenerate after changing themes: `pnpm probe:generate` (CI fails if the
committed files are out of date).

Limits: the probe tests what an engine *parses* (`CSS.supports`,
`matchMedia`, stylesheet parsing). A value that parses but does nothing, such
as `background-attachment: fixed` on iOS, needs the value rules in check 1.
The designer's preview does not run template scripts, so the probe shows its
results only in Anki or in a browser.

## Results so far (2026-12-17)

Probe runs:
- Qt WebEngine 6.11.2 (Chromium 140.0.7339.225, the engine Anki 26.11 pins):
  all supported except `backround-color: blue`, a typo in Ink on Ricepaper.
- Chromium 112 and 103 (older Anki releases): also `scrollbar-width` (needs
  Chrome 121) and `text-wrap: balance` (needs Chrome 114).
- Not yet run in Anki itself or on AnkiDroid or AnkiMobile devices: items
  A1–A3 in [VERIFY_IN_ANKI.md](VERIFY_IN_ANKI.md).

Check findings, all on AnkiMobile, listed in `accepted.json` marked REVIEW:
Code Rain's `mix-blend-mode: color` (unsupported in Safari),
`background-attachment: fixed` in two poster themes (no effect on iOS),
`scrollbar-width` in 9 themes (iOS 26.2+). Each needs a check on a device:
items A4–A6 in [VERIFY_IN_ANKI.md](VERIFY_IN_ANKI.md).

## What only a real Anki can confirm

[VERIFY_IN_ANKI.md](VERIFY_IN_ANKI.md) lists every claim about Anki that this
repo's tests can't check, with how to check each one and its result.
