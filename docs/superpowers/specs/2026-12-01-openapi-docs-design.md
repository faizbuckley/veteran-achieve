# Desain: dokumentasi OpenAPI dengan Swagger UI

Tanggal: 1 Desember 2026. Disetujui di percakapan sebelum dikerjakan.

## Tujuan

Halaman `/docs` untuk API Veteran Achieve, supaya bentuk request dan response bisa dilihat dan dicoba dari browser.

- **Goal:** semua endpoint yang sudah jalan terdokumentasi; spec mentah tersedia di `/openapi.json`.
- **Non-goal:** mendokumentasikan endpoint yang belum dibuat (mentoring, membership, chat); generate client FE.
- **Anti-goal:** mengubah perilaku endpoint; docs yang diam-diam basi.

## Pendekatan

| Pendekatan | Untung rugi |
|---|---|
| **Dipilih:** `zod-openapi` + `swagger-ui-express` | Schema input dipakai ulang; response tetap ditulis tangan |
| YAML OpenAPI manual | Tanpa library generator, tetapi aturan input ditulis dua kali |

## Keputusan

- Spec ditulis di `apps/api/src/openapi/`, dikelompokkan per tag: Auth, Me, Users, Master, Lobby, Kegiatan, Admin, Sistem.
- `/docs` dan `/openapi.json` aktif di luar production. Di production mati, kecuali `DOCS_ENABLED=true` (docs memperlihatkan endpoint admin). `DOCS_ENABLED=false` mematikannya di mana pun.
- Test gagal bila ada route tanpa dokumentasi, atau dokumentasi tanpa route. Test tidak mengecek isi response.
- `docs/api.md` tidak diubah.
- Selesai bila build dan test lolos dan `/docs` terbuka di browser.
