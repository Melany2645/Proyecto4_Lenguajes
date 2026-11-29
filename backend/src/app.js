import express from "express";
import { crearRutasApi } from "./routes/api.js";

export function crearApp({ config, registry, manager, registroRanking }) {
  const app = express();

  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));

  app.use((req, res, next) => {
    res.header("Access-Control-Allow-Origin", "*");
    res.header("Access-Control-Allow-Headers", "Origin, X-Requested-With, Content-Type, Accept");
    res.header("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS");
    next();
  });

  app.use("/api", crearRutasApi({ config, registry, manager, registroRanking }));

  return app;
}