// Bentuk response. Ditulis tangan mengikuti `select` Prisma; ubah di sini bila select berubah.
import { z } from "zod";
import { date } from "./common.js";

const role = z.enum(["PARTICIPANT", "MENTOR", "ADMIN"]);
const jenis = z.enum(["LOMBA", "SEMINAR"]);
const mode = z.enum(["ONLINE", "OFFLINE", "HYBRID"]);
const tingkat = z.enum(["KAMPUS", "REGIONAL", "NASIONAL", "INTERNASIONAL"]);
const tipePeserta = z.enum(["INDIVIDU", "TIM"]);
const jenjang = z.enum(["D3", "S1", "PROFESI", "S2", "SPESIALIS", "S3"]);
const lobbyStatus = z.enum(["OPEN", "FULL", "LOCKED", "DISBANDED"]);
const memberOrigin = z.enum(["HOST", "REQUEST", "INVITE"]);
const memberStatus = z.enum(["PENDING", "ACCEPTED", "REJECTED", "KICKED", "LEFT"]);

// ───── Master kampus ─────

const campus = z.strictObject({ id: z.int(), name: z.string() }).meta({ id: "Campus" });
const faculty = z
  .strictObject({ id: z.int(), name: z.string(), code: z.string().nullable() })
  .meta({ id: "Faculty" });
const studyProgram = z
  .strictObject({ id: z.int(), name: z.string(), level: jenjang })
  .meta({ id: "StudyProgram" });

export const facultyWithPrograms = z
  .strictObject({
    id: z.int(),
    name: z.string(),
    code: z.string().nullable(),
    programs: z.array(studyProgram),
  })
  .meta({ id: "FacultyWithPrograms" });

// ───── Profil ─────

const skillProfile = z
  .strictObject({
    mainRole: z.string(),
    skills: z.array(z.string()),
    portfolio: z.string().nullable(),
    history: z.string().nullable(),
    updatedAt: date,
  })
  .meta({ id: "SkillProfile" });

const profileShape = {
  id: z.string(),
  name: z.string(),
  avatarUrl: z.string().nullable(),
  angkatan: z.int().nullable(),
  campus: campus.nullable(),
  faculty: faculty.nullable(),
  studyProgram: studyProgram.nullable(),
  skillProfile: skillProfile.nullable(),
};

export const publicProfile = z.strictObject(profileShape).meta({ id: "PublicProfile" });

export const me = z
  .strictObject({
    ...profileShape,
    email: z.string(),
    roles: z.array(role),
    usage: z.strictObject({ bookmarks: z.int() }),
    profileComplete: z.boolean().meta({ description: "`true` bila role utama terisi." }),
    plan: z.strictObject({
      code: z.string().meta({ example: "FREE" }),
      name: z.string(),
      maxBookmarks: z.int().nullable().meta({ description: "`null` berarti tanpa batas." }),
      maxActiveLobbies: z.int().nullable().meta({ description: "`null` berarti tanpa batas." }),
      sessionsPerPeriod: z.int(),
      endsAt: date.nullable().meta({ description: "`null` untuk paket Free." }),
    }),
  })
  .meta({ id: "Me" });

export const userSearchItem = z
  .strictObject({
    id: z.string(),
    name: z.string(),
    avatarUrl: z.string().nullable(),
    angkatan: z.int().nullable(),
    faculty: faculty.nullable(),
    studyProgram: studyProgram.nullable(),
    mainRole: z.string(),
    skills: z.array(z.string()),
  })
  .meta({ id: "UserSearchItem" });

// ───── Kegiatan ─────

export const category = z.strictObject({ id: z.int(), name: z.string() }).meta({ id: "Category" });

const cardShape = {
  id: z.string(),
  jenis,
  title: z.string(),
  organizer: z.string(),
  mode,
  fee: z.int(),
  posterUrl: z.string().nullable(),
  visibleUntil: date,
  tingkat: tingkat.nullable(),
  deadline: date.nullable(),
  prize: z.string().nullable(),
  tipePeserta: tipePeserta.nullable(),
  teamSizeMax: z.int().nullable(),
  startsAt: date.nullable(),
  location: z.string().nullable(),
  category: category.nullable(),
};

export const kegiatanCard = z.strictObject(cardShape).meta({ id: "KegiatanCard" });

const openLobby = z
  .strictObject({
    id: z.string(),
    teamName: z.string(),
    slots: z.int(),
    rolesNeeded: z.array(z.string()),
    openRoles: z.array(z.string()),
    host: z.strictObject({ id: z.string(), name: z.string(), avatarUrl: z.string().nullable() }),
    filledSlots: z.int(),
  })
  .meta({ id: "KegiatanOpenLobby" });

