import { after, afterEach, before, describe, test } from "node:test";
import assert from "node:assert/strict";
import { clearSentMail, parseSender, sendMail, sentMail } from "../src/lib/mail.js";
import { setCaptchaVerifier, verifyCaptcha } from "../src/lib/captcha.js";
import { prisma } from "./helpers.js";

before(() => clearSentMail());
after(() => prisma.$disconnect());
afterEach(() => {
  setCaptchaVerifier(null);
  clearSentMail();
});

describe("email transaksional (FR-78)", () => {
  test("tanpa BREVO_API_KEY pesan disimpan untuk tes dan tidak memanggil jaringan", async () => {
    await sendMail({ to: "budi@kantor.co.id", subject: "Konfirmasi", text: "Klik tautan" });

    const [mail] = sentMail();
    assert.equal(sentMail().length, 1);
    assert.equal(mail.to, "budi@kantor.co.id");
    assert.equal(mail.subject, "Konfirmasi");
  });

  test("MAIL_FROM dengan nama dipisah jadi nama dan alamat", () => {
    assert.deepEqual(parseSender("Veteran Achieve <noreply@contoh.id>"), {
      name: "Veteran Achieve",
      email: "noreply@contoh.id",
    });
  });

  test("MAIL_FROM tanpa nama memakai nama default", () => {
    assert.deepEqual(parseSender("noreply@contoh.id"), { name: "Veteran Achieve", email: "noreply@contoh.id" });
  });
});

describe("captcha (FR-78)", () => {
  test("tanpa kunci rahasia dan tanpa verifier, token apa pun ditolak", async () => {
    assert.equal(await verifyCaptcha("apa-saja", "127.0.0.1"), false);
  });

  test("verifier pengganti dipakai untuk tes", async () => {
    setCaptchaVerifier(async (token) => token === "lolos");
    assert.equal(await verifyCaptcha("lolos", undefined), true);
    assert.equal(await verifyCaptcha("gagal", undefined), false);
  });
});
