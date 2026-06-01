# bot-detect

A client-side JavaScript/TypeScript library for detecting headless browsers, automation frameworks, and bot traffic in real time.

Built on top of the open-source [dobiadi/bot-detect](https://github.com/dobiadi/bot-detect) foundation and extended with canvas fingerprinting, WebGL renderer analysis, and mouse entropy signals.

---

## How It Works

When a user loads a page, the library passively collects signals from the browser environment. On a trigger (e.g. form submit, login attempt), it evaluates all collected signals and returns a verdict: `"human"` or `"bot"`.

```
Page load  →  enableTraps()   (start listening passively)
User action →  collect()       (gather all signals)
            →  detect(results) (evaluate → "human" | "bot")
```

---

## Detection Signals

### Automation Framework Fingerprints

| Signal | What It Detects |
|---|---|
| `webdriver` | `navigator.webdriver = true` — set by Selenium, Playwright, Puppeteer |
| `chromeDriver` | ChromeDriver-specific artifacts on `window.document` and duplicate globals (`Array`, `Promise`, `Symbol`) |
| `wrongChromeOrder` | Chrome extension APIs appearing in wrong order on `window.chrome` |
| `inconsistentChromeObject` | Missing or spoofed `window.chrome` object structure |
| `iframeChromeRuntime` | `chrome.runtime` present inside an iframe (normal Chrome removes it) |
| `oldSelenium` | Legacy Selenium properties (`__selenium_unwrapped`, `_Selenium_IDE_Recorder`, etc.) |
| `playwrightOrientation` | Playwright sets `screen.orientation` to a non-standard value |
| `playwrightWebKit` | Playwright WebKit leaves detectable properties on `window` |
| `phantomWindow` | PhantomJS-specific properties on `window` |

### Inconsistency / Spoofing Signals

| Signal | What It Detects |
|---|---|
| `inconsistentCloneError` | `structuredClone` error message differs from native Chrome behavior |
| `toStringSpoofed` | Native function `.toString()` returns spoofed result (stealth patches detected) |
| `inconsistentPermissions` | `navigator.permissions.query` returns values inconsistent with actual browser capabilities |
| `fakeCreateElement` | `document.createElement` patched or returning wrong prototype |

### Environment / Rendering Signals

| Signal | What It Detects |
|---|---|
| `webGLDisabled` | WebGL completely absent — common in minimal headless environments |
| `webglRenderer` | WebGL renderer string matches known VM/software renderers: SwiftShader, LLVMpipe, VirtualBox, VMware |
| `canvasFingerprint` | Canvas renders a blank image — headless bots often can't produce real pixel output |
| `hiddenScroll` | Scrollbar width is 0 — headless browsers don't render real scrollbars |
| `noHovermq` | CSS `hover: hover` media query fails — bots have no pointer device |
| `firefoxDevTools` | Firefox DevTools protocol artifacts present |

### Behavioral Signals

| Signal | What It Detects |
|---|---|
| `mouseEntropy` | Zero or robotic mouse movement — bots move in perfectly straight lines or not at all |

### Stack Trace Traps

These are active traps set via `enableTraps()`. DOM methods (`querySelector`, `getElementById`, `eval`) are wrapped to inspect their call stack at runtime.

| Trap | What It Detects |
|---|---|
| `errorTrapPhantomJS` | `phantomjs` in stack trace |
| `errorTrapPuppeteer` | `puppeteer` in stack trace |
| `errorTrapPlaywrightChrome` | `t.default.evaluate` in stack trace |
| `errorTrapPlaywrightFirefox` | `juggler` in stack trace |
| `errorTrapPlaywrightWebKit` | `evaluate@` / `callFunctionOn@` in stack trace |
| `errorTrapSeleniumChrome` | `callFunction` + `apply.css selector` in stack trace |

---

## Usage

Build the library:

```bash
npm run build
```

This outputs `botdetect.min.js` (with polyfills) and `botdetect-clean.min.js` (without).

Include one on your page:

```html
<script src="botdetect.min.js"></script>
```

Initialize on page load:

```javascript
BotDetect.collector.enableTraps();
```

Evaluate on a user action:

```javascript
const results = await BotDetect.collector.collect();
// results: string[] of triggered signal names

const verdict = BotDetect.detector.detect(results);
// verdict: "human" | "bot"
```

### Proof-of-Work Integration

Tie the verdict to a server-side token so it can't be bypassed by skipping the JS:

```javascript
BotDetect.detector.setProofOfWorkFn((isBot, token) => {
  return isBot ? sha256('bot' + token) : sha256('human' + token);
});

const verdict = BotDetect.detector.detect(results, serverToken);
// Send 'verdict' to your backend and verify server-side
```

---

## Architecture

```
src/
├── index.ts                  # Exports BotDetect.collector + BotDetect.detector
├── collector/
│   ├── Collector.ts          # Runs all detections, manages traps
│   ├── IframeContext.ts      # Sandboxed iframe for cross-context checks
│   ├── setTrap.ts            # Stack-trace trap factory
│   ├── utils.ts              # isNative, isChromium, isWebKit helpers
│   └── detections/           # One folder per signal (20 total)
└── detector/
    └── Detector.ts           # Maps signals → bot/human verdict
```

Each detection is an `async () => Promise<boolean>` function. `true` = suspicious. The `Detector` evaluates them with both single-signal rules and AND-combination rules (e.g. `firefoxDevTools + hiddenScroll` together = bot).

---

## Detected Bots

- PhantomJS
- Selenium (Chrome / Firefox)
- Selenium with undetected-chromedriver
- Selenium stealth
- Puppeteer (Chrome / Firefox)
- Puppeteer-extra-plugin-stealth
- Playwright (Chrome / Firefox / WebKit)
- SecretAgent / Hero

---

## Limitations

- Signals were validated against automation tools as of 2021–2024. Stealth tools evolve.
- JavaScript-only: bots that bypass page load entirely (raw HTTP) won't be caught here — use CSRF tokens and server-side rate limiting alongside this.
- `mouseEntropy` requires actual mouse movement; touch-only or keyboard-only users will be flagged. Consider excluding mobile UAs or weighting this signal lower.
