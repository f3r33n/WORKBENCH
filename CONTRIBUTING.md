# Contributing to WORKBENCH

Thank you for your interest in WORKBENCH.

Contributions, thoughtful suggestions, bug reports, and constructive feedback help improve the project. This document explains how to participate and how to communicate changes effectively.

## Ways to Contribute

There are several ways to contribute to WORKBENCH:

- Report bugs and unexpected behaviour.
- Suggest new features or improvements.
- Identify usability and accessibility issues.
- Help improve documentation.
- Review existing issues and provide useful technical feedback.
- Report potential security vulnerabilities privately.

## Before Contributing

Before opening an issue or proposing a change:

1. Check existing issues to avoid duplicate reports.
2. Make sure your suggestion is relevant to the project's purpose.
3. Provide enough context for the maintainer to understand the problem.
4. For substantial changes, discuss the proposal before starting implementation.

WORKBENCH is developed with a focus on simplicity, privacy, local processing, performance, and a lightweight user experience. Proposed changes should respect these principles.

## Reporting Bugs

Use the Bug Report issue form when reporting a problem.

Please include:

- A clear description of the issue.
- Steps to reproduce it.
- Expected behaviour.
- Actual behaviour.
- Browser and operating system information.
- Relevant screenshots or error messages, where applicable.

Avoid including personal information, private files, credentials, or sensitive data in reports.

For security vulnerabilities, follow the instructions in [SECURITY.md](SECURITY.md) instead of opening a public issue.

## Suggesting Features

Use the Feature Request issue form to propose new functionality.

A useful feature request should explain:

- The problem you are trying to solve.
- The proposed functionality.
- Why it would be useful.
- How it could fit into WORKBENCH.

Suggestions are welcome, but not every proposed feature will necessarily be implemented.

## Code Contributions

WORKBENCH is distributed under its own licence. Public access to the repository does not automatically grant permission to reuse, redistribute, or submit derivative code.

If you are interested in contributing code:

1. Open an issue to discuss the proposed change.
2. Wait for maintainer approval before beginning substantial implementation.
3. Do not submit copied, unlicensed, or third-party code without appropriate permission.
4. Do not introduce unnecessary dependencies, external services, or network requirements.
5. Preserve the project's privacy-first and local-first design.

Pull requests may be considered on a case-by-case basis. Opening a pull request does not guarantee acceptance or permission to merge.

## Development Guidelines

When a code contribution has been approved, please follow the existing project structure and conventions.

Before proposing a change:

- Keep modifications focused and avoid unrelated refactoring.
- Preserve existing functionality unless a change has been discussed.
- Consider performance and memory usage, particularly when processing large files.
- Avoid introducing unnecessary external dependencies.
- Include or update tests when applicable.
- Ensure that user data is handled safely and locally where intended.
- Test changes in Microsoft Edge when they affect extension behaviour.

The project uses the following validation commands:

```bash
npm run lint
npm run typecheck
npm test
npm run build:edge
```

All applicable checks should pass before a change is submitted.

## Documentation Contributions

Documentation improvements are welcome.

Please keep documentation accurate, clear, and consistent with the actual implementation. Do not document planned or unavailable functionality as if it were already released.

## Communication

Please remain respectful and constructive when interacting with the maintainer and other contributors.

Issues and suggestions should focus on improving the software rather than personal criticism.

## Licence and Contribution Terms

WORKBENCH is subject to the licence provided in the repository's [LICENSE](LICENSE) file.

Any proposed code contribution must be discussed with and explicitly approved by the maintainer before submission. The terms under which an accepted contribution may be used or incorporated will be clarified separately.

## Thank You

Every useful report, thoughtful suggestion, documentation improvement, and constructive discussion is appreciated.

Thank you for helping make WORKBENCH better.

---

**Project:** WORKBENCH  
**Repository:** https://github.com/f3r33n/WORKBENCH
