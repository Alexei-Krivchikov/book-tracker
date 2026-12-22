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
