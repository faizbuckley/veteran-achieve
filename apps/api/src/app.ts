import { env } from "./lib/env.js";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import { apiRouter } from "./routes/index.js";
import { errorHandler, notFoundHandler } from "./lib/errors.js";
import { openApiSpec } from "./lib/openapi.js";
import swaggerUi from "swagger-ui-express";

// Dipisah dari index.ts supaya test bisa memakai app tanpa membuka port tetap.
export const app = express();

// Dokumentasi dipasang sebelum helmet global. Helmet global memberi CSP yang melarang script inline,
// sedangkan Swagger UI memakainya, jadi jalur ini memakai CSP sendiri. Respons dari sini sudah selesai
// dan tidak lanjut ke helmet global.
app.use(
  "/api/docs",
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'", "'unsafe-inline'"],
        styleSrc: ["'self'", "'unsafe-inline'"],
        imgSrc: ["'self'", "data:"],
      },
    },
  }),
  swaggerUi.serve,
  swaggerUi.setup(openApiSpec, {
    customSiteTitle: "Veteran Achieve API",
    swaggerOptions: { validatorUrl: null },
  }),
);

app.use(helmet());
app.use(cors({ origin: env.WEB_ORIGIN, credentials: true }));
app.use(express.json());
app.use(cookieParser());

app.get("/health", (_req, res) => res.json({ ok: true }));
app.use("/api", apiRouter);

app.use(notFoundHandler);
app.use(errorHandler);
