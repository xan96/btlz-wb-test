import { wbApiService } from "#services/wb-api/wb-api.service.js";
import { tariffsRepository } from "./tariffs.repository.js";
import type { BoxTariffInsert } from "./types.js";
import log4js from "log4js";
const { getLogger } = log4js;

const logger = getLogger("tariffs-service");

function parseDecimal(value: string | undefined | null): number | null {
    if (!value) return null;
    // WB API may return numbers with comma as decimal separator
    const normalized = value.replace(",", ".");
    const parsed = parseFloat(normalized);
    return isNaN(parsed) ? null : parsed;
}

function formatDate(date: Date): string {
    return date.toISOString().split("T")[0];
}

export class TariffsService {
    async fetchAndSaveTariffs(date?: Date): Promise<number> {
        const targetDate = date ?? new Date();
        const dateStr = formatDate(targetDate);

        logger.info(`Starting tariffs sync for date: ${dateStr}`);

        try {
            const response = await wbApiService.getBoxTariffs(dateStr);
            const { warehouseList, dtNextBox, dtTillMax } = response.response.data;

            const tariffs: BoxTariffInsert[] = warehouseList.map((wh) => ({
                date: dateStr,
                warehouse_name: wh.warehouseName,
                box_delivery_and_storage_expr: parseDecimal(wh.boxDeliveryAndStorageExpr),
                box_delivery_base: parseDecimal(wh.boxDeliveryBase),
                box_delivery_liter: parseDecimal(wh.boxDeliveryLiter),
                box_storage_base: parseDecimal(wh.boxStorageBase),
                box_storage_liter: parseDecimal(wh.boxStorageLiter),
                dt_next_box: dtNextBox || null,
                dt_till_max: dtTillMax || null,
            }));

            const count = await tariffsRepository.upsertTariffs(tariffs);
            logger.info(`Successfully synced ${count} tariffs for ${dateStr}`);

            return count;
        } catch (error) {
            logger.error(`Failed to sync tariffs: ${error}`);
            throw error;
        }
    }

    async getLatestTariffs() {
        return tariffsRepository.getLatestTariffs();
    }
}

export const tariffsService = new TariffsService();
