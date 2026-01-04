import { getPgPool } from "./postgres";
import { startArchiveLoop } from "./archive_runner";

async function main () {
    const stop = await startArchiveLoop("[archive-worker]");

    const shutdown = async () => {
        await stop();
        const pool = getPgPool();
        await pool.end();
        process.exit(0);
    };

    process.on("SIGINT", shutdown);
    process.on("SIGTERM", shutdown);
}

main().catch(err => {
    console.error("[archive] fatal", err);
    process.exit(1);
});
