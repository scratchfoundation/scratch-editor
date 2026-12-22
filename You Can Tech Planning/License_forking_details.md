# License & Forking Details: Developer Instructions

> **Audience:** developers of this repo (a fork of the Scratch Foundation's `scratch-editor` monorepo, customized for LEGO® WeDo 2.0).
> **Goal:** ship a modified version, including on the Google Play Store, that complies with the upstream license and trademark terms.
> **Decision:** this repository stays **public**.
>
> *This is a practical reading of the license, not legal advice. Have a lawyer who knows open-source licensing review it before a commercial launch.*

---

## 1. What license applies

| Item | Finding |
|---|---|
| Root `LICENSE` | GNU **Affero** General Public License v3 (AGPL-3.0) |
| `package.json` license field (root and every package under `packages/`) | `AGPL-3.0-only`. "Only" means v3 exactly; we can't move to a later version. |
| `TRADEMARK` | Scratch name, logo, Scratch Cat, Gobo, Pico, Nano, Tera and Giga are Scratch Foundation marks. They "may not be used to endorse or promote products derived from this software without specific prior written permission." |

The AGPL is a **copyleft** license. We may use, modify, sell and distribute this code. Anything we distribute that is built from it must also be AGPL-3.0, with full source available to the people who receive it.

## 2. What's allowed and what's required

| Activity | Allowed? | Condition |
|---|---|---|
| Fork and modify | ✅ | None beyond keeping notices (AGPL §2). |
| Publish on Google Play | ✅ | This counts as "conveying" object code, so §4–6 apply (see below). |
| Charge for the app | ✅ | We can't charge for the source beyond reasonable cost, and we can't stop redistribution. |
| Host it as a web app | ✅ | §13: users interacting with it over a network must be offered the source. |
| Add closed-source code to the app | ❌ | Code compiled, bundled or linked into the app becomes part of one AGPL work (§5c). Only truly separate programs, such as a backend reached through an API, can have their own license. |
| Add terms that restrict users (no-redistribution or no-modification clauses, EULA terms that conflict) | ❌ | §10 forbids adding restrictions. |

Because the repo is public, the source-availability requirement is mostly met already. The checklist below makes sure it's met **for each shipped build**.

---

## 3. Compliance checklist

### 3.1 Keep the upstream notices
- [ ] Keep the root `LICENSE` file unchanged.
- [ ] Keep the `TRADEMARK` file. Add our own trademark note too (see §4).
- [ ] Don't remove copyright headers, license headers or warranty disclaimers from any source file.
- [ ] Keep every `LICENSE` / `NOTICE` file that comes with dependencies.

### 3.2 Mark our changes (AGPL §5a)
- [ ] Add a "Modified version" notice at the top of `README.md`, for example:
  > This is a modified version of the Scratch editor (https://github.com/scratchfoundation/scratch-editor), © Scratch Foundation, licensed under AGPL-3.0-only. Modified by YouCanTech, starting December 2026. Changes include: WeDo 2.0-focused UI, Web Bluetooth robot connection, icon-based blocks, and more (see git history).
- [ ] Rewrite the rest of the README so it describes **our** product and no longer reads as the official Scratch repository.
- [ ] Optional but recommended: add a short "Modified by YouCanTech, <year>" comment at the top of files we substantially change. Git history alone counts as a weak form of notice.

### 3.3 Licensing of our code (AGPL §5b–c)
- [ ] Our changes and additions are licensed **AGPL-3.0-only**. Keep `"license": "AGPL-3.0-only"` in every `package.json`.
- [ ] Update `author`, `name`, `description`, `repository`, `homepage` and `bugs` in `package.json` files where they would make the package look like the Scratch Foundation's official release. For example, change the root `"name": "scratch-editor"` and `"author": "Scratch Foundation"` to ours. You may name the Scratch Foundation as the original author in `contributors` or in the README.
- [ ] Any Android wrapper we add (Capacitor, Cordova, TWA, a custom WebView app, and so on) that bundles this editor is part of the same work. Put it in this repo, or in another public repo, under AGPL-3.0.

### 3.4 In-app legal notices (AGPL §5d)
The app is interactive, so it must show "Appropriate Legal Notices." Add an **About / Legal** screen that can be reached from the menu and shows:
- [ ] Copyright: "© Scratch Foundation and contributors; modifications © YouCanTech."
- [ ] A statement that the app is free software licensed under **GNU AGPL v3**, with the full license text (bundled) or a link to it.
- [ ] The no-warranty statement (for example, "This program comes with ABSOLUTELY NO WARRANTY," per AGPL §15–16).
- [ ] A **link to the source code** for this version (see §3.5).
- [ ] A link to the third-party licenses (see §3.6).
- [ ] The trademark disclaimer from §4.

### 3.5 Source code for every release (AGPL §6d, §13)
The Play Store is network distribution, so we satisfy §6 through option **6d**: free access to the source from a designated place, with clear directions next to the download.
- [ ] Tag every release in git (for example `v1.2.0`) and push the tag. The tagged commit must contain **everything** needed to rebuild that exact build: the Android wrapper, build scripts and config, and lock files.
- [ ] Don't keep build-critical code or config only in private repos or CI secrets. Signing keys and API secrets are the exception: they are **not** part of Corresponding Source and must stay private.
- [ ] Put the source link in the **Play Store listing description**, for example: "Source code: https://github.com/tewengert/yct-scratch-wedo-editor (AGPL-3.0)."
- [ ] The in-app About screen links to the matching tag. Ideally it builds the link from the app version automatically.
- [ ] Keep old release tags available as long as those versions can still be downloaded. Never delete or force-push over release tags.
- [ ] If we also host the editor on the web, include the same source link in that UI (§13).

### 3.6 Third-party licenses
- [ ] Generate a third-party license file from the dependency tree (for example with `license-checker`, `npx license-report`, or a webpack license plugin), ship it in the app, and link it from the About screen.
- [ ] Check for any dependency licensed in a way that conflicts with AGPL-3.0 (rare in this tree, but check after adding new dependencies).
- [ ] Media library assets (`packages/scratch-gui/src/lib/libraries/{sprites,costumes,backdrops,sounds}.json` and the assets they point to) may be licensed differently from the code, and some depict trademarked characters. **Check their license before shipping them.** If it's unclear, remove them or replace them with our own assets.

### 3.7 Don't block modified versions (AGPL §6 "Installation Information")
- [ ] Don't add anything that prevents users from building and installing a modified version on their device (for example, server checks that refuse unofficial builds). Standard Android sideloading meets this requirement.

---

## 4. Trademarks (separate from the code license)

The AGPL covers copyright, **not** trademarks. A fork must not look like an official Scratch product. Google Play will also remove apps that impersonate another brand.

### Scratch Foundation marks
- [ ] **Product name:** don't use "Scratch" in the app name, package ID, icon or store title. Pick our own brand.
- [ ] **Replace** the Scratch logo, Scratch Cat (including the default sprite), and the Gobo, Pico, Nano, Tera and Giga artwork in the UI, splash screen, app icon, favicon, store graphics and screenshots.
- [ ] Remove or replace in-app links and text that send users to scratch.mit.edu as if it were our service. Examples: "Share," "See Project Page," and Scratch account or login features.
- [ ] A **factual** attribution is fine and encouraged: "Based on the open-source Scratch editor by the Scratch Foundation." Don't say or suggest that the Scratch Foundation endorses, sponsors or is affiliated with us.
- [ ] Add a disclaimer to the README, the About screen and the store listing:
  > Scratch is a project of the Scratch Foundation. This app is not affiliated with, sponsored by, or endorsed by the Scratch Foundation. LEGO® and WeDo are trademarks of the LEGO Group, which does not sponsor, authorize, or endorse this app.

### LEGO / WeDo marks
This repo targets LEGO® WeDo 2.0 hardware. "LEGO" and "WeDo" are LEGO Group trademarks, and the WeDo illustrations (`packages/scratch-gui/src/lib/libraries/extensions/wedo2/*.svg`) show LEGO products.
- [ ] Use "WeDo 2.0" only **descriptively** (for example "works with LEGO® WeDo 2.0"), not as part of our product name or logo. The repo name `yct-scratch-wedo-editor` is fine internally but should not be the public app name.
- [ ] Check whether the WeDo illustrations can be used in a commercial app, or replace them with our own artwork.

---

## 5. Release procedure (summary)

1. Make sure the branch contains everything needed to build, including the Android wrapper and build config.
2. Bump the version, regenerate the third-party license file, and confirm the About screen shows the right version and source link.
3. Create a git tag and push it: `git tag vX.Y.Z && git push origin vX.Y.Z`.
4. Build and sign the APK/AAB. Signing keys stay private.
5. In the Play Store listing, include: our own name and icon (no Scratch or LEGO marks), the source link, the AGPL-3.0 license statement, and the trademark disclaimer.
6. Keep the tag and repo public for as long as that version is distributed.

## 6. AGPL quick reference

| Section | What it requires of us |
|---|---|
| §2 | We may run and modify the code freely. |
| §4 | Verbatim copies keep all notices. |
| §5a | Modified versions carry prominent notices of the changes and dates. |
| §5b–c | The whole modified work is licensed AGPL-3.0. |
| §5d | Interactive UIs display Appropriate Legal Notices. |
| §6d | Network distribution: give free access to the Corresponding Source, with clear directions. |
| §6 (User Products) | Don't prevent users from installing modified versions. |
| §8 | Breaking the terms ends our license. Fixing the problem within 30 days of the first notice restores it. |
| §10 | No added restrictions on recipients. |
| §13 | Users interacting over a network must be offered the source. |

Full text: [`LICENSE`](LICENSE) · https://www.gnu.org/licenses/agpl-3.0.html
