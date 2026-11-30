const http = require("node:http");
const fs = require("node:fs/promises");
const path = require("node:path");

const directory = path.resolve(process.argv[2]);
const port = Number(process.argv[3]);

/** Serve only an application's generated assets for production browser verification. */
const server = http.createServer(async (request, response) => {
  try {
    const pathname = decodeURIComponent(new URL(request.url, "http://localhost").pathname);
    const filename = path.resolve(directory, `.${pathname === "/" ? "/index.html" : pathname}`);
    if (!filename.startsWith(directory + path.sep)) {
      response.writeHead(403).end();
      return;
    }
    const contents = await fs.readFile(filename);
    const contentType = filename.endsWith(".js") ? "application/javascript"
      : filename.endsWith(".html") ? "text/html" : "application/octet-stream";
    response.writeHead(200, { "Content-Type": contentType });
    response.end(contents);
  } catch (error) {
    response.writeHead(error.code === "ENOENT" ? 404 : 500).end();
  }
});

server.listen(port, "127.0.0.1");
