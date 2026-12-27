# Security Policy

## Supported Versions

This project (`My_Blog_Space`) is actively developed on the `main` branch. Security updates are applied to the latest release and the default branch only.

| Version | Supported          |
| ------- | ------------------ |
| `0.1.x` (`main`) | :white_check_mark: |
| `< 0.1.0` | :x: |

## Reporting a Vulnerability

Please **do not** report security vulnerabilities through public GitHub issues, discussions, or pull requests.

Instead, report vulnerabilities privately using **GitHub Security Advisories**:

1. Go to the repository's [Security Advisories](https://github.com/Duc-T-Nguyen/My_Blog_Space/security/advisories/new) page.
2. Click **"Report a vulnerability"** to submit a private report directly to the maintainer.

### What to Include

To help reproduce and resolve the issue quickly, please include:

- A clear description of the vulnerability and its potential impact.
- Step-by-step instructions or a minimal proof of concept to reproduce the issue.
- Affected files, routes, or dependencies (including version numbers from `package.json` / `package-lock.json`).
- Any suggested fix or mitigation, if you have one.

### Response Timeline

Because this is a personal project, responses are handled on a best-effort basis with the following targets:

- **Acknowledgement:** Within 3–5 business days.
- **Initial assessment & status update:** Within 7–10 business days.
- **Resolution & disclosure:** Once a fix is verified and merged, a patch will be released and coordinated disclosure can proceed.

## Scope

### In Scope

- Vulnerabilities in the application source code (`src/`, `index.html`, `vite.config.mjs`).
- Cross-site scripting (XSS), injection, or unsafe content rendering (including Markdown/HTML rendering as blog content features expand).
- Known vulnerable dependencies declared in `package.json` or `package-lock.json`.
- Misconfigurations in build, routing, or deployment headers (e.g., Content Security Policy, external link handling).

### Out of Scope

- Vulnerabilities in third-party services or hosting platforms outside this repository's control.
- Issues that only affect outdated, unsupported browsers.
- Social engineering, phishing, or attacks requiring physical access to a user's device.

## Security Practices

- **Dependency hygiene:** Run `npm audit` regularly and keep React, React Router, and Vite dependencies up to date.
- **Safe rendering:** Avoid `dangerouslySetInnerHTML`; when rendering Markdown or rich blog content, use a maintained renderer with HTML sanitization enabled.
- **External links:** Use `rel="noopener noreferrer"` on external links that open in a new tab (`target="_blank"`).
- **No secrets in client code:** Never commit API keys, tokens, or private credentials to the repository or expose them via client-side `VITE_` environment variables.
