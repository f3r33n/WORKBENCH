# Security Policy

## Overview

The security of WORKBENCH and the people who use it is important.

WORKBENCH is designed as a local-first Microsoft Edge sidebar extension. This policy explains which versions receive security updates, what types of security vulnerabilities are within scope, and how security researchers and users can responsibly report potential vulnerabilities.

## Supported Versions

Security fixes are provided for the latest published stable release of WORKBENCH.

| Version | Security Support |
|---|---|
| Latest stable release | Supported |
| Older releases | Not supported |
| Development and pre-release builds | Not officially supported |

Users are encouraged to update to the latest stable release to receive available security fixes.

## Reporting a Security Vulnerability

If you discover a potential security vulnerability, please report it privately.

**Preferred reporting method: GitHub Private Vulnerability Reporting**

1. Visit the [WORKBENCH repository](https://github.com/f3r33n/WORKBENCH).
2. Open the **Security** or **Security and quality** section.
3. Select **Report a vulnerability**, if available.
4. Submit your report through GitHub's private vulnerability reporting system.

Please do not disclose vulnerability details through public GitHub Issues, Discussions, Pull Requests, or other public channels.

If private vulnerability reporting is unavailable, contact the repository maintainer privately through their GitHub profile to request an appropriate reporting channel. Avoid publicly sharing technical details of an unpatched vulnerability.

## What to Include in a Report

To help investigate and reproduce the issue, please include as much of the following information as possible:

- A clear description of the potential vulnerability.
- The affected WORKBENCH version.
- The affected component, feature, or source file, if known.
- The browser and operating system involved.
- Steps to reproduce the issue.
- The expected and actual behaviour.
- The potential security impact.
- A minimal proof of concept, where appropriate.
- Any relevant screenshots, logs, or technical details.

Please avoid including real user data, personal information, credentials, access tokens, or other sensitive information in your report.

## Vulnerability Scope

Security reports relevant to WORKBENCH may include, but are not limited to:

- Unauthorized access to local user data.
- Exposure or unintended transmission of user-provided content.
- Unsafe file parsing or processing that could lead to security vulnerabilities.
- Cross-site scripting (XSS) or other injection vulnerabilities.
- Insecure handling of browser permissions.
- Vulnerabilities involving extension messaging or communication between components.
- Dependency vulnerabilities that meaningfully affect WORKBENCH.
- Unexpected execution of untrusted code.
- Security weaknesses that could compromise the extension or its users.

Reports should demonstrate a realistic security impact rather than only a theoretical concern.

## Responsible Disclosure Guidelines

To protect users while a vulnerability is being investigated, please:

- Report vulnerabilities privately.
- Allow the maintainer reasonable time to investigate and address confirmed issues.
- Avoid publicly disclosing technical details before a fix or coordinated disclosure.
- Do not access, modify, or expose another person's data.
- Do not disrupt services, systems, or other users.
- Avoid destructive testing or actions that could result in data loss.
- Limit testing to systems and data you own or have explicit permission to test.

## Response and Resolution

Every legitimate security report will be considered for investigation.

The maintainer will assess the reported issue, determine its severity and potential impact, and decide whether a security fix or other mitigation is necessary.

Where appropriate, the reporter may be contacted for additional information or clarification.

Response and resolution times may vary depending on the complexity and severity of the issue. No fixed response or resolution timeframe is guaranteed.

Confirmed vulnerabilities may be documented through a GitHub Security Advisory or an appropriate release notice after a fix or mitigation is available.

## Bug Bounty

WORKBENCH does not currently operate a formal bug bounty or paid vulnerability disclosure programme.

Security researchers are welcome to report responsibly discovered vulnerabilities, but no monetary reward is offered or guaranteed.

## Acknowledgements

Responsible security research helps improve software safety and reliability.

WORKBENCH appreciates the time and effort of individuals who report security issues responsibly and help protect its users.

---

**Project:** WORKBENCH  
**Repository:** https://github.com/f3r33n/WORKBENCH  
**Security Policy:** SECURITY.md
