import knex from "#postgres/knex.js";
import type { BoxTariff, BoxTariffInsert } from "./types.js";
import log4js from "log4js";
const { getLogger } = log4js;

const logger = getLogger("tariffs-repository");

const TABLE_NAME = "box_tariffs";

export class TariffsRepository {
    async upsertTariffs(tariffs: BoxTariffInsert[]): Promise<number> {
        if (tariffs.length === 0) {
            return 0;
        }

        await knex(TABLE_NAME)
            .insert(tariffs)
            .onConflict(["date", "warehouse_name"])
            .merge({
                box_delivery_and_storage_expr: knex.raw("EXCLUDED.box_delivery_and_storage_expr"),
                box_delivery_base: knex.raw("EXCLUDED.box_delivery_base"),
                box_delivery_liter: knex.raw("EXCLUDED.box_delivery_liter"),
                box_storage_base: knex.raw("EXCLUDED.box_storage_base"),
                box_storage_liter: knex.raw("EXCLUDED.box_storage_liter"),
                dt_next_box: knex.raw("EXCLUDED.dt_next_box"),
                dt_till_max: knex.raw("EXCLUDED.dt_till_max"),
                updated_at: knex.fn.now(),
            });

        logger.info(`Upserted ${tariffs.length} tariffs`);
        return tariffs.length;
    }

    async getTariffsByDate(date: string): Promise<BoxTariff[]> {
        return knex(TABLE_NAME)
            .where("date", date)
            .orderBy("box_delivery_and_storage_expr", "asc")
            .select("*");
    }

    async getLatestTariffs(): Promise<BoxTariff[]> {
        const latestDate = await knex(TABLE_NAME)
            .max("date as date")
            .first();

        if (!latestDate?.date) {
            return [];
        }

        return this.getTariffsByDate(latestDate.date);
    }
}

export const tariffsRepository = new TariffsRepository();
