const { default: nock } = require("nock");

nock.disableNetConnect();

nock("https://www.googleapis.com")
  .persist()
  .get("/books/v1/volumes")
  .query(({ q }) => q === "Солярис")
  .reply(200, {
    kind: "books#volumes",
    totalItems: 1,
    items: [
      {
        kind: "books#volume",
        id: "solaris-test-volume",
        volumeInfo: {
          title: "Солярис",
          authors: ["Станислав Лем"],
        },
      },
    ],
  });

nock("https://www.googleapis.com")
  .persist()
  .get("/books/v1/volumes")
  .query(({ q }) => q === "Дюна")
  .reply(429, {
    error: {
      code: 429,
      message: "Quota exceeded",
    },
  });

nock("https://openlibrary.org")
  .persist()
  .get("/search.json")
  .matchHeader("user-agent", /^BookTracker\//)
  .query(({ q }) => q === "Дюна")
  .reply(200, {
    numFound: 1,
    docs: [
      {
        key: "/works/OL893414W",
        title: "Дюна",
        author_name: ["Фрэнк Герберт"],
        first_publish_year: 1965,
      },
    ],
  });
