import { google, sheets_v4 } from "googleapis";
import env from "#config/env/env.js";
import { tariffsService } from "#services/tariffs/tariffs.service.js";
import { spreadsheetsRepository } from "./spreadsheets.repository.js";
import log4js from "log4js";
const { getLogger } = log4js;

const logger = getLogger("google-sheets");

const SHEET_NAME = "stocks_coefs";

export class GoogleSheetsService {
    private sheets: sheets_v4.Sheets;

    constructor() {
        const auth = new google.auth.GoogleAuth({
            credentials: {
                client_email: env.GOOGLE_SERVICE_ACCOUNT_EMAIL,
                private_key: env.GOOGLE_PRIVATE_KEY.replace(/\\n/g, "\n"),
            },
            scopes: ["https://www.googleapis.com/auth/spreadsheets"],
        });

        this.sheets = google.sheets({ version: "v4", auth });
    }

    private async ensureSheetExists(spreadsheetId: string): Promise<void> {
        try {
            const spreadsheet = await this.sheets.spreadsheets.get({
                spreadsheetId,
            });

            const sheetExists = spreadsheet.data.sheets?.some(
                (sheet) => sheet.properties?.title === SHEET_NAME
            );

            if (!sheetExists) {
                await this.sheets.spreadsheets.batchUpdate({
                    spreadsheetId,
                    requestBody: {
                        requests: [
                            {
                                addSheet: {
                                    properties: {
                                        title: SHEET_NAME,
                                    },
                                },
                            },
                        ],
                    },
                });
                logger.info(`Created sheet "${SHEET_NAME}" in spreadsheet ${spreadsheetId}`);
            }
        } catch (error) {
            logger.error(`Failed to ensure sheet exists: ${error}`);
            throw error;
        }
    }

    async syncToSpreadsheet(spreadsheetId: string): Promise<void> {
        logger.info(`Syncing tariffs to spreadsheet: ${spreadsheetId}`);

        try {
            await this.ensureSheetExists(spreadsheetId);

            const tariffs = await tariffsService.getLatestTariffs();

            if (tariffs.length === 0) {
                logger.warn("No tariffs to sync");
                return;
            }

            // Prepare data with headers
            const headers = [
                "Дата",
                "Склад",
                "Коэффициент",
                "Доставка (база)",
                "Доставка (литр)",
                "Хранение (база)",
                "Хранение (литр)",
                "Дата след. изменения",
                "Макс. дата",
            ];

            const rows = tariffs.map((t) => [
                t.updated_at?.toISOString() ?? t.date,
                t.warehouse_name,
                t.box_delivery_and_storage_expr,
                t.box_delivery_base,
                t.box_delivery_liter,
                t.box_storage_base,
                t.box_storage_liter,
                t.dt_next_box,
                t.dt_till_max,
            ]);

            const values = [headers, ...rows];

            // Clear existing data
            await this.sheets.spreadsheets.values.clear({
                spreadsheetId,
                range: `${SHEET_NAME}!A:I`,
            });

            // Write new data
            await this.sheets.spreadsheets.values.update({
                spreadsheetId,
                range: `${SHEET_NAME}!A1`,
                valueInputOption: "RAW",
                requestBody: {
                    values,
                },
            });

            logger.info(`Synced ${tariffs.length} tariffs to spreadsheet ${spreadsheetId}`);
        } catch (error) {
            logger.error(`Failed to sync to spreadsheet ${spreadsheetId}: ${error}`);
            throw error;
        }
    }

    async syncAllSpreadsheets(): Promise<void> {
        const spreadsheets = await spreadsheetsRepository.getAll();

        if (spreadsheets.length === 0) {
            logger.warn("No spreadsheets configured for sync");
            return;
        }

        logger.info(`Starting sync to ${spreadsheets.length} spreadsheets`);

        const results = await Promise.allSettled(
            spreadsheets.map((s) => this.syncToSpreadsheet(s.spreadsheet_id))
        );

        const failed = results.filter((r) => r.status === "rejected").length;
        const succeeded = results.filter((r) => r.status === "fulfilled").length;

        logger.info(`Sync completed: ${succeeded} succeeded, ${failed} failed`);
    }
}

export const googleSheetsService = new GoogleSheetsService();
