/* eslint-disable @typescript-eslint/no-require-imports */
const http = require("http");
const next = require("next");

const port = Number(process.env.PORT || 8080);
const host = process.env.K_SERVICE ? "0.0.0.0" : "127.0.0.1";
const dev = process.env.NODE_ENV === "development";

const app = next({ dev, hostname: host, port });
const handle = app.getRequestHandler();

app
  .prepare()
  .then(() => {
    const server = http.createServer((req, res) => {
      handle(req, res);
    });
    server.listen(port, host, () => {
      console.log(`CHT Rumor Scanner ready at http://localhost:${port}`);
    });
  })
  .catch((err) => {
    console.error("Failed to start server:", err);
    process.exit(1);
  });
