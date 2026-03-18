import env from "#config/env/env.js";
import type { WbBoxTariffsResponse, WbWarehouseTariff } from "./types.js";
import log4js from "log4js";
const { getLogger } = log4js;

const logger = getLogger("wb-api");

const WB_API_BASE_URL = "https://common-api.wildberries.ru";

const MOCK_WAREHOUSES = [
    "Коледино",
    "Подольск",
    "Электросталь",
    "Казань",
    "Краснодар",
    "Екатеринбург",
    "Новосибирск",
    "Хабаровск",
    "Тула",
    "Санкт-Петербург",
];

function randomDecimal(min: number, max: number): string {
    return (Math.random() * (max - min) + min).toFixed(2);
}

function generateMockTariffs(): WbWarehouseTariff[] {
    return MOCK_WAREHOUSES.map((name) => ({
        warehouseName: name,
        boxDeliveryAndStorageExpr: randomDecimal(0.5, 3.0),
        boxDeliveryBase: randomDecimal(30, 100),
        boxDeliveryLiter: randomDecimal(3, 15),
        boxStorageBase: randomDecimal(0.5, 3),
        boxStorageLiter: randomDecimal(0.05, 0.3),
    }));
}

function isMockToken(token: string): boolean {
    return !token || token === "your_wb_api_token_here" || token.startsWith("mock");
}

export class WbApiService {
    private token: string;
    private useMock: boolean;

    constructor() {
        this.token = env.WB_API_TOKEN;
        this.useMock = isMockToken(this.token);

        if (this.useMock) {
            logger.warn("WB API token not configured - using MOCK data");
        }
    }

    async getBoxTariffs(date?: string): Promise<WbBoxTariffsResponse> {
        const targetDate = date ?? new Date().toISOString().split("T")[0];

        if (this.useMock) {
            return this.getMockBoxTariffs(targetDate);
        }

        const url = new URL("/api/v1/tariffs/box", WB_API_BASE_URL);
        if (date) {
            url.searchParams.set("date", date);
        }

        logger.info(`Fetching box tariffs for date: ${targetDate}`);

        const response = await fetch(url.toString(), {
            method: "GET",
            headers: {
                Authorization: this.token,
                "Content-Type": "application/json",
            },
        });

        if (!response.ok) {
            const errorText = await response.text();
            logger.error(`WB API error: ${response.status} - ${errorText}`);
            throw new Error(`WB API error: ${response.status} - ${errorText}`);
        }

        const data = (await response.json()) as WbBoxTariffsResponse;
        logger.info(`Fetched ${data.response.data.warehouseList.length} warehouse tariffs`);

        return data;
    }

    private getMockBoxTariffs(date: string): WbBoxTariffsResponse {
        const warehouses = generateMockTariffs();
        logger.info(`[MOCK] Generated ${warehouses.length} mock warehouse tariffs for ${date}`);

        const tomorrow = new Date();
        tomorrow.setDate(tomorrow.getDate() + 1);

        const nextWeek = new Date();
        nextWeek.setDate(nextWeek.getDate() + 7);

        return {
            response: {
                data: {
                    dtNextBox: tomorrow.toISOString().split("T")[0],
                    dtTillMax: nextWeek.toISOString().split("T")[0],
                    warehouseList: warehouses,
                },
            },
        };
    }
}

export const wbApiService = new WbApiService();
