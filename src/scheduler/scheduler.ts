import env from "#config/env/env.js";
import { tariffsService } from "#services/tariffs/tariffs.service.js";
import { googleSheetsService } from "#services/google-sheets/google-sheets.service.js";
import log4js from "log4js";
const { getLogger } = log4js;

const logger = getLogger("scheduler");

function getNextRun(cronExpr: string): number {
    const parts = cronExpr.split(" ");
    const minute = parts[0];
    const hour = parts[1];

    let interval: number;

    // Simple cron parsing for common patterns
    if (minute.startsWith("*/")) {
        // Every N minutes
        interval = parseInt(minute.slice(2)) * 60 * 1000;
    } else if (minute === "0" && hour === "*") {
        // Every hour at minute 0
        interval = 60 * 60 * 1000;
    } else if (hour.startsWith("*/")) {
        // Every N hours
        interval = parseInt(hour.slice(2)) * 60 * 60 * 1000;
    } else {
        // Default: every hour
        interval = 60 * 60 * 1000;
    }

    return interval;
}

export class Scheduler {
    private tariffsTimer: NodeJS.Timeout | null = null;
    private sheetsTimer: NodeJS.Timeout | null = null;
    private isRunning = false;

    async start(): Promise<void> {
        if (this.isRunning) {
            logger.warn("Scheduler is already running");
            return;
        }

        this.isRunning = true;
        logger.info("Starting scheduler");

        // Run initial sync immediately
        await this.runTariffsSync();
        await this.runSheetsSync();

        // Schedule recurring tasks
        const tariffsInterval = getNextRun(env.TARIFFS_CRON);
        const sheetsInterval = getNextRun(env.SHEETS_SYNC_CRON);

        logger.info(`Tariffs sync interval: ${tariffsInterval / 1000}s (cron: ${env.TARIFFS_CRON})`);
        logger.info(`Sheets sync interval: ${sheetsInterval / 1000}s (cron: ${env.SHEETS_SYNC_CRON})`);

        this.tariffsTimer = setInterval(() => {
            this.runTariffsSync();
        }, tariffsInterval);

        this.sheetsTimer = setInterval(() => {
            this.runSheetsSync();
        }, sheetsInterval);
    }

    private async runTariffsSync(): Promise<void> {
        logger.info("Running tariffs sync task");
        try {
            const count = await tariffsService.fetchAndSaveTariffs();
            logger.info(`Tariffs sync completed: ${count} tariffs saved`);
        } catch (error) {
            logger.error(`Tariffs sync failed: ${error}`);
        }
    }

    private async runSheetsSync(): Promise<void> {
        logger.info("Running sheets sync task");
        try {
            await googleSheetsService.syncAllSpreadsheets();
            logger.info("Sheets sync completed");
        } catch (error) {
            logger.error(`Sheets sync failed: ${error}`);
        }
    }

    stop(): void {
        logger.info("Stopping scheduler");

        if (this.tariffsTimer) {
            clearInterval(this.tariffsTimer);
            this.tariffsTimer = null;
        }

        if (this.sheetsTimer) {
            clearInterval(this.sheetsTimer);
            this.sheetsTimer = null;
        }

        this.isRunning = false;
    }
}

export const scheduler = new Scheduler();