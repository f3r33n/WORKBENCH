# WORKBENCH

### Your everyday toolkit, right inside Microsoft Edge.

WORKBENCH is a local-first productivity and data-processing toolkit built for the Microsoft Edge sidebar.

From working with CSV and JSON files to transforming text, generating passwords, using developer utilities and performing everyday calculations, WORKBENCH brings practical tools together in one accessible workspace.

**One sidebar. Multiple utilities. Local-first by design.**

<p align="center">

<!-- PROJECT BANNER -->
<!-- Add your banner at: docs/images/workbench-banner.png -->

<!-- ![WORKBENCH](docs/images/workbench-banner.png) -->

</p>

<p align="center">

[GitHub Repository](https://github.com/f3r33n/WORKBENCH) · [Privacy Policy](./PRIVACY.md) · [Report an Issue](https://github.com/f3r33n/WORKBENCH/issues)

<!-- Add the official Microsoft Edge Add-ons URL after approval -->
<!-- [Get WORKBENCH for Microsoft Edge](YOUR_EDGE_STORE_URL) -->

<!-- Add your Buy Me a Coffee URL when ready -->
<!-- [☕ Support WORKBENCH](YOUR_DONATION_URL) -->

</p>

---

## Contents

- [Why WORKBENCH?](#why-workbench)
- [Features](#features)
- [Screenshots](#screenshots)
- [Privacy and security](#privacy-and-security)
- [Installation](#installation)
- [Technology stack](#technology-stack)
- [Development](#development)
- [Testing and reliability](#testing-and-reliability)
- [Support and feedback](#support-and-feedback)
- [Project status](#project-status)
- [License](#license)
- [Acknowledgements](#acknowledgements)

---

## Why WORKBENCH?

Everyday tasks often require switching between different websites, applications and online utilities.

WORKBENCH aims to make those tasks more convenient by bringing a collection of useful tools directly into the browser sidebar.

The project is built around five principles:

- **Local-first:** User-provided content is processed within the browser by the extension.
- **Convenience:** Access multiple categories of utilities from one workspace.
- **Performance awareness:** Use Web Workers, lazy loading and input safeguards where appropriate.
- **User control:** Customize appearance and application preferences.
- **Practicality:** Focus on useful tools that solve everyday problems without unnecessary complexity.

WORKBENCH does not require users to create an account or register with an external service.

---

## Features

WORKBENCH includes the following tool categories.

### 01 — CSV Tools

Work with structured tabular data.

- CSV viewer and editor
- CSV to JSON conversion
- JSON to CSV conversion
- Delimiter detection
- Duplicate-row removal
- Blank-row removal
- Whitespace trimming
- Row filtering and sorting
- Find and replace
- Column merging and splitting
- CSV comparison and joining

### 02 — JSON Tools

Inspect, transform and validate JSON data.

- JSON formatter and minifier
- JSON validation
- JSON comparison
- JSON search
- JSONPath querying
- JSON Schema validation
- JSON to YAML conversion
- JSON to TypeScript conversion

### 03 — Password Generator

Generate passwords with configurable length and character-set options, using cryptographically secure random generation.

### 04 — Text Tools

Process, organize and analyze text.

- Case conversion
- Duplicate-line removal
- Text sorting
- Find and replace
- Text extraction
- Text comparison
- Regular-expression operations
- Text statistics
- Text-to-slug generation
- Reading-time estimation

### 05 — Developer Utilities

Useful utilities for common development tasks.

- URL encoding and decoding
- Base64 encoding and decoding
- HTML escaping and unescaping
- SQL formatting
- JWT decoding
- Hash generation

### 06 — Quick Utilities

Small tools for everyday tasks.

- UUID generation
- Lorem Ipsum generation
- Random number generation
- Timestamp conversion

### 07 — Converters

- Number-to-words conversion
- Roman numeral conversion

### 08 — Calculators

- Basic and scientific calculator
- Percentage calculator
- Age calculator
- Date difference calculator
- Discount calculator
- Tip calculator
- GST calculator

### 09 — Time Tools

- Stopwatch
- Countdown timer

---

## Screenshots

A look at WORKBENCH's interface, tool categories, and built-in functionality.

### Main workspace

<img width="1843" height="1013" alt="home" src="https://github.com/user-attachments/assets/35e20165-e644-4331-b3f0-69f7aa06f42d" />

*The main WORKBENCH dashboard, bringing its productivity tools and categories together in one browser sidebar.*

### Data tools

**CSV Tools**

<img width="1839" height="1009" alt="csv-tools" src="https://github.com/user-attachments/assets/eafbd2a1-ce2e-4ecf-b732-4eeb596d8ccc" />

*Work with tabular data using CSV viewing, editing, filtering, sorting, comparison, and conversion utilities.*

**JSON Tools**

<img width="1845" height="1005" alt="json-tools" src="https://github.com/user-attachments/assets/2540d50f-7cb0-4286-a6d0-12fbab1c95b7" />

*Format, validate, compare, search, and transform JSON data using dedicated utilities.*

### Developer and text utilities

**Text Tools**

<img width="1837" height="1009" alt="text-tools" src="https://github.com/user-attachments/assets/7af6d6bd-a2fd-4cf4-94ba-6df7cfe724a5" />

*Transform, organize, compare, and analyze text with a collection of practical text-processing tools.*

**Quick Utilities**

<img width="1839" height="1005" alt="quick-utilities" src="https://github.com/user-attachments/assets/115a5acc-9957-4fd3-a9c1-568d01c102ce" />

*Access everyday utilities for UUID generation, Lorem Ipsum, random numbers, and timestamp conversion.*

**Developer Utilities**

<img width="1849" height="1005" alt="developer-tools" src="https://github.com/user-attachments/assets/82f86f87-e14d-4fd8-90a6-132253049022" />

*Use developer-focused tools for URL encoding, Base64 conversion, HTML escaping, SQL formatting, JWT decoding, and hashing.*

### Calculators and time tools

**Time Tools**

<img width="1845" height="1009" alt="time-tools" src="https://github.com/user-attachments/assets/69d517a6-472c-4d87-b792-25877b739687" />

*Manage time-related tasks with built-in stopwatch and countdown functionality.*

**Calculators**

<img width="1841" height="1011" alt="calculator-tools" src="https://github.com/user-attachments/assets/5945a214-5ec5-4b1b-b6ee-ae518f68ffe8" />

*Perform everyday calculations, including percentages, age, date differences, discounts, tips, and GST.*

### Settings and appearance

**Appearance and Explore Workbench**

<img width="1843" height="1009" alt="settings_01" src="https://github.com/user-attachments/assets/ad0adb10-9c63-4066-921e-a3e41c8f3e4a" />

*Manage dark/light mode and zoom of the extension*

**Support & Feedback**

<img width="1845" height="1005" alt="settings_02" src="https://github.com/user-attachments/assets/73fb8d23-ad5b-4fc9-929e-dcad120d14ff" />

*Help improve WORKBENCH or show your support*

## Privacy and security

WORKBENCH follows a local-first approach to handling user-provided content.

The extension's application logic processes user-provided files and text within the browser. It does not rely on a WORKBENCH-operated cloud processing service, user account system or analytics backend.

### How data is handled

- **File and text processing:** Performed locally by the extension.
- **Application preferences:** Stored locally using browser storage.
- **Accounts:** No WORKBENCH account or registration is required.
- **Analytics:** No WORKBENCH-operated analytics or telemetry service is included in the application code.
- **Permissions:** The extension requests permissions for its sidebar functionality and local settings.

Selected operations use browser Web Workers to handle processing separately from the main interface thread.

For complete information about data handling, storage, permissions and privacy practices, read the [WORKBENCH Privacy Policy](./PRIVACY.md).

---

## Installation

### Microsoft Edge Add-ons

<!-- Add the official store link once the extension has been approved and published. -->

**Official Microsoft Edge Add-ons listing:** Coming soon.

### Manual installation

Developers and testers can build and install WORKBENCH locally.

**Requirements**

- Node.js
- npm
- Microsoft Edge

**Steps**

1. Clone the repository:

   ```bash
   git clone https://github.com/f3r33n/WORKBENCH.git
   cd WORKBENCH
   ```

2. Install dependencies:

   ```bash
   npm ci
   ```

3. Build the Edge extension:

   ```bash
   npm run build:edge
   ```

4. Open Microsoft Edge and navigate to:

   ```text
   edge://extensions
   ```

5. Enable **Developer mode**.

6. Select **Load unpacked**.

7. Choose the generated directory:

   ```text
   .output/edge-mv3
   ```

8. Open the extension sidebar and start using WORKBENCH.

This method is intended for development and testing. Once published, the official Edge Add-ons listing will be the recommended installation method for regular users.

---

## Technology stack

WORKBENCH is developed using the following technologies:

| Technology | Role |
|---|---|
| React | User interface |
| TypeScript | Application logic and type safety |
| WXT | Browser extension development and build tooling |
| Tailwind CSS | Styling |
| Lucide React | Icon library |
| PapaParse | CSV parsing |
| JSONPath Plus | JSONPath operations |
| Hyperjump JSON Schema | JSON Schema validation |
| YAML | YAML parsing and conversion |
| Vitest | Automated testing |

**Extension architecture:** Microsoft Edge Manifest V3.

---

## Development

### Available commands

| Command | Description |
|---|---|
| `npm run dev:edge` | Start the Edge development environment |
| `npm run build:edge` | Build the production Edge extension |
| `npm run zip:edge` | Package the Edge extension |
| `npm run typecheck` | Run TypeScript type checking |
| `npm run lint` | Run ESLint |
| `npm test` | Execute the automated test suite |

### Project structure

```text
WORKBENCH/
├── entrypoints/       # Browser extension entrypoints
├── public/            # Static assets and extension icons
├── src/
│   ├── app/           # Application routing and navigation
│   ├── components/    # Shared interface components
│   ├── core/          # Core processing and utility logic
│   ├── features/      # Tool categories and interfaces
│   └── workers/       # Web Workers
├── tests/             # Automated tests
├── package.json
├── package-lock.json
├── tsconfig.json
├── vitest.config.ts
└── wxt.config.ts
```

---

## Testing and reliability

Reliability is an important part of the development process.

WORKBENCH uses automated testing and additional browser-level verification to help catch defects before release.

The verification process includes:

- Unit tests for core functionality
- TypeScript type checking
- ESLint validation
- Production build verification
- Packaged extension validation
- Manual testing in Microsoft Edge
- File-processing and performance checks

Automated tests are complemented by actual browser testing. A successful test suite alone is not treated as proof that the packaged extension works correctly in everyday use.

### Performance considerations

The extension incorporates several measures to help manage browser resource usage:

- Web Workers for selected processing tasks
- Input-size limits and validation
- Lazy loading of selected tool interfaces
- Processing safeguards for larger inputs
- Separation of processing logic from much of the interface

Performance varies with input size, browser version and available system resources.

---

## Support and feedback

Feedback and issue reports help improve WORKBENCH.

If you encounter a bug, unexpected result or have a feature suggestion, please use the GitHub issue tracker.

- [Report a bug](https://github.com/f3r33n/WORKBENCH/issues)
- [Request a feature](https://github.com/f3r33n/WORKBENCH/issues)
- [Browse the source code](https://github.com/f3r33n/WORKBENCH)

When reporting an issue, include:

1. The affected tool or feature.
2. Steps to reproduce the problem.
3. Expected behavior.
4. Actual behavior.
5. Browser and operating system details.
6. Relevant error messages, if available.

**Please do not attach passwords, private files, access tokens or other sensitive information to public issues.**

**Contact:** *[Add a dedicated support email address here when available.]*

---

## Support the project

If you find WORKBENCH useful and would like to support its continued development, you will be able to contribute through the donation link below.

<!-- Add your Buy Me a Coffee link here when ready. -->

<!-- [![Buy Me a Coffee](https://cdn.buymeacoffee.com/buttons/v2/default-yellow.png)](YOUR_BUY_ME_A_COFFEE_URL) -->

Your support is entirely optional and appreciated.

---

## Project status

WORKBENCH is being prepared for its initial public release on Microsoft Edge.

The repository will be updated with release information, installation instructions, documentation and the official store listing as they become available.

---

## License

WORKBENCH is distributed under a proprietary source-viewing licence.

The source code is publicly available for inspection, but copying, modification, redistribution and commercial use require prior written permission, subject to the applicable licence terms.

See [LICENSE](./LICENSE) for details.

Third-party dependencies remain subject to their respective licences.

---

## Acknowledgements

WORKBENCH is built with open-source libraries and tools maintained by their respective authors and communities.

We appreciate the work of these developers and the broader open-source ecosystem.

Third-party dependencies remain subject to their respective licenses and applicable notices.

---

<p align="center">

**WORKBENCH**

*Useful tools. One workspace. Local-first by design.*

Built for Microsoft Edge.

</p>
