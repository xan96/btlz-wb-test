export interface WbWarehouseTariff {
    warehouseName: string;
    boxDeliveryAndStorageExpr: string;
    boxDeliveryBase: string;
    boxDeliveryLiter: string;
    boxStorageBase: string;
    boxStorageLiter: string;
}

export interface WbBoxTariffsData {
    dtNextBox: string;
    dtTillMax: string;
    warehouseList: WbWarehouseTariff[];
}

export interface WbBoxTariffsResponse {
    response: {
        data: WbBoxTariffsData;
    };
}
