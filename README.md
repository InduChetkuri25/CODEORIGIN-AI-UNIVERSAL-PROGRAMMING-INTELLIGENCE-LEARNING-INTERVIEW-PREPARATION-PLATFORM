# CodeOrigin AI

[Open the live app](https://induchetkuri25.github.io/CODEORIGIN-AI-UNIVERSAL-PROGRAMMING-INTELLIGENCE-LEARNING-INTERVIEW-PREPARATION-PLATFORM/app/) · [Solve a coding question](https://induchetkuri25.github.io/CODEORIGIN-AI-UNIVERSAL-PROGRAMMING-INTELLIGENCE-LEARNING-INTERVIEW-PREPARATION-PLATFORM/app/#/import) · [Download Android v1.2.1](https://induchetkuri25.github.io/CODEORIGIN-AI-UNIVERSAL-PROGRAMMING-INTELLIGENCE-LEARNING-INTERVIEW-PREPARATION-PLATFORM/CodeOrigin-AI-v1.2.1.apk)

CodeOrigin AI is a programming practice app for laptops and Android. It includes 241 lessons, 100 coding problems, 10 company-themed study plans, a code editor, and interview practice. The study plans use original exercises.

## Get a code-only answer

Open **Photo solver** and type a problem, paste a screenshot, choose a file, or take a photo. The practice library can match known tasks offline and display Python or JavaScript code. Examples, explanations and local similarity results stay collapsed. You can copy the solution or run it yourself.

For a new problem, select **Online AI** on the web, sign in with Puter, choose a language, then select **Generate answer**. This sends your question and any attached photos to Puter and its AI provider. Account limits and charges may apply. Review generated code before running it. Local code comparison cannot establish plagiarism or authorship.

## Use offline

- **Laptop or phone** — Open the web app while online. Choose **Install app** and wait for **Offline ready**. Install through your browser menu.
- **Android 8 or later** — Use the signed [APK](https://induchetkuri25.github.io/CODEORIGIN-AI-UNIVERSAL-PROGRAMMING-INTELLIGENCE-LEARNING-INTERVIEW-PREPARATION-PLATFORM/CodeOrigin-AI-v1.2.1.apk) with a current Android System WebView. The app includes offline assets and opens online AI in your browser. [Verify the APK checksum](https://induchetkuri25.github.io/CODEORIGIN-AI-UNIVERSAL-PROGRAMMING-INTELLIGENCE-LEARNING-INTERVIEW-PREPARATION-PLATFORM/CodeOrigin-AI-v1.2.1.apk.sha256).
- **Local models** — Supported browsers can use an installed model. You can also select a compatible GGUF file. No model weights are included.

## Run the source

Use Node.js 24 and npm in the repository root.

```sh
npm ci
npm run build
npm start
```

Open [localhost on port 3000](http://localhost:3000). The server edition includes optional accounts and synchronization. See the [server configuration guide](apps/api/README.md) for details.

## Test

Use Python 3 and Chromium for the coding and browser suites. If Chromium is missing, run `npx playwright install chromium`.

```sh
npm test
npm run test:browser
npm run test:e2e
```

## Repository layout

| Path | Contents |
| --- | --- |
| `apps/web` | React and TypeScript web app |
| `apps/android` | Native WebView shell and APK build script |
| `apps/api` | Express API and PostgreSQL storage |
| `packages/content` | Lessons, problems, plans and interview material |
| `packages/runner` | In-browser Python and JavaScript execution |

The `main` branch contains the source. GitHub Pages serves the built app and signed Android downloads from `gh-pages`. See [build status](STATUS.md) for verification results and limitations.

Developed by Chetkuri Indu.
