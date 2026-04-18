import fs from "fs";
import path from "path";
import { pool } from "../infrastructure/db/pg";

async function run() {
  try {
    const filePath = path.resolve(__dirname, "../../sql/etl.sql");
    const sql = fs.readFileSync(filePath, "utf-8");

    await pool.query(sql);

    console.log("ETL ejecutado correctamente");
    process.exit(0);
  } catch (error) {
    console.error("Error ejecutando ETL:", error);
    process.exit(1);
  }
}

run();