# Keep the public demo on sample data

The public demo must open without signing in or contacting the API. Use the
approved shelf A and its bilingual sample books. Keep IDs, statuses and ratings
independent of the translated labels.

Store demo state in a client provider above the locale segment. Selecting
«Прочитано» and switching to English shows the same books under «Read».
Switching theme also keeps that filter. Opening or reloading a document starts
with «All». The browser URL, cookies and storage carry no demo state.

The shelf module owns the filter and derives the visible selection from sample
data. The root shell controls the provider lifetime. Navigating to the public
landing and back within the same document also keeps the filter.

Search, book additions, statistics and the year card will use the same
in-memory lifetime when those features are added. The demo never writes to
an account or a backend.
