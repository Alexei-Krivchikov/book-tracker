const { default: nock } = require("nock");

nock.disableNetConnect();

const googleVolume = (id, title, authors) => ({
  kind: "books#volume",
  id,
  volumeInfo: { title, authors },
});

nock("https://www.googleapis.com")
  .persist()
  .get("/books/v1/volumes")
  .query(({ q }) => q === "Солярис" || q === "Лем")
  .reply(200, {
    kind: "books#volumes",
    totalItems: 1,
    items: [googleVolume("solaris-test-volume", "Солярис", ["Станислав Лем"])],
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

nock("https://www.googleapis.com")
  .persist()
  .get("/books/v1/volumes")
  .query(({ q }) => q === "Пустая выдача")
  .reply(200, {
    kind: "books#volumes",
    totalItems: 0,
  });

nock("https://www.googleapis.com")
  .persist()
  .get("/books/v1/volumes")
  .query(({ q }) => q === "Медленная Дюна")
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
  .query(({ q }) => q === "Медленная Дюна")
  .delay(900)
  .reply(200, {
    numFound: 1,
    docs: [
      {
        key: "/works/OL_SLOW_W",
        title: "Медленная Дюна",
        author_name: ["Фрэнк Герберт"],
        first_publish_year: 1965,
      },
    ],
  });

nock("https://www.googleapis.com")
  .get("/books/v1/volumes")
  .query(({ q }) => q === "Повторный поиск")
  .reply(429, {
    error: {
      code: 429,
      message: "Quota exceeded",
    },
  });

nock("https://www.googleapis.com")
  .get("/books/v1/volumes")
  .query(({ q }) => q === "Повторный поиск")
  .delay(700)
  .reply(200, {
    kind: "books#volumes",
    totalItems: 1,
    items: [
      googleVolume("retry-success-volume", "Повторная книга", [
        "Тестовый автор",
      ]),
    ],
  });

nock("https://openlibrary.org")
  .get("/search.json")
  .matchHeader("user-agent", /^BookTracker\//)
  .query(({ q }) => q === "Повторный поиск")
  .reply(503, {
    error: {
      message: "Open Library unavailable",
    },
  });

nock("https://www.googleapis.com")
  .persist()
  .get("/books/v1/volumes")
  .query(({ q }) => q === "Ошибка перед новым запросом")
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
  .query(({ q }) => q === "Ошибка перед новым запросом")
  .reply(503, {
    error: {
      message: "Open Library unavailable",
    },
  });

nock("https://www.googleapis.com")
  .persist()
  .get("/books/v1/volumes")
  .query(({ q }) => q === "Новая книга после ошибки")
  .reply(200, {
    kind: "books#volumes",
    totalItems: 1,
    items: [
      googleVolume("new-query-volume", "Новая книга после ошибки", [
        "Тестовый автор",
      ]),
    ],
  });

const SPECIAL_QUERY = "Дюна & Лем: 100%?";

nock("https://www.googleapis.com")
  .persist()
  .get("/books/v1/volumes")
  .query(({ q }) => q === SPECIAL_QUERY)
  .reply(200, {
    kind: "books#volumes",
    totalItems: 1,
    items: [
      googleVolume("special-chars-volume", "Найдено со спецсимволами", [
        "Тестовый автор",
      ]),
    ],
  });
