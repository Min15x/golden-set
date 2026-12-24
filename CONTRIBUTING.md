# Contributing

**Fixing a case.** Edit the list in `scripts/patient-enquiry.mjs` or `scripts/support.mjs`, run `npm run packs`, then `npm test`. Say in the pull request how you know the better answer, for example "I run a patient desk".

**Adding a case.** Each pack stays at 50, so say which case yours should replace and why. Never use a real customer's words, name or details.

**Changing the extension.** It has no build step and no dependencies. Load the `extension` folder in Chrome, make the change and run `npm test`. Changes that need access to more websites, or that send data anywhere, won't be accepted.

**Reporting a privacy or security problem.** Email hello@min15x.com instead of opening an issue.
