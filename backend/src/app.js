import cors from "cors";
import express from "express";
import { crearRutasApi } from "./routes/api.js";

export function crearApp({ config, registry, manager, registroRanking }) {
  const app = express();

  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));

  const origenes = config.servidor.origenesPermitidos;
  app.use(
    cors({
      origin: origenes.includes("*") ? true : origenes,
      methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
      allowedHeaders: [
        "Origin",
        "X-Requested-With",
        "Content-Type",
        "Accept",
      ],
    }),
  );

  app.use("/api", crearRutasApi({ config, registry, manager, registroRanking }));

  return app;
}