import { Router } from "express";
import swaggerUi from "swagger-ui-express";
import { openApiDocument } from "./document.js";

// Docs memperlihatkan endpoint admin, jadi di production harus dinyalakan dengan sengaja.
export function docsEnabled(nodeEnv: string | undefined, flag: "true" | "false" | undefined) {
  return flag ? flag === "true" : nodeEnv !== "production";
}

export const docsRouter = Router();

docsRouter.get("/openapi.json", (_req, res) => {
  res.json(openApiDocument);
});
docsRouter.use(
  "/docs",
  swaggerUi.serve,
  swaggerUi.setup(openApiDocument, { customSiteTitle: "Veteran Achieve API" }),
);
