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
authentication. The showcase sign-in links open a temporary localized notice
with a link back to the demo shelf in the same locale. The working sign-in form
stays at `/login`. Form styling, translation and authenticated routing are
tracked in #8.

Read the validated theme cookie on the server and put the explicit choice on
the root element before the first paint. With no valid cookie, CSS follows
`prefers-color-scheme`. The client toggle updates the same attribute and
first-party cookie immediately. Keep cover colors independent of theme and
respect `prefers-reduced-motion` on public transitions.
