import http from "node:http";
import next from "next";
import { createWsServer, handleUpgrade } from "./ws";
import { startArchiveLoop } from "./ws/archive_runner";

import "dotenv/config";

const dev = process.env.NODE_ENV !== "production";
const port = Number(process.env.PORT ?? 3000);

async function main() {
    const stopArchiveLoop = await startArchiveLoop("[archive-loop]");

    const server = http.createServer();
    const app = next({
        dev,
        httpServer: server,
        port,
        hostname: "0.0.0.0"
    });

    const handleNext = app.getRequestHandler();

    await app.prepare();

    server.on("request", (req, res) => {
        handleNext(req, res);
    });

    const wss = createWsServer();
    server.prependListener("upgrade", (req, socket, head) => {
        const pathname = (req.url ?? "/").split("?")[0];
        if (pathname == "/ws") {
            handleUpgrade(wss, req, socket, head);
            return;
        }
    });

    server.listen(port, "0.0.0.0", () => {
        console.log(`HTTP listening: http://0.0.0.0:${port}`);
        console.log(`WS endpoint: ws://0.0.0.0:${port}/ws`);
    });

    const shutdown = async () => {
        await stopArchiveLoop();
        server.close(() => {
            process.exit(0);
        });
    };

    process.on("SIGINT", shutdown);
    process.on("SIGTERM", shutdown);
}

main().catch(e => {
    console.error(e);
    process.exit(1);
})
