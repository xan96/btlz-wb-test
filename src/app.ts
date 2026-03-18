import log4js from "log4js";
const { configure, getLogger } = log4js;
import knex, { migrate, seed } from "#postgres/knex.js";
import { scheduler } from "#scheduler/scheduler.js";

// Configure logging
configure({
    appenders: {
        console: { type: "console" },
    },
    categories: {
        default: { appenders: ["console"], level: "info" },
    },
});

const logger = getLogger("app");

async function main() {
    logger.info("Starting WB Tariffs Service");

    // Run migrations and seeds
    logger.info("Running database migrations...");
    await migrate.latest();
    await seed.run();
    logger.info("Database ready");

    // Start scheduler
    await scheduler.start();
    logger.info("Scheduler started");

    // Handle graceful shutdown
    const shutdown = async (signal: string) => {
        logger.info(`Received ${signal}, shutting down...`);
        scheduler.stop();
        await knex.destroy();
        logger.info("Shutdown complete");
        process.exit(0);
    };

    process.on("SIGTERM", () => shutdown("SIGTERM"));
    process.on("SIGINT", () => shutdown("SIGINT"));

    // Keep process alive
    logger.info("Service is running. Press Ctrl+C to stop.");
}

main().catch((error) => {
    logger.error("Fatal error:", error);
    process.exit(1);
});
