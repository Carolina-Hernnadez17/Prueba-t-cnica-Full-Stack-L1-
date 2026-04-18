import express from "express";
import cors from "cors";
import analyticsRoutes from "./routes/analyticsRoutes";

export const app = express();

app.use(cors());
app.use(express.json());

app.use("/", analyticsRoutes);