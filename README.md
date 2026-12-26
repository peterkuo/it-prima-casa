# IT Prima Casa Buying Tax (`it-prima-casa`)

**Live App**: https://peterkuo.github.io/it-prima-casa/ · **Public Directory**: https://peterkuo.github.io/webApps/

A 100% client-side, offline-capable calculator for residential property purchase taxes in Italy (`IT` region only). Compares **Prima Casa** vs. **Seconda Casa** side-by-side using **Valore Catastale** (`Rendita × 115.5 / 126`) for private/non-IVA Registro deeds or declared purchase price for builder IVA sales.

> **Disclaimer**: For local estimation reference only — not official tax, legal, or notary advice. Models 2025–2026 Italian Agenzia delle Entrate / D.Lgs. 23/2011 rules.

## Features

- **Side-by-Side Comparison**: Instant Prima Casa vs. Seconda Casa tax totals, effective % of purchase price, and Prima Casa savings pill.
- **Private / Non-IVA (Registro)**: Applies *Prezzo-Valore* multipliers (`Rendita × 115.5` for Prima Casa at 2% min €1,000; `Rendita × 126` for Seconda Casa at 9% min €1,000) plus €50 ipotecaria and €50 catastale.
- **Builder / Developer (IVA)**: Applies 4% (Prima Casa) vs. 10% (Seconda Casa) on the purchase price plus €200 registro + €200 ipotecaria + €200 catastale (with a reminder on typical €230 bollo + €90 tassa ipotecaria deed duties).
- **Luxury Category Toggle (`?` Dialog)**: Switch to `A/1, A/8, A/9` luxury rules (excludes Prima Casa relief: 9% registro `×126` or 22% IVA).
- **100% Local & Offline**: All inputs stay in browser `localStorage` on your device. Zero tracking of inputs, zero runtime CDN dependencies.
- **Languages**: Supports Italian (`it`) and English (`en`) UI per `(A)`-class region-specific rules (`IT`).

## Page views

On the official site, [GoatCounter](https://www.goatcounter.com/help/privacy) counts online page visits under the fixed path `/it-prima-casa/`. The request uses a fixed title and a random cache buster. It excludes URL parameters, fragments, user input, and actions. Local previews, offline launches, and downloaded files skip counting.

## Updates and offline use

Browser tabs check for a new release each time you open or reload the page. An installed app keeps a separate copy. Use **? → Check for updates and install** in the installed app to upgrade it.

With the page focused, use `Ctrl+S`, `⌘S`, or **? → Download offline HTML** to save a standalone single-file copy (`offline.html`) that works offline without a server.

For iPhone and iPad, use Safari's Share menu and **Add to Home Screen**. For Android phones and tablets, open Chrome's menu and choose **Install** or **Add to Home screen**.

## Development

Use Node.js 22.15+ or 24+ and Git. Run from the project root:

```sh
node tools/icons.mjs
node tools/prepare-preview.mjs
node --test tools/verify.mjs
node tools/preview.mjs
```

## Author and license

I write under the pen name TaiOne, which sounds like Taiwan. If these little tools make your day a bit easier, I hope they'll bring Taiwan a little closer to your heart.

[MIT License](LICENSE) · [Handoff](docs/HANDOFF.md)
