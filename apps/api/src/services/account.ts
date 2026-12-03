import type { Prisma } from "@prisma/client";
import { conflict } from "../lib/errors.js";
import { ACTIVE, inTransaction, leaveAllLobbies } from "./lobby-core.js";

type Tx = Prisma.TransactionClient;

/**
 * Hapus akun (FR-46): baris User dipertahankan dan dianonimkan, supaya transaksi tetap utuh.
 * googleSub dan email dilepas, jadi login ulang membuat akun baru yang kosong.
 *
 * Ditolak selama masih ada lobby aktif (FR-21) atau Sesi Mentoring aktif (FR-82), supaya tim dan
 * pembeli lain tidak ditinggalkan. Tim yang sudah terkunci tetap tercatat. Permintaan yang masih
 * menunggu dibatalkan. Langkah tarik saldo Vallet (FR-46, FR-89) belum ada.
 */
async function assertNoActiveWork(tx: Tx, userId: string) {
  const team = await tx.lobbyMember.findFirst({
    where: { userId, status: "ACCEPTED", lobby: { status: { in: ACTIVE } } },
    select: { lobby: { select: { teamName: true } } },
  });
  if (team) {
    throw conflict(`Kamu masih ada di tim aktif "${team.lobby.teamName}". Keluar dari tim atau tunggu sampai tim itu terkunci atau bubar, lalu coba lagi.`);
  }
  const mentoring = await tx.mentoring.findFirst({
    where: { status: { in: ["PENDING_PAYMENT", "ACTIVE"] }, OR: [{ createdById: userId }, { mentor: { userId } }] },
    select: { id: true },
  });
  if (mentoring) {
    throw conflict("Kamu masih punya Sesi Mentoring aktif. Selesaikan atau tunggu sampai sesinya berakhir, lalu coba lagi.");
  }
}

export async function deleteAccount(userId: string) {
  await inTransaction(async (tx) => {
    await assertNoActiveWork(tx, userId);
    await leaveAllLobbies(tx, userId);
    const { email } = await tx.user.findUniqueOrThrow({
      where: { id: userId },
      select: { email: true },
    });

    // Pengajuan mentor berisi data pribadi, dan yang APPROVED akan membuat akun lagi saat login.
    await tx.mentorApplication.deleteMany({ where: { OR: [{ userId }, { email }] } });
    await tx.mentor.updateMany({
      where: { userId },
      data: { active: false, bio: "", meetUrl: "" },
    });

    await tx.skillProfile.deleteMany({ where: { userId } });
    await tx.bookmark.deleteMany({ where: { userId } });
    await tx.kegiatanParticipant.deleteMany({ where: { userId } });
    await tx.notification.deleteMany({ where: { userId } });
    await tx.userRole.deleteMany({ where: { userId } });

    await tx.user.update({
      where: { id: userId },
      data: {
        deletedAt: new Date(),
        name: "Pengguna dihapus",
        email: `deleted+${userId}@deleted.invalid`,
        googleSub: `deleted:${userId}`,
        avatarUrl: null,
        campusId: null,
        facultyId: null,
        studyProgramId: null,
        angkatan: null,
      },
    });
  });
}