export const kegiatanDetail = z
  .strictObject({
    ...cardShape,
    description: z.string(),
    registerUrl: z.string(),
    speaker: z.string().nullable(),
    createdAt: date,
    lobbies: z
      .array(openLobby)
      .meta({ description: "Maksimal 20 lobby OPEN; hanya terisi untuk lomba tim." }),
  })
  .meta({ id: "KegiatanDetail" });

export const bookmarkQuota = z
  .strictObject({
    used: z.int(),
    max: z.int().nullable().meta({ description: "`null` berarti tanpa batas." }),
  })
  .meta({ id: "BookmarkQuota" });

export const bookmarkItem = z
  .strictObject({ ...cardShape, bookmarkedAt: date, expired: z.boolean() })
  .meta({ id: "BookmarkItem" });

const { category: _category, ...cardColumns } = cardShape;

// Seluruh kolom tabel; hanya untuk admin.
const recordShape = {
  ...cardColumns,
  description: z.string(),
  registerUrl: z.string(),
  speaker: z.string().nullable(),
  published: z.boolean(),
  categoryId: z.int().nullable(),
  createdById: z.string(),
  createdAt: date,
  updatedAt: date,
};

export const kegiatanRecord = z.strictObject(recordShape).meta({ id: "KegiatanRecord" });

export const adminKegiatanDetail = z
  .strictObject({ ...recordShape, category: category.nullable() })
  .meta({ id: "AdminKegiatanDetail" });

export const adminKegiatanItem = z
  .strictObject({
    ...recordShape,
    category: category.nullable(),
    _count: z.strictObject({ lobbies: z.int() }),
  })
  .meta({ id: "AdminKegiatanItem" });

// ───── Lobby ─────

const lobbyKegiatan = z
  .strictObject({ id: z.string(), title: z.string(), deadline: date.nullable() })
  .meta({ id: "LobbyKegiatan" });

const personShape = {
  name: z.string(),
  avatarUrl: z.string().nullable(),
  faculty: faculty.nullable(),
  studyProgram: studyProgram.nullable(),
};

const lobbyHost = z.strictObject({ id: z.string(), ...personShape }).meta({ id: "LobbyHost" });

const lobbyCardShape = {
  id: z.string(),
  teamName: z.string(),
  status: lobbyStatus,
  slots: z.int(),
  openRoles: z.array(z.string()),
  createdAt: date,
  kegiatan: lobbyKegiatan,
  host: lobbyHost,
  filledSlots: z.int(),
};

export const lobbyCard = z.strictObject(lobbyCardShape).meta({ id: "LobbyCard" });

export const myLobbyCard = z
  .strictObject({
    ...lobbyCardShape,
    me: z.strictObject({
      isHost: z.boolean(),
      status: memberStatus,
      origin: memberOrigin,
      role: z.string().nullable(),
    }),
  })
  .meta({ id: "MyLobbyCard" });

export const lobbyPreview = z
  .strictObject({
    id: z.string(),
    teamName: z.string(),
    status: lobbyStatus,
    slots: z.int(),
    filledSlots: z.int(),
    openRoles: z.array(z.string()),
    kegiatan: lobbyKegiatan,
  })
  .meta({ id: "LobbyPreview" });

const lobbyMember = z
  .strictObject({
    userId: z.string(),
    ...personShape,
    role: z.string().nullable(),
    ready: z.boolean(),
    isHost: z.boolean(),
  })
  .meta({ id: "LobbyMember" });

const pendingMember = z
  .strictObject({
    userId: z.string(),
    ...personShape,
    role: z.string().nullable(),
    origin: memberOrigin,
  })
  .meta({ id: "LobbyPendingMember" });

export const lobbyDetail = z
  .strictObject({
    id: z.string(),
    teamName: z.string(),
    status: lobbyStatus,
    slots: z.int(),
    rolesNeeded: z.array(z.string()),
    openRoles: z.array(z.string()),
    hostId: z.string(),
    createdAt: date,
    updatedAt: date,
    kegiatan: lobbyKegiatan,
    filledSlots: z.int(),
    members: z.array(lobbyMember).meta({ description: "Hanya anggota yang sudah diterima." }),
    me: z
      .strictObject({
        isHost: z.boolean(),
        status: memberStatus,
        origin: memberOrigin,
        role: z.string().nullable(),
      })
      .nullable()
      .meta({ description: "`null` bila pengguna tidak terkait dengan lobby ini." }),
    inviteCode: z.string().optional().meta({ description: "Hanya untuk host." }),
    pending: z.array(pendingMember).optional().meta({ description: "Hanya untuk host." }),
  })
  .meta({ id: "LobbyDetail" });
