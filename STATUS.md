# CodeOrigin AI · Build status

Learn. Think. Code. Practice. Verify. Succeed.

Developed by Chetkuri Indu

## Public release v1.2.1

- [Open CodeOrigin AI](https://induchetkuri25.github.io/CODEORIGIN-AI-UNIVERSAL-PROGRAMMING-INTELLIGENCE-LEARNING-INTERVIEW-PREPARATION-PLATFORM/app/)
- [Download Android APK v1.2.1](https://induchetkuri25.github.io/CODEORIGIN-AI-UNIVERSAL-PROGRAMMING-INTELLIGENCE-LEARNING-INTERVIEW-PREPARATION-PLATFORM/CodeOrigin-AI-v1.2.1.apk)

The GitHub Pages and Android editions save work on each device. Both include the local tutor, Python, JavaScript and course library. CodeOrigin accounts and cloud sync require the separate server edition. Online AI in the web solver uses a Puter account. The APK opens the online solver in the browser without transferring the question or photo. The APK targets Android 8 or later with an up-to-date Android System WebView. Keep the private signing key outside the repository for updates. The signed APK SHA-256 is `e888a558244b4a0b5cd46b06b8c16372feb7b415d7e42a9b1c9690477dfa0e2f`.

The public site serves static files from the dedicated `gh-pages` branch. Source and build instructions are on `main`.

### Solve a photo

1. Open **Photo solver**. Choose **Online AI** for a new task and sign in with Puter. Choose the target language, then paste a screenshot, take a photo or upload a question. Review extracted text and remove private details. Select **Generate answer**. This sends the selected images and question to Puter and its provider. Account limits and charges may apply. Optional automatic sending lasts only for the current solver view. Combined and mixed uploads require manual generation.
2. Coding answers show the program directly. Use **Test code** for a generated Python or JavaScript program or **Run example** for a library program. Review the code first. A passing sample cannot verify all inputs. Open **Example and explanation** for optional help with a library exercise.
3. Open **Similarity check** to inspect normalized five-token overlaps against 200 reference programs and up to 20 recent submissions. Built-in answers exclude both references for that exercise. You can paste another solution to compare locally. This does not search the web or establish plagiarism or authorship.
4. Offline, try **Practice library** for known questions. OCR works best on printed English. Review extracted numbers and operators. For other questions, **Browser AI** appears only for a model already available on your device. **Local model** accepts a trusted instruction-tuned GGUF file and uses extracted text. No model weights are bundled or downloaded. Large files may exceed phone memory.

The browser suite used controlled replies for device vision and Puter. The production SDK loaded, and invalid GGUF files were rejected offline. No real provider account, local weights or physical Android device were used.

Ten company study plans each select 20 drills from the shared library. These are practice sequences created for learners and do not establish actual employer interview questions. The native Android clipboard and camera integration needs a physical-device check.

## Run and install the server edition

This project is a Progressive Web App. Clone the repository or extract its source ZIP. The build creates `dist/`. Run the following from the folder with `package.json`, using Node.js 24 and npm.

```sh
npm ci
npm run build
npm start
```

The Express server serves the app and API on port **3000**. On the laptop running the server, enter `localhost:3000` in Chrome or Edge. The server keeps its embedded PostgreSQL database in `.data/postgres`. Starting two processes against the same database directory can cause lock conflicts. To edit the frontend with hot reload, keep the API running and run `npm run dev` in a second terminal. Test offline behavior against the production server.

For guest-only use after building, serve the `dist` folder with `python3 -m http.server 3000 --bind 127.0.0.1 --directory dist`. This mode has no server accounts or sync.

For remote devices, use the public web app or serve your own installation over HTTPS. A server installation needs persistent storage.

1. Open the app on each device while connected. Guest access is immediate. Use **Personalize** to select learning preferences or **Account → Create account** to register.
2. Choose **Install app** from the sidebar. Wait for **Offline ready**. The build precaches about 28 MiB before browser storage overhead. A phone needs its own first load. Avoid private browsing for installation.
3. On a laptop, use the browser's install icon or menu. On Android Chrome, use **⋮ → Add to Home screen → Install**. Launch from the new icon and try a lesson or the code editor with the connection off.
4. Enable cloud sync explicitly in Settings if desired. Export backups before clearing site data or changing origins. Storage and session state belong to the current browser profile and origin. A shared device profile exposes the same local workspace across sign-ins.

## Counts and capabilities

- **241 lessons and 241 primary quiz prompts** across 39 tracks. Each track has material at all six levels. Python has 10 lessons and JavaScript has 9. Each other track has six concise reading lessons. These are selective topic sequences.
- **100 original coding problems**, with 11 Beginner, 38 Easy, 36 Medium, 11 Hard and 4 Expert. There are 200 reference programs, 1,484 base cases per runtime and additional generated inputs. The app reports results for the executed cases.
- **34 DSA topics** include browser-executed JavaScript traces. There are 12 career templates, 12 interview role sets, 5 company scenarios including General, and 60 distinct rendered prompts across the noncoding interview combinations including six aptitude questions. Role-specific rewordings count separately. Coding interviews draw from the same 100 problems.
- **Tier A · 2** — Python 3 via Pyodide and JavaScript via browser workers.
- **Tier B · 0 connected** — The optional Piston adapter discovers server runtimes at deployment time.
- **Tier C · 0 connected** — No external device runtime integration.
- **Tier D · 37** — Legacy Python 2, Java, C, C++, C#, TypeScript, Go, Rust, Kotlin, Swift, Ruby, PHP, Scala, R, Dart, Lua, Perl, Bash, Julia, MATLAB, Haskell, Elixir, Erlang, Groovy, Objective-C, Visual Basic, SQLite, MySQL, PostgreSQL, Oracle SQL, SQL Server, HTML, CSS, React, Node.js, Express.js and REST APIs. Study snippets and quizzes are available. Model-based generation requires a configured provider.

## Feature audit

Complete means exercised in this build within the named scope. Partial identifies implemented functionality with limitations or outstanding validation. Placeholder identifies unavailable capabilities.

| Feature | Status | Scope and limitations |
| --- | --- | --- |
| Dashboard, responsive navigation, search, theme | Partial | Desktop and phone-width page sweeps passed. Keyboard, screen reader, tablet and theme combinations need wider manual review. |
| Installability and offline shell | Complete | Production manifest and service worker passed Chromium installability checks in normal profiles. Offline reload, lazy routes, lessons, diagnostic, both interpreters and retained drafts passed. |
| Physical device installation and live delivery | Partial | Desktop Chromium and Pixel 7 emulation were tested. GitHub Pages reported a successful deployment. Eighteen browser checks passed locally under the release subpath. The APK passed signature, alignment and asset checks. Physical Android installation remains unverified. |
| Guest, registration, profile, skippable onboarding | Complete | Guest access, preferences, accounts and account deletion exercised. Email recovery and ownership confirmation are outside this build. |
| Local storage and portability | Complete | Versioned Dexie database, device export and restore, device storage estimates and signed course pack round-trip exercised. The receiving app checks pack signature and exact catalog matches. Pack keys identify content integrity, not a trusted publisher. |
| Selective downloads, QR and sharing | Partial | Export individual lessons or courses and import matching signed packs by file. All core tracks come in the cache. The optional HTTPS lesson QR link needs a reachable deployment. There is no device-to-device transfer server. |
| Network modes, status, online sync | Partial | Offline forces local work. Automatic and Online both attempt available APIs. Stored pending data retries on reconnect and periodically while open. Two-device revision conflicts offer export and explicit selection of either copy. The unit is a snapshot up to 10 MiB. Concurrent editing in multiple tabs and closed-app background retry need further work. |
| Course depth, lesson format and teacher | Partial | Examples, rules, use cases, line explanations, corrections, questions, notes and exercises. Checked primary and alternate Python/JS examples and grading. Reading tracks use snippets with environment requirements. Full language histories, all specialist topics, comprehensive projects and mastery assessment remain incomplete. |
| Multilingual teaching, speech | Partial | Simple and technical English, Telugu, Hindi and mixed modes, local Indic fonts, ten lessons with both local translations, optional connected translation, device read-aloud and browser speech recognition. Voice availability and privacy depend on the browser. Translation and speech were not tested with live providers. |
| Roadmaps, recommendations, adaptation | Partial | Role templates use selected language, interests, time, recent misses and achievement data. Daily practice accounts for help, elapsed time, attempts and independent solves. Heuristic estimates omit a calibrated mastery model and measured implementation efficiency. |
| Practice catalog and filtering | Partial | Search, topic, difficulty, attempt status, Python/JS, samples, starter code, hints, time/space estimates, references and issue reporting. Rich role/category filters, SQL execution and large-scale editorial publishing remain incomplete. |
| Exercise styles and labs | Partial | Lesson MCQs, cloze checks, output prediction, debugging, seeded-bug exposure, reasoning checklist, Feynman exercises, translation, reverse engineering and a small ticket exercise. Limited exercise banks and rule-based grading. |
| DSA and visualization | Partial | 34 topics with editable JavaScript, trace stepper, complexity, pitfalls, interview and prediction exercises. There is no full easy-to-hard bank for each topic or general recursion-tree renderer. |
| Browser editor and execution | Complete | Python and JavaScript multi-file execution with stdin, stdout, errors, bounded output, cancellation and timeout checks passed. Browser memory limits remain best effort. A batch shares one disposable worker. |
| Server and local runtime adapters | Partial | Piston client and backend tested against a local fixture. Real provider, network isolation and resource enforcement require operator configuration and review. |
| Input and extraction | Partial | Text, code, templates, sample pairs, consent-gated camera/files, drag and paste, multi-image OCR and PDF extraction. English screenshot OCR, PDF text and sample checks exercised. Handwriting, scans and unusual formats require user review. Read-only GitHub App flow requires OAuth configuration. |
| Solving workflow and personalized code | Partial | Nine named stages, local constraint checks and templates, comparison guidance, execution, diagnosis, retesting and export. Generation, translation and review prompts include preferences. No general optimality proofs or guaranteed signature preservation. |
| AI provider, quota and fallback | Partial | Server-side proxy, authentication, per-account cache, daily 20 uncached-call limit, output budgets, rate limiting, optional Ollama then primary and secondary provider. Adapter tests used fixtures. Real model inference requires credentials or a running local provider. The offline guide uses saved material and keyword matching. |
| In-browser neural inference | Partial | Browser LanguageModel and optional single-thread WASM GGUF inference. Model weights and compatible hardware are required. |
| Reference validation and submission tests | Complete | Every shipped problem ran in both languages against base and generated tests, with separate small-input oracles checked against authored samples. Passing a suite describes only the tested inputs. |
| Extended verification and self-correction | Partial | Exhaustive small inputs, seeded random cases, boundaries, duplicate and ordering cases, failure reports, shortest tested counterexamples and selected fix candidates. Universal property, metamorphic, stress, numeric overflow, memory-limit and multi-answer handling remain incomplete. |
| Misconceptions, practice variants and profiler | Partial | Selected error, off-by-one and type diagnoses, retests and variant generation, measured repeated timing samples, growth comparisons and noise caveats. Limited taxonomy and device-dependent clock resolution. |
| Originality, reasoning and provenance | Partial | Token overlap, opt-in bounded edit snapshots, replay and export with limitations. Similarity and local history cannot establish human or AI authorship. |
| Notes, bookmarks, mistakes, solutions | Complete | Browser checks covered bookmarks, language-filtered mistake history, notes, saved submissions and reopening code. |
| Flashcards and progress | Partial | SM-2-style scheduling and reload, confidence summaries, streaks, XP, milestones, calendar reminders and printable course records. Local certificates have no external accreditation or verification. |
| Interviews and placement | Partial | Timed coding, aptitude, technical, HR/STAR and system-design rounds, whiteboard, follow-ups, local reports, history and resume/project checklist. Offline diagnostic grading and report persistence tested. Keyword feedback does not establish readiness. |
| Assessment controls | Partial | In-app limits on paste, hints, solutions and tutor controls. No proctoring or cross-device enforcement. |
| Data controls, abuse and privacy | Partial | Deletion, reports, optional aggregate analytics, crash counts, legal pages, consent and quota controls. No independent security, legal or DPDP/GDPR compliance review. |
| Admin and content quality | Partial | API tests covered reports, moderation, account suspension and aggregate counters. Operator grants access by setting ADMIN_USER_ID. No full in-app authoring CMS. |
| Educator dashboard and paid plans | Placeholder | Free practice and quota messaging only. |
| Build pipeline, performance, accessibility | Partial | Type checks, build, API tests, browser tests, CI configuration, artifact packaging and dashboard accessibility run locally. GitHub Pages deployment succeeded. Full-stack hosting, physical low-end device performance and a full accessibility audit remain outstanding. |

## Reproduce the checks

Use Node.js 24, Python 3 and Chromium. The browser suites use `/usr/bin/chromium` when available. Else set `CHROMIUM_PATH` or run `npx playwright install chromium`. Run from the repository root after `npm ci`.

| Command | Observed result |
| --- | --- |
| `npm run build` | TypeScript and production build passed. 71 entries in the server build precache and 69 in the Pages build. Vite reported large JavaScript chunks. |
| `npm test` | Nine API tests passed. 100 problems passed 21,818 input cases per language in Node.js and Python 3, including samples and extended generated suites. |
| `npm run test:browser` | Python and JavaScript isolation, multiple files, cancellation, timeouts and errors passed. 241 lessons passed structure checks. 38 browser lesson examples produced output, 34 traces produced valid frames and each language passed 3,064 problem cases in Chromium. |
| `npm run test:e2e` | Eighteen tests passed, including simulated model responses, invalid local-model handling, offline photo answers, company plans and filters. Both desktop and Android emulation passed offline restart, editing, mobile widths, lesson grading, aptitude grading and report persistence. |
| `npx lighthouse http://localhost:3000 --only-categories=accessibility --chrome-flags="--headless"` | Lighthouse 13.8.0 scored 100/100 on the dashboard. This version has no PWA score. Manifest, Chromium installability and offline checks ran separately. |
