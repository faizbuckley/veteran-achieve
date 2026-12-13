import { Router } from "express";
import { requireAuth, requireStudent } from "../middleware/auth.js";
import {
  checkout, checkoutInput, listPlans, myMembership, myTransactions, processWebhook,
  simulateInput, simulatePayment, transactionStatus,
} from "../services/membership.js";

// Paket dan pembelian membership (PRD v0.11, FR-29 sampai FR-34).
export const membershipRouter = Router();
membershipRouter.use(requireAuth, requireStudent);

membershipRouter.get("/plans", async (_req, res) => {
  res.json({ data: await listPlans() });
});

membershipRouter.get("/me", async (req, res) => {
  res.json({ data: await myMembership(req.user!.id) });
});

membershipRouter.post("/checkout", async (req, res) => {
  const { plan } = checkoutInput.parse(req.body);
  res.status(201).json({ data: await checkout(req.user!.id, plan) });
});

membershipRouter.get("/transactions", async (req, res) => {
  res.json({ data: await myTransactions(req.user!.id) });
});

membershipRouter.get("/transactions/:orderId", async (req, res) => {
  res.json({ data: await transactionStatus(req.user!.id, String(req.params.orderId)) });
});

// Webhook gateway: tidak memakai login, keaslian dijamin oleh tanda tangan (FR-31).
export const paymentRouter = Router();

paymentRouter.post("/webhook", async (req, res) => {
  res.json({ data: await processWebhook(req.body) });
});

// Simulasi pembayaran internal untuk MVP (FR-30, FR-31). Mengirim notifikasi ke webhook di port
// tempat request ini masuk, sehingga jalur webhook yang sama dipakai.
paymentRouter.post("/simulate/:orderId", requireAuth, requireStudent, async (req, res) => {
  const { outcome } = simulateInput.parse(req.body);
  const webhookUrl = `http://127.0.0.1:${req.socket.localPort}/api/payments/webhook`;
  res.json({ data: await simulatePayment(req.user!.id, String(req.params.orderId), outcome, webhookUrl) });
});
