import knex from "#postgres/knex.js";
import log4js from "log4js";
const { getLogger } = log4js;

const logger = getLogger("spreadsheets-repository");

const TABLE_NAME = "spreadsheets";

export interface Spreadsheet {
    spreadsheet_id: string;
}

export class SpreadsheetsRepository {
    async getAll(): Promise<Spreadsheet[]> {
        const spreadsheets = await knex(TABLE_NAME).select("*");
        logger.debug(`Found ${spreadsheets.length} spreadsheets`);
        return spreadsheets;
    }

    async add(spreadsheetId: string): Promise<void> {
        await knex(TABLE_NAME)
            .insert({ spreadsheet_id: spreadsheetId })
            .onConflict("spreadsheet_id")
            .ignore();
        logger.info(`Added spreadsheet: ${spreadsheetId}`);
    }

    async remove(spreadsheetId: string): Promise<void> {
        await knex(TABLE_NAME).where("spreadsheet_id", spreadsheetId).delete();
        logger.info(`Removed spreadsheet: ${spreadsheetId}`);
    }
}

export const spreadsheetsRepository = new SpreadsheetsRepository();
