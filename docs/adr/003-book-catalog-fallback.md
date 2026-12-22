# Use Google Books as the primary catalog and Open Library as the fallback

Search Book Tracker with the Google Books API v1 first and, when that request
fails, with the Open Library Search API. The choice follows the catalog
comparison in `docs/research/book-catalog-apis.md`: Google Books provides
edition-level Russian metadata with `langRestrict=ru`, while Open Library is
keyless and returns usable Russian works and editions. No other public catalog
offered comparable Russian coverage without a partner agreement.

Google Books receives the server-side `GOOGLE_API_KEY` and keeps its existing
search parameters (`maxResults=10`, `langRestrict=ru`, URL-encoded query). If
the key is missing, the API logs a warning without the value and still attempts
Google Books before the fallback.

Any Google Books failure -- `429`, another non-2xx response, `5xx`, timeout,
network failure, or an unparseable or invalid response -- triggers exactly one
Open Library request with the same query text. A successful Google Books
response, including a valid empty list, ends the search without calling Open
Library. Open Library success (empty or not) is returned to the web app; if
Open Library also fails, the API returns `502` with a generic message and no
external service details. The API makes no automatic retries, backoff,
circuit-breaking, or availability probes.

Open Library results map to the existing search response shape without
extra requests to works or editions. Their `externalId` is
`openlibrary:<key>`, where `<key>` is the key returned by the search result
(for example, `openlibrary:/works/OL...W`). Google Books volume IDs and saved
library records stay unchanged. Results from different catalogs are never
matched, canonicalized, or deduplicated against each other; the same book
found in both catalogs has two identifiers. Results without a usable key or
title are skipped, and duplicates within one Open Library response collapse
to the first occurrence.

External catalog requests have explicit timeouts: 5 seconds for Google Books
and 8 seconds for Open Library. Logs record the catalog, outcome, HTTP status
or failure type, duration, and result count, but never the full request URL,
API key, headers, response bodies, or raw HTTP error objects. Database errors
while loading the reader's library are handled apart from catalog failures,
logged as database errors, and returned as `500` without trying the fallback.

This decision does not add caching, pagination, extra catalogs, database schema
or `externalId` migrations, or client-side search retries. The API returns and
the form's loading, empty, failure, and retry states are specified and built in
their own tickets.
