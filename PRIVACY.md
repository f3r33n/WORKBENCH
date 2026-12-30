# WORKBENCH Privacy Policy

**Last updated: December 30, 2026**

## 1. Introduction

WORKBENCH is a local-first productivity and data-processing extension designed for the Microsoft Edge browser.

This Privacy Policy explains what information WORKBENCH handles, how that information is processed, what is stored, and what choices are available to users.

WORKBENCH is designed to perform its core operations locally within the browser. It does not require an account, operate a cloud-processing service, or depend on an external server to process user-provided content.

**Our approach is simple: your files, text, and tool inputs are processed locally by WORKBENCH rather than uploaded to a WORKBENCH-operated server.**

This policy applies to the WORKBENCH browser extension and its functionality.

## 2. Information Collection

WORKBENCH does not intentionally collect or transmit personal information to a WORKBENCH-operated server.

The extension does not include its own systems for collecting:

- Names, personal profiles, or account details.
- Email addresses or contact information.
- Browsing history or website activity.
- User-provided files or document contents.
- Text entered into its tools.
- Passwords generated through the extension.
- Tool usage statistics or behavioral analytics.
- Advertising identifiers or tracking information.

WORKBENCH does not require users to register, sign in, or create an account.

Information entered into a tool is used to perform the operation requested by the user. It is not intended to be collected for advertising, profiling, or independent analytics.

## 3. How User Information Is Processed

WORKBENCH processes user-provided content locally within Microsoft Edge.

Depending on the tool being used, this may include:

- Reading and processing CSV and JSON files.
- Formatting, validating, comparing, and transforming structured data.
- Performing JSONPath queries and JSON Schema validation.
- Processing text, regular expressions, and text comparisons.
- Generating passwords, UUIDs, and other values.
- Performing calculations and conversions.
- Running developer utilities such as encoding, decoding, formatting, and hashing operations.

Selected computationally intensive operations use browser Web Workers. These allow certain processing tasks to run separately from the main interface thread.

**WORKBENCH does not upload user-provided files, text, passwords, or generated results to a WORKBENCH-operated cloud service or external processing API as part of its core functionality.**

Processing takes place within the browser environment. The extension does not require an internet connection for its core local-processing features after installation, although internet access is naturally required for external websites and online repository resources.

## 4. Local Storage and Application Preferences

WORKBENCH uses the Microsoft Edge extension storage API to save application preferences.

Depending on the available settings, these may include:

- Theme and appearance preferences.
- Interface customization settings.
- Other preferences necessary for normal application operation.

These preferences are stored through the browser's extension storage facilities.

WORKBENCH does not use this storage to maintain a WORKBENCH-operated cloud profile or user account.

User-provided files and tool inputs are not intentionally stored as persistent application preferences.

Temporary data may remain in the extension's active interface or browser memory while a tool is being used. This is distinct from persistent storage.

## 5. Clipboard and Download Functionality

Some tools allow users to copy results to the clipboard or download generated output.

These operations are initiated by the user.

**Clipboard**

When a user selects a copy action, WORKBENCH passes the requested result to the browser's clipboard functionality.

Clipboard contents are subsequently handled by Microsoft Edge and the operating system. WORKBENCH does not operate a separate clipboard collection service.

**Downloads**

When a user downloads a result, WORKBENCH uses browser download functionality to provide the generated file.

Downloaded files are managed by Microsoft Edge and the user's operating system, including their download location, retention, and deletion.

Users remain responsible for managing copied information and downloaded files.

## 6. Third-Party Services and External Websites

WORKBENCH does not include a WORKBENCH-operated advertising network, analytics platform, tracking service, or cloud-processing backend.

Its core processing functionality does not depend on transmitting user-provided content to third-party services.

The extension may provide links to external resources, including:

- The WORKBENCH GitHub repository.
- GitHub issue tracking and project discussions.
- The Microsoft Edge Add-ons website.
- Other project-related documentation or support resources.

Opening an external link takes the user to a website operated by another organization.

Those websites may collect information according to their own privacy policies, terms, and technical practices. WORKBENCH does not control their data handling.

Microsoft Edge and the underlying operating system may also process technical information independently of WORKBENCH, in accordance with their respective privacy practices.

## 7. Browser Permissions

WORKBENCH aims to request only the browser permissions necessary for its intended functionality.

The current extension manifest declares the following permissions:

| Permission | Purpose |
|---|---|
| `sidePanel` | Provides the WORKBENCH sidebar experience in Microsoft Edge. |
| `storage` | Saves application preferences through browser extension storage. |

These permissions support the extension's interface and local settings.

WORKBENCH does not request broad browsing-history or website-content access through these declared permissions.

Permission requirements may change if new functionality is introduced. Any such changes should be reflected in the extension's manifest and relevant privacy disclosures.

## 8. Data Retention and Deletion

WORKBENCH does not maintain a remote database containing user-provided files, text, generated passwords, or processing results.

Information handled during a tool operation may remain temporarily in the active interface or browser memory while the relevant operation or interface remains active.

Application preferences may remain in browser extension storage until they are cleared or the extension is removed.

Users can manage locally stored extension data through the available Microsoft Edge extension and browser settings.

Downloaded files and clipboard contents are managed separately by the browser and operating system. Removing WORKBENCH does not necessarily delete those files or clear the system clipboard.

## 9. Security

WORKBENCH is designed with local processing, limited permissions, and input safeguards in mind.

Relevant design measures include:

- Processing user-provided content locally.
- Avoiding unnecessary external data transmission.
- Using input validation and size limits.
- Using Web Workers for selected processing operations.
- Requesting only the permissions needed for current functionality.
- Avoiding a WORKBENCH-operated cloud database or user-account system.

These measures are intended to reduce unnecessary exposure of user information.

However, no software, browser, operating system, or storage mechanism can guarantee absolute security.

Users should keep Microsoft Edge and their operating system updated and exercise care when handling confidential or sensitive information.

## 10. Children's Privacy

WORKBENCH is a general-purpose productivity and utility extension. It is not specifically designed to collect personal information from children.

The extension does not intentionally collect personal information from users.

## 11. Changes to This Privacy Policy

This Privacy Policy may be updated when:

- New tools or functionality are introduced.
- Browser permissions change.
- Data storage or processing practices change.
- Security or privacy improvements require updated disclosures.
- Applicable requirements or platform policies change.

The latest version will be maintained in the official WORKBENCH GitHub repository.

If a future update materially changes how user information is handled, the relevant changes should be clearly reflected in the policy and applicable product disclosures.

**Users are encouraged to review this policy periodically.**

## 12. Contact and Privacy Questions

**Privacy contact:** peerzadafayzan@gmail.com

For privacy-related questions or concerns, you can contact us directly at the email address above.

**GitHub repository:**  
https://github.com/f3r33n/WORKBENCH

**Issue tracker:**  
https://github.com/f3r33n/WORKBENCH/issues

Please do not publish passwords, private documents, personal information, access tokens, or other confidential material in public issue reports.

A dedicated privacy contact address may be added here when one becomes available.

---

**WORKBENCH**

*Useful tools. One workspace. Local-first by design.*

Built for Microsoft Edge.
