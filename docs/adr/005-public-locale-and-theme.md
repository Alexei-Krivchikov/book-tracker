# Resolve locale from the URL and theme from a first-party cookie

Phase 0 has two locales and explicit, equivalent routes. Use a typed dictionary
and the App Router locale segment. The public proxy forwards a supported locale
derived from the path to the shared root layout for server-rendered HTML. The
client shell updates the document language on soft navigation. This keeps
in-memory demo state across language links and avoids adding an i18n dependency
for the current translation requirements.

Use one public route definition for recognizing paths, building localized links,
and generating canonical and alternate addresses. Keep translated messages with
their owning module.

Temporarily redirect `/` to `/ru` regardless of browser language. Use the URL
for language links and localized metadata. The public landing and demo bypass
authentication.

## Localized sign-in and registration (#8)

- `/{locale}/login` serves both sign-in and registration. Changing language keeps
  the email and mode for the current visit. Changing mode keeps the email. Both
  actions clear the password and errors, and keep the selected theme.
- While a submission is pending, show localized progress and prevent duplicate
  submission, mode changes, and language changes from the sign-in header.
  Preserve input after a failed submission. If
  registration succeeds and automatic sign-in fails, return to sign-in with
  the email, a clear password field, and a localized explanation.
- Submit credentials through the Auth.js server action and return only the
  result needed by the form. This keeps errors inside the localized flow
  when the browser cannot load the Auth.js providers list.
- Reserve space for field and submission errors from the first render so that
  validation, pending requests, and failed requests leave controls in place.
- An anonymous visit to `/{locale}/books` or `/{locale}/library` opens
  `/{locale}/login`. A successful sign-in or registration, or an active session
  visiting the sign-in page, opens `/{locale}/books`. Legacy paths resolve to
  their Russian equivalents. The return destination for an expired session
  belongs to the BFF change in ADR 007.
- This step connects both localized private URLs to the existing search and
  library screens and preserves the locale in their navigation. #9 owns
  translation and restyling of the private screens and navigation.

## Localized search and library (#9)

- Switching language opens the equivalent private page. The search draft and
  submitted query survive a language or theme change, including while a result
  is pending. Reloading or leaving the search page resets both.
- The private header shares the public theme control. On narrow screens the
  search and library links occupy a second row. Private pages are noindex.
- Loading, an empty result, and a request failure are distinct states. A
  retry uses the last submitted search or the failed library operation. While
  a library write is pending, that book's controls are unavailable. A failed
  write leaves the last confirmed status, rating, and membership visible.

Read the validated theme cookie on the server and put the explicit choice on
the root element before the first paint. With no valid cookie, CSS follows
`prefers-color-scheme`. The client toggle updates the same attribute and
first-party cookie immediately. Keep cover colors independent of theme and
respect `prefers-reduced-motion` on public transitions.
