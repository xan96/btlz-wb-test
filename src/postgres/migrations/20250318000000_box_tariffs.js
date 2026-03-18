/**
 * @param {import("knex").Knex} knex
 * @returns {Promise<void>}
 */
export async function up(knex) {
    return knex.schema.createTable("box_tariffs", (table) => {
        table.increments("id").primary();
        table.date("date").notNullable();
        table.string("warehouse_name", 255).notNullable();
        table.decimal("box_delivery_and_storage_expr", 10, 2);
        table.decimal("box_delivery_base", 10, 2);
        table.decimal("box_delivery_liter", 10, 2);
        table.decimal("box_storage_base", 10, 4);
        table.decimal("box_storage_liter", 10, 4);
        table.date("dt_next_box");
        table.date("dt_till_max");
        table.timestamp("updated_at").defaultTo(knex.fn.now());

        table.unique(["date", "warehouse_name"]);
        table.index("date", "idx_box_tariffs_date");
        table.index("warehouse_name", "idx_box_tariffs_warehouse");
    });
}

/**
 * @param {import("knex").Knex} knex
 * @returns {Promise<void>}
 */
export async function down(knex) {
    return knex.schema.dropTable("box_tariffs");
}
