# iHelp — installable incident-reporting demo

**Based on our leading Rapid Emergency System (RES)**

A responsive Progressive Web App (PWA) prototype for the iHelp incident-reporting project. It includes email-or-phone sign-in/sign-up, an account-free urgent-report path, a standard reporting workflow, optional location capture, evidence selection, duplicate-incident linking for registered reports, category-based example authority routing, and per-authority referral status simulation.

## Run locally

Service workers and geolocation require a secure context. For local testing, use `localhost`:

```bash
cd ihelp-pwa
python3 -m http.server 8080
```

Open <http://localhost:8080> in a browser.

For phone installation and real-device geolocation, deploy the folder to an HTTPS static host. No build step or external JavaScript package is required.

## Install on a phone

- **iPhone/iPad:** Open the HTTPS site in Safari, tap Share, choose **Add to Home Screen**, then confirm. The web app opens in its standalone window when launched from the Home Screen.
- **Android:** Open the HTTPS site in Chrome or another supported browser. Use the browser's **Install app** / **Add to Home screen** action. The app may also offer an Install button when the browser exposes the install prompt.

## Account access

People can sign in or create a demo account using either an email address or an international phone number. This is a front-end demonstration, not a deployed authentication service. Choose **Create account** and enter any display name, valid email address or phone number, and a password of at least 8 characters. No credentials are saved or transmitted. The in-memory demo session ends when the page is reloaded.

## Urgent report without an account

The red warning tile on the sign-in/sign-up page opens **Urgent report** without authentication. The urgent form requires only:

1. One incident category.
2. At least one audio or video file.

A description and location are optional. The report is assigned Critical priority in the demo. The file picker accepts up to three audio/video files, up to 50 MB each. The app keeps only the selected file metadata in page memory; the original file is not uploaded or transmitted. Anonymous urgent reports do not create a Resident account and are not linked to a signed-in identity.

The emergency category tiles are ordered with common, time-critical categories first (medical emergency, fire/smoke, road collision, water rescue, etc.). This is an editorial default, not a claim based on measured usage analytics. Reorder the tiles using real, privacy-preserving usage data after deployment.

## Emergency categories and example recipients

The category tiles include medical emergency, fire/smoke, road traffic collision, drowning/water rescue, violence or immediate threat, building collapse, gas/chemical hazard, flooding, electrical hazard, trapped person, missing person, environmental spill, road hazard, hazardous waste, animal rescue, streetlight outage, waste/local pollution, and other/unsure.

The illustrative routing registry includes emergency medical services, fire and rescue, police, water rescue/coast guard, urban search and rescue, search and rescue, civil protection, hazardous-material response, gas emergency operator, electricity network operator, water authority, environmental protection, municipal emergency management, municipal public works/waste services, road/highway authority, animal rescue/wildlife authority, and manual emergency coordination.

The app creates one demo Referral per matching Authority for an Incident, with an independent delivery status. In a real deployment, category matching alone is not enough to determine the legally or operationally responsible local agency. The service must verify the incident location against authoritative service-area boundaries, authority responsibilities, current contact endpoints, dispatch protocols, and fallback procedures. The displayed mapping is illustrative and does not contact any of these organizations.

## English and Arabic language support

The interface includes an English/Arabic switch on the account, home, and urgent-report screens. English is represented with the United Kingdom flag; Arabic uses a locally bundled, custom emblem-inspired icon referring to the League of Arab States (it is not an official League logo or endorsement). The selected language preference is stored locally as `ihelp-language`; no personal or report data is stored with that preference.

Arabic switches the document language to `ar`, sets right-to-left reading direction, mirrors direction-sensitive layout, and keeps coordinates, phone numbers, and other identifiers legible in left-to-right order. English restores left-to-right layout. The interface copy is included in the app bundle, so the language switch works offline after the app shell has been cached.

The home-page “See something that needs attention?” hero uses a translucent, frosted standard material with a clear content hierarchy. It is intentionally not implemented as full Liquid Glass: Apple's current Materials guidance reserves Liquid Glass for the functional layer (navigation and controls) and recommends standard materials for content surfaces.

## What is simulated

- Authentication, account verification, password hashing, and account recovery are not connected to a backend.
- Incident reports, residents, attachments, authorities, referrals, and their statuses exist only in the current page session.
- Selected evidence is not uploaded. The demo stores attachment metadata only; it does not persist the audio/video bytes.
- GPS is requested only after the person explicitly taps **Add current location** / **Use my current location**. Location is optional in the urgent path. The app does not track continuously.
- Authority matching uses an illustrative category-to-recipient map. It does not query authoritative geographical boundaries or a live authority registry.
- Referral status controls simulate Queued → Sent → Delivered → Acknowledged. No real notification or authority message is sent.
- iHelp is not an emergency service or dispatch system. For immediate danger or a medical emergency, contact your local emergency number directly.

## Production work required

Before real use, connect a secure backend and authoritative identity service; implement email/phone verification and passkeys where feasible; if passwords remain, use server-side Argon2id hashing and appropriate multi-factor authentication; enforce authorization, data minimisation and retention; store evidence in private object storage; validate file content and scan uploads; integrate authoritative service-area and category routing; implement a durable transactional outbox and idempotent delivery; add monitoring, audit records, backup/recovery, privacy notices, DPIA where required, and security testing. Anonymous urgent submissions also need a safe case-reference and follow-up model if reporters must later check status without creating an account. Do not treat the demo's client-side checks as security controls.

## Apple Human Interface Guidelines considerations

The web prototype applies relevant HIG principles where they translate to a PWA: familiar controls, concise labels, accessible text alternatives for icons, controls with generous hit areas, visible focus and pressed states, clear field labels, contextual permission prompts, distinct error feedback, support for light/dark and increased-contrast preferences, and reduced-motion support. A web PWA cannot claim full native iOS HIG or VoiceOver conformance without testing on supported Apple devices and assistive technologies.

## Main files

- `index.html` — app shell and PWA metadata
- `styles.css` — red identity, responsive accessible interface and light/dark appearance
- `app.js` — demo authentication, category tiles, urgent anonymous reports, routing and referral flows
- `manifest.webmanifest` — install metadata and red warning icon
- `sw.js` — offline app-shell cache; no user data is cached
- `icons/` — red app icon with white warning triangle and exclamation mark
