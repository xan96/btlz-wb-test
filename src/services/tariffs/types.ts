export interface BoxTariff {
    id?: number;
    date: string;
    warehouse_name: string;
    box_delivery_and_storage_expr: number | null;
    box_delivery_base: number | null;
    box_delivery_liter: number | null;
    box_storage_base: number | null;
    box_storage_liter: number | null;
    dt_next_box: string | null;
    dt_till_max: string | null;
    updated_at?: Date;
}

export interface BoxTariffInsert {
    date: string;
    warehouse_name: string;
    box_delivery_and_storage_expr: number | null;
    box_delivery_base: number | null;
    box_delivery_liter: number | null;
    box_storage_base: number | null;
    box_storage_liter: number | null;
    dt_next_box: string | null;
    dt_till_max: string | null;
}
