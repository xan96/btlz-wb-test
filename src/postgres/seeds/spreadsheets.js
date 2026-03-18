/**
 * @param {import("knex").Knex} knex
 * @returns {Promise<void>}
 */
export async function seed(knex) {
    await knex("spreadsheets")
        .insert([
            { spreadsheet_id: "1a3mBqwaKT-r4C_GDsVjK12IjyCGrnU2rsJ5WPWoCDks" },
        ])
        .onConflict(["spreadsheet_id"])
        .ignore();
}
