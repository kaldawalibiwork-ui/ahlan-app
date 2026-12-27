---
name: deliver
description: Check and hand over a change to the Ahlan site - build, both checks, phone screenshots, short Arabic summary. Use when a change is finished or the user asks to deliver it (سلم، جهز للتسليم).
---

1. Run `python3 build.py`.
2. Run `SHOTS=<scratch folder outside the repository> node tools/app-check.mjs` and `node tools/security-check.mjs`. If the server or sync changed, also run both against `npx wrangler dev`.
3. Fix the cause of every FIX line and run again. Never weaken a check to pass it.
4. Look at the screenshots of the screens that changed. Overlapping or cut text counts as a fault even when the checks pass.
5. Commit and push to the working branch, never to the default branch: that one publishes the site.
6. Send the changed screens, then summarise in Arabic: what changed, the result line of each check, what was not checked, and the one decision needed from the user.

Do not deploy. Publishing needs the user's explicit approval each time.
