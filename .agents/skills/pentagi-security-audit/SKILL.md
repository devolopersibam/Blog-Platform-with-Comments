---
name: pentagi-security-audit
description: Defensive application security and OWASP verification skill inspired by PentAGI workflows. Use when auditing authentication, Firestore security rules, client/serverless endpoints, XSS/injection sinks, IDOR/access control, and deployment configuration for this project.
---

# PentAGI-Style Defensive Security Audit

Run a structured, defensive security review of the codebase before deployment. Never generate exploit payloads or weaponized scripts; focus strictly on identifying weaknesses in code/config and applying defensive fixes.

## 1. Access Control & Privilege Boundaries
- Verify `firestore.rules` enforces owner-only writes (`request.auth.uid == resource.data.author_id`), immutable ownership (`author_id`), and server-side moderation (`requirePostApproval()`).
- Verify admin-only collections (`reports`, `mail`, `unsubscribes` read/delete, `settings` write) require `isAdmin()`.
- Verify protected React routes (`ProtectedRoute`) and admin UI (`isAdmin`) are backed by matching Firestore rules.

## 2. Input Validation & XSS Prevention
- Scan for `dangerouslySetInnerHTML`, `eval(`, `new Function`, `innerHTML`, and unvalidated `href`/`src` attributes.
- Ensure user-supplied URLs (cover images, avatars, Lexical links) pass `http://`, `https://`, or safe image data URL validation (`isSafeImageUrl` / `isSafeLinkUrl`).
- Ensure serverless handlers (e.g., `api/post-preview.ts`) HTML-escape all dynamic metadata before rendering.

## 3. Secrets, Environment & Supply Chain
- Verify `.env` and `.env.local` are excluded by `.gitignore` and never tracked in git.
- Verify `vite.config.ts` `envPrefix` exposes only intended public client prefixes (`FIREBASE_`, `UNSPLASH_`, `EMAILJS_`).
- Run `npm audit --omit=dev` and remediate high/critical vulnerabilities.
