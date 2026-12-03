--
-- PostgreSQL database dump
--

\restrict DoeSxMuItOFgIUb5IY4I7PMgWcYfkGl8zfj9g4eq4FZwqJ4cKU7GGLb7TKIoLnG

-- Dumped from database version 17.12 (Debian 17.12-1.pgdg13+1)
-- Dumped by pg_dump version 17.12 (Debian 17.12-1.pgdg13+1)

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

--
-- Name: ApplicationStatus; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public."ApplicationStatus" AS ENUM (
    'PENDING',
    'APPROVED',
    'REJECTED'
);


--
-- Name: JenisKegiatan; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public."JenisKegiatan" AS ENUM (
    'LOMBA',
    'SEMINAR'
);


--
-- Name: Jenjang; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public."Jenjang" AS ENUM (
    'D3',
    'S1',
    'PROFESI',
    'S2',
    'SPESIALIS',
    'S3'
);


--
-- Name: LobbyStatus; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public."LobbyStatus" AS ENUM (
    'OPEN',
    'FULL',
    'LOCKED',
    'DISBANDED',
    'READY'
);


--
-- Name: MemberOrigin; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public."MemberOrigin" AS ENUM (
    'HOST',
    'REQUEST',
    'INVITE'
);


--
-- Name: MemberStatus; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public."MemberStatus" AS ENUM (
    'PENDING',
    'ACCEPTED',
    'REJECTED',
    'KICKED',
    'LEFT',
    'EXPIRED'
);


--
-- Name: MentorFileKind; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public."MentorFileKind" AS ENUM (
    'PHOTO',
    'CV',
    'PROOF'
);


--
-- Name: MentorTier; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public."MentorTier" AS ENUM (
    'BUDDY',
    'ACE',
    'VETERAN'
);


--
-- Name: MentoringStage; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public."MentoringStage" AS ENUM (
    'IDE',
    'REVIEW'
);


--
-- Name: MentoringStatus; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public."MentoringStatus" AS ENUM (
    'PENDING_PAYMENT',
    'ACTIVE',
    'EXPIRED'
);


--
-- Name: Mode; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public."Mode" AS ENUM (
    'ONLINE',
    'OFFLINE',
    'HYBRID'
);


--
-- Name: ParticipantStatus; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public."ParticipantStatus" AS ENUM (
    'LOOKING',
    'SOLO'
);


--
-- Name: PaymentStatus; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public."PaymentStatus" AS ENUM (
    'PENDING',
    'PAID',
    'FAILED',
    'EXPIRED'
);


--
-- Name: Region; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public."Region" AS ENUM (
    'JABODETABEK',
    'JAWA',
    'LUAR_JAWA'
);


--
-- Name: ReportKind; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public."ReportKind" AS ENUM (
    'REGISTERED',
    'STAGE',
    'RESULT'
);


--
-- Name: ReportStatus; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public."ReportStatus" AS ENUM (
    'PENDING',
    'APPROVED',
    'REJECTED'
);


--
-- Name: ResultRank; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public."ResultRank" AS ENUM (
    'JUARA_1',
    'JUARA_2',
    'JUARA_3',
    'HARAPAN',
    'FINALIS',
    'PESERTA'
);


--
-- Name: Role; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public."Role" AS ENUM (
    'PARTICIPANT',
    'MENTOR',
    'ADMIN'
);


--
-- Name: SessionStatus; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public."SessionStatus" AS ENUM (
    'BOOKED',
    'COMPLETED',
    'CANCELED'
);


--
-- Name: Tingkat; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public."Tingkat" AS ENUM (
    'KAMPUS',
    'REGIONAL',
    'NASIONAL',
    'INTERNASIONAL'
);


--
-- Name: TipePeserta; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public."TipePeserta" AS ENUM (
    'INDIVIDU',
    'TIM'
);


SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: Bookmark; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."Bookmark" (
    "userId" text NOT NULL,
    "kegiatanId" text NOT NULL,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


--
-- Name: Campus; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."Campus" (
    id integer NOT NULL,
    name text NOT NULL,
    "emailDomain" text NOT NULL
);


--
-- Name: Campus_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public."Campus_id_seq"
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: Campus_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public."Campus_id_seq" OWNED BY public."Campus".id;


--
-- Name: Faculty; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."Faculty" (
    id integer NOT NULL,
    "campusId" integer NOT NULL,
    name text NOT NULL,
    code text
);


--
-- Name: Faculty_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public."Faculty_id_seq"
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: Faculty_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public."Faculty_id_seq" OWNED BY public."Faculty".id;


--
-- Name: Kegiatan; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."Kegiatan" (
    id text NOT NULL,
    jenis public."JenisKegiatan" NOT NULL,
    title text NOT NULL,
    organizer text NOT NULL,
    description text NOT NULL,
    mode public."Mode" NOT NULL,
    fee integer DEFAULT 0 NOT NULL,
    "registerUrl" text NOT NULL,
    "posterUrl" text,
    published boolean DEFAULT false NOT NULL,
    "visibleUntil" timestamp(3) without time zone NOT NULL,
    "categoryId" integer,
    tingkat public."Tingkat",
    deadline timestamp(3) without time zone,
    "tipePeserta" public."TipePeserta",
    "teamSizeMax" integer,
    speaker text,
    location text,
    "startsAt" timestamp(3) without time zone,
    "createdById" text NOT NULL,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL,
    "announcementAt" timestamp(3) without time zone,
    "guidebookUrl" text,
    "prizePool" integer,
    region public."Region",
    "registrationOpenAt" timestamp(3) without time zone,
    requirements text,
    "teamSizeMin" integer,
    timeline jsonb
);


--
-- Name: KegiatanCategory; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."KegiatanCategory" (
    id integer NOT NULL,
    name text NOT NULL
);


--
-- Name: KegiatanCategory_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public."KegiatanCategory_id_seq"
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: KegiatanCategory_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public."KegiatanCategory_id_seq" OWNED BY public."KegiatanCategory".id;


--
-- Name: KegiatanParticipant; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."KegiatanParticipant" (
    id text NOT NULL,
    "kegiatanId" text NOT NULL,
    "userId" text NOT NULL,
    status public."ParticipantStatus" NOT NULL,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL
);


--
-- Name: Lobby; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."Lobby" (
    id text NOT NULL,
    "kegiatanId" text NOT NULL,
    "hostId" text NOT NULL,
    "teamName" text NOT NULL,
    slots integer NOT NULL,
    "rolesNeeded" text[],
    status public."LobbyStatus" DEFAULT 'OPEN'::public."LobbyStatus" NOT NULL,
    "inviteCode" text NOT NULL,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL,
    "openRoles" text[] DEFAULT ARRAY[]::text[]
);


--
-- Name: LobbyMember; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."LobbyMember" (
    id text NOT NULL,
    "lobbyId" text NOT NULL,
    "userId" text NOT NULL,
    origin public."MemberOrigin" NOT NULL,
    status public."MemberStatus" DEFAULT 'PENDING'::public."MemberStatus" NOT NULL,
    role text,
    ready boolean DEFAULT false NOT NULL,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL,
    "joinedAt" timestamp(3) without time zone,
    note text,
    "rejectReason" text
);


--
-- Name: Mentor; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."Mentor" (
    id text NOT NULL,
    "userId" text NOT NULL,
    expertise text[],
    bio text NOT NULL,
    "meetUrl" text NOT NULL,
    "ratingAvg" double precision DEFAULT 0 NOT NULL,
    "ratingCount" integer DEFAULT 0 NOT NULL,
    active boolean DEFAULT true NOT NULL,
    tier public."MentorTier" DEFAULT 'BUDDY'::public."MentorTier" NOT NULL,
    "weeklyQuota" integer DEFAULT 0 NOT NULL
);


--
-- Name: MentorApplication; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."MentorApplication" (
    id text NOT NULL,
    "userId" text,
    email text NOT NULL,
    "fullName" text NOT NULL,
    age integer,
    gender text,
    whatsapp text NOT NULL,
    "currentStatus" text NOT NULL,
    "jobRole" text,
    company text,
    "campusName" text,
    semester integer,
    nim text,
    "campusEmail" text,
    motivation text NOT NULL,
    achievements jsonb NOT NULL,
    availability text NOT NULL,
    "meetUrl" text NOT NULL,
    "portfolioUrl" text,
    consent boolean NOT NULL,
    status public."ApplicationStatus" DEFAULT 'PENDING'::public."ApplicationStatus" NOT NULL,
    "reviewNote" text,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "reviewedAt" timestamp(3) without time zone,
    fields text[] DEFAULT ARRAY[]::text[] NOT NULL,
    tier public."MentorTier",
    "weeklyQuota" integer
);


--
-- Name: MentorCompetition; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."MentorCompetition" (
    id text NOT NULL,
    "mentorId" text NOT NULL,
    "kegiatanId" text NOT NULL
);


--
-- Name: MentorFile; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."MentorFile" (
    id text NOT NULL,
    "applicationId" text NOT NULL,
    kind public."MentorFileKind" NOT NULL,
    mime text NOT NULL,
    size integer NOT NULL,
    data bytea NOT NULL,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


--
-- Name: MentorSlot; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."MentorSlot" (
    id text NOT NULL,
    "mentorId" text NOT NULL,
    "startsAt" timestamp(3) without time zone NOT NULL,
    "endsAt" timestamp(3) without time zone NOT NULL
);


--
-- Name: Mentoring; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."Mentoring" (
    id text NOT NULL,
    "lobbyId" text NOT NULL,
    "kegiatanId" text NOT NULL,
    "mentorId" text NOT NULL,
    tier public."MentorTier" NOT NULL,
    price integer NOT NULL,
    status public."MentoringStatus" DEFAULT 'PENDING_PAYMENT'::public."MentoringStatus" NOT NULL,
    "createdById" text NOT NULL,
    "activatedAt" timestamp(3) without time zone,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


--
-- Name: MentoringSession; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."MentoringSession" (
    id text NOT NULL,
    "slotId" text NOT NULL,
    "mentorId" text NOT NULL,
    "bookedById" text NOT NULL,
    status public."SessionStatus" DEFAULT 'BOOKED'::public."SessionStatus" NOT NULL,
    rating integer,
    review text,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "honorPaidAt" timestamp(3) without time zone,
    "mentoringId" text NOT NULL,
    "reviewedAt" timestamp(3) without time zone,
    stage public."MentoringStage" NOT NULL
);


--
-- Name: Notification; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."Notification" (
    id text NOT NULL,
    "userId" text NOT NULL,
    type text NOT NULL,
    title text NOT NULL,
    body text NOT NULL,
    "readAt" timestamp(3) without time zone,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


--
-- Name: Plan; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."Plan" (
    id text NOT NULL,
    code text NOT NULL,
    name text NOT NULL,
    price integer DEFAULT 0 NOT NULL,
    "durationDays" integer DEFAULT 30 NOT NULL,
    "maxBookmarks" integer,
    "maxActiveLobbies" integer,
    "sessionsPerPeriod" integer DEFAULT 0 NOT NULL
);


--
-- Name: ReportFile; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."ReportFile" (
    id text NOT NULL,
    "reportId" text NOT NULL,
    mime text NOT NULL,
    size integer NOT NULL,
    data bytea NOT NULL
);


--
-- Name: SkillProfile; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."SkillProfile" (
    id text NOT NULL,
    "userId" text NOT NULL,
    "mainRole" text NOT NULL,
    skills text[],
    portfolio text,
    history text,
    "updatedAt" timestamp(3) without time zone NOT NULL,
    certificates jsonb DEFAULT '[]'::jsonb NOT NULL,
    interests text[] DEFAULT ARRAY[]::text[],
    projects jsonb DEFAULT '[]'::jsonb NOT NULL,
    specialties text[] DEFAULT ARRAY[]::text[]
);


--
-- Name: StudyProgram; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."StudyProgram" (
    id integer NOT NULL,
    "facultyId" integer NOT NULL,
    name text NOT NULL,
    level public."Jenjang" DEFAULT 'S1'::public."Jenjang" NOT NULL
);


--
-- Name: StudyProgram_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public."StudyProgram_id_seq"
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: StudyProgram_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public."StudyProgram_id_seq" OWNED BY public."StudyProgram".id;


--
-- Name: Subscription; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."Subscription" (
    id text NOT NULL,
    "userId" text NOT NULL,
    "planId" text NOT NULL,
    "startsAt" timestamp(3) without time zone NOT NULL,
    "endsAt" timestamp(3) without time zone NOT NULL,
    "transactionId" text NOT NULL
);


--
-- Name: TeamReport; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."TeamReport" (
    id text NOT NULL,
    "lobbyId" text NOT NULL,
    "kegiatanId" text NOT NULL,
    kind public."ReportKind" NOT NULL,
    "stageName" text,
    rank public."ResultRank",
    status public."ReportStatus" DEFAULT 'PENDING'::public."ReportStatus" NOT NULL,
    "reportedById" text NOT NULL,
    "reviewNote" text,
    "reviewedAt" timestamp(3) without time zone,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


--
-- Name: Transaction; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."Transaction" (
    id text NOT NULL,
    "orderId" text NOT NULL,
    "userId" text NOT NULL,
    "planId" text NOT NULL,
    amount integer NOT NULL,
    status public."PaymentStatus" DEFAULT 'PENDING'::public."PaymentStatus" NOT NULL,
    "gatewayRef" text,
    "paymentUrl" text,
    "paidAt" timestamp(3) without time zone,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


--
-- Name: User; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."User" (
    id text NOT NULL,
    "googleSub" text NOT NULL,
    email text NOT NULL,
    name text NOT NULL,
    "avatarUrl" text,
    "campusId" integer,
    "facultyId" integer,
    "studyProgramId" integer,
    angkatan integer,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "deletedAt" timestamp(3) without time zone
);


--
-- Name: UserRole; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."UserRole" (
    "userId" text NOT NULL,
    role public."Role" NOT NULL
);


--
-- Name: WebhookEvent; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."WebhookEvent" (
    id text NOT NULL,
    "eventKey" text NOT NULL,
    "transactionId" text,
    "signatureValid" boolean NOT NULL,
    payload jsonb NOT NULL,
    "processedAt" timestamp(3) without time zone,
    "receivedAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


--
-- Name: _prisma_migrations; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public._prisma_migrations (
    id character varying(36) NOT NULL,
    checksum character varying(64) NOT NULL,
    finished_at timestamp with time zone,
    migration_name character varying(255) NOT NULL,
    logs text,
    rolled_back_at timestamp with time zone,
    started_at timestamp with time zone DEFAULT now() NOT NULL,
    applied_steps_count integer DEFAULT 0 NOT NULL
);


--
-- Name: Campus id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Campus" ALTER COLUMN id SET DEFAULT nextval('public."Campus_id_seq"'::regclass);


--
-- Name: Faculty id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Faculty" ALTER COLUMN id SET DEFAULT nextval('public."Faculty_id_seq"'::regclass);


--
-- Name: KegiatanCategory id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."KegiatanCategory" ALTER COLUMN id SET DEFAULT nextval('public."KegiatanCategory_id_seq"'::regclass);


--
-- Name: StudyProgram id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."StudyProgram" ALTER COLUMN id SET DEFAULT nextval('public."StudyProgram_id_seq"'::regclass);


--
-- Data for Name: Bookmark; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public."Bookmark" ("userId", "kegiatanId", "createdAt") FROM stdin;
\.


--
-- Data for Name: Campus; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public."Campus" (id, name, "emailDomain") FROM stdin;
1	UPN Veteran Jakarta	mahasiswa.upnvj.ac.id
\.


--
-- Data for Name: Faculty; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public."Faculty" (id, "campusId", name, code) FROM stdin;
1	1	Fakultas Ekonomi dan Bisnis	FEB
2	1	Fakultas Ilmu Komputer	FIK
3	1	Fakultas Kedokteran	FK
4	1	Fakultas Teknik	FT
5	1	Fakultas Ilmu Sosial dan Ilmu Politik	FISIP
6	1	Fakultas Hukum	FH
7	1	Fakultas Ilmu Kesehatan	FIKES
\.


--
-- Data for Name: Kegiatan; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public."Kegiatan" (id, jenis, title, organizer, description, mode, fee, "registerUrl", "posterUrl", published, "visibleUntil", "categoryId", tingkat, deadline, "tipePeserta", "teamSizeMax", speaker, location, "startsAt", "createdById", "createdAt", "updatedAt", "announcementAt", "guidebookUrl", "prizePool", region, "registrationOpenAt", requirements, "teamSizeMin", timeline) FROM stdin;
seed-lomba-uiux	LOMBA	Contoh Lomba UI/UX Nasional	Penyelenggara Contoh	Data contoh untuk pengembangan.	ONLINE	0	https://example.com/daftar	\N	t	2027-01-02 07:22:26.32	1	NASIONAL	2027-01-02 07:22:26.32	TIM	4	\N	\N	\N	cmx788z9k0002r5f0shvzkzt0	2026-12-03 07:22:26.322	2026-12-03 07:22:26.322	2027-01-16 07:22:26.32	https://example.com/guidebook	5000000	\N	2026-12-02 07:22:26.32	Mahasiswa aktif UPNVJ. Data contoh untuk pengembangan.	2	[{"date": "2027-01-02T07:22:26.320Z", "label": "Penutupan pendaftaran"}, {"date": "2027-01-16T07:22:26.321Z", "label": "Pengumuman"}]
seed-lomba-hackathon	LOMBA	Contoh Hackathon Regional	Penyelenggara Contoh	Data contoh untuk pengembangan.	ONLINE	0	https://example.com/daftar	\N	t	2026-12-17 07:22:26.325	2	REGIONAL	2026-12-17 07:22:26.325	TIM	5	\N	\N	\N	cmx788z9k0002r5f0shvzkzt0	2026-12-03 07:22:26.327	2026-12-03 07:22:26.327	2026-12-31 07:22:26.326	https://example.com/guidebook	5000000	\N	2026-12-02 07:22:26.326	Mahasiswa aktif UPNVJ. Data contoh untuk pengembangan.	2	[{"date": "2026-12-17T07:22:26.325Z", "label": "Penutupan pendaftaran"}, {"date": "2026-12-31T07:22:26.326Z", "label": "Pengumuman"}]
seed-lomba-kti	LOMBA	Contoh Lomba Karya Tulis Ilmiah	Penyelenggara Contoh	Data contoh untuk pengembangan.	ONLINE	0	https://example.com/daftar	\N	t	2026-12-24 07:22:26.33	4	KAMPUS	2026-12-24 07:22:26.33	INDIVIDU	\N	\N	\N	\N	cmx788z9k0002r5f0shvzkzt0	2026-12-03 07:22:26.331	2026-12-03 07:22:26.331	2027-01-07 07:22:26.33	https://example.com/guidebook	5000000	\N	2026-12-02 07:22:26.33	Mahasiswa aktif UPNVJ. Data contoh untuk pengembangan.	\N	[{"date": "2026-12-24T07:22:26.330Z", "label": "Penutupan pendaftaran"}, {"date": "2027-01-07T07:22:26.330Z", "label": "Pengumuman"}]
seed-seminar-1	SEMINAR	Contoh Seminar Persiapan Lomba	Penyelenggara Contoh	Data contoh untuk pengembangan.	OFFLINE	0	https://example.com/seminar	\N	t	2026-12-13 07:22:26.333	\N	\N	\N	\N	\N	Pembicara Contoh	Aula UPNVJ	2026-12-13 07:22:26.333	cmx788z9k0002r5f0shvzkzt0	2026-12-03 07:22:26.335	2026-12-03 07:22:26.335	\N	\N	\N	\N	\N	\N	\N	\N
\.


--
-- Data for Name: KegiatanCategory; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public."KegiatanCategory" (id, name) FROM stdin;
1	UI/UX
2	Programming
3	Business Plan
4	Karya Tulis Ilmiah
5	Desain
6	Data Science
\.


--
-- Data for Name: KegiatanParticipant; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public."KegiatanParticipant" (id, "kegiatanId", "userId", status, "createdAt", "updatedAt") FROM stdin;
\.


--
-- Data for Name: Lobby; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public."Lobby" (id, "kegiatanId", "hostId", "teamName", slots, "rolesNeeded", status, "inviteCode", "createdAt", "updatedAt", "openRoles") FROM stdin;
\.


--
-- Data for Name: LobbyMember; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public."LobbyMember" (id, "lobbyId", "userId", origin, status, role, ready, "createdAt", "updatedAt", "joinedAt", note, "rejectReason") FROM stdin;
\.


--
-- Data for Name: Mentor; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public."Mentor" (id, "userId", expertise, bio, "meetUrl", "ratingAvg", "ratingCount", active, tier, "weeklyQuota") FROM stdin;
\.


--
-- Data for Name: MentorApplication; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public."MentorApplication" (id, "userId", email, "fullName", age, gender, whatsapp, "currentStatus", "jobRole", company, "campusName", semester, nim, "campusEmail", motivation, achievements, availability, "meetUrl", "portfolioUrl", consent, status, "reviewNote", "createdAt", "reviewedAt", fields, tier, "weeklyQuota") FROM stdin;
\.


--
-- Data for Name: MentorCompetition; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public."MentorCompetition" (id, "mentorId", "kegiatanId") FROM stdin;
\.


--
-- Data for Name: MentorFile; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public."MentorFile" (id, "applicationId", kind, mime, size, data, "createdAt") FROM stdin;
\.


--
-- Data for Name: MentorSlot; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public."MentorSlot" (id, "mentorId", "startsAt", "endsAt") FROM stdin;
\.


--
-- Data for Name: Mentoring; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public."Mentoring" (id, "lobbyId", "kegiatanId", "mentorId", tier, price, status, "createdById", "activatedAt", "createdAt") FROM stdin;
\.


--
-- Data for Name: MentoringSession; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public."MentoringSession" (id, "slotId", "mentorId", "bookedById", status, rating, review, "createdAt", "honorPaidAt", "mentoringId", "reviewedAt", stage) FROM stdin;
\.


--
-- Data for Name: Notification; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public."Notification" (id, "userId", type, title, body, "readAt", "createdAt") FROM stdin;
\.


--
-- Data for Name: Plan; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public."Plan" (id, code, name, price, "durationDays", "maxBookmarks", "maxActiveLobbies", "sessionsPerPeriod") FROM stdin;
cmx788z8t0000r5f04z0hwada	FREE	Free	0	30	5	1	0
cmx788z8v0001r5f0f28karga	PRO	Pro	29000	30	\N	5	1
\.


--
-- Data for Name: ReportFile; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public."ReportFile" (id, "reportId", mime, size, data) FROM stdin;
\.


--
-- Data for Name: SkillProfile; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public."SkillProfile" (id, "userId", "mainRole", skills, portfolio, history, "updatedAt", certificates, interests, projects, specialties) FROM stdin;
\.


--
-- Data for Name: StudyProgram; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public."StudyProgram" (id, "facultyId", name, level) FROM stdin;
1	1	Perbankan dan Keuangan	D3
2	1	Akuntansi	D3
3	1	Manajemen	S1
4	1	Akuntansi	S1
5	1	Ekonomi Pembangunan	S1
6	1	Ekonomi Syariah	S1
7	1	Manajemen	S2
8	1	Akuntansi	S2
9	2	Sistem Informasi	D3
10	2	Informatika	S1
11	2	Sistem Informasi	S1
12	2	Sains Data	S1
13	2	Sistem Informasi	S2
14	3	Kedokteran	S1
15	3	Farmasi	S1
16	3	Biologi	S1
17	3	Pendidikan Profesi Dokter	PROFESI
18	3	Sains Biomedis	S2
19	3	Radiologi	SPESIALIS
20	4	Teknik Mesin	S1
21	4	Teknik Industri	S1
22	4	Teknik Perkapalan	S1
23	4	Teknik Elektro	S1
24	4	Teknik Logistik	S1
25	5	Ilmu Komunikasi	S1
26	5	Hubungan Internasional	S1
27	5	Ilmu Politik	S1
28	5	Sains Informasi	S1
29	5	Kajian Film, Televisi, dan Media	S1
30	5	Ilmu Komunikasi	S2
31	5	Hubungan Internasional	S2
32	5	Ilmu Politik	S2
33	6	Hukum	S1
34	6	Hukum Bisnis	S1
35	6	Hukum	S2
36	6	Hukum	S3
37	7	Keperawatan	D3
38	7	Fisioterapi	D3
39	7	Keperawatan	S1
40	7	Kesehatan Masyarakat	S1
41	7	Gizi	S1
42	7	Fisioterapi	S1
43	7	Pendidikan Profesi Ners	PROFESI
44	7	Pendidikan Profesi Fisioterapis	PROFESI
45	7	Kesehatan Masyarakat	S2
46	7	Keperawatan	S2
\.


--
-- Data for Name: Subscription; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public."Subscription" (id, "userId", "planId", "startsAt", "endsAt", "transactionId") FROM stdin;
\.


--
-- Data for Name: TeamReport; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public."TeamReport" (id, "lobbyId", "kegiatanId", kind, "stageName", rank, status, "reportedById", "reviewNote", "reviewedAt", "createdAt") FROM stdin;
\.


--
-- Data for Name: Transaction; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public."Transaction" (id, "orderId", "userId", "planId", amount, status, "gatewayRef", "paymentUrl", "paidAt", "createdAt") FROM stdin;
\.


--
-- Data for Name: User; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public."User" (id, "googleSub", email, name, "avatarUrl", "campusId", "facultyId", "studyProgramId", angkatan, "createdAt", "deletedAt") FROM stdin;
cmx788z9k0002r5f0shvzkzt0	pending:admin@example.test	admin@example.test	Admin	\N	\N	\N	\N	\N	2026-12-03 07:22:26.312	\N
\.


--
-- Data for Name: UserRole; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public."UserRole" ("userId", role) FROM stdin;
cmx788z9k0002r5f0shvzkzt0	ADMIN
\.


--
-- Data for Name: WebhookEvent; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public."WebhookEvent" (id, "eventKey", "transactionId", "signatureValid", payload, "processedAt", "receivedAt") FROM stdin;
\.


--
-- Data for Name: _prisma_migrations; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public._prisma_migrations (id, checksum, finished_at, migration_name, logs, rolled_back_at, started_at, applied_steps_count) FROM stdin;
06ae946e-2fd0-4dd5-a340-d543fba1bbf7	3f43db2fbf6d17e35239f9e8b22ffdbd2cd0f8c577218a0c8897fede0944b8a3	2026-12-03 07:22:23.72544+00	20261125064555_init	\N	\N	2026-12-03 07:22:23.692609+00	1
e1183755-f129-4560-bc23-3c7036165b39	5aa36811d28831b42f7234d1f36f29a2836e9525de6c543cef00e35cde7d05cf	2026-12-03 07:22:23.733279+00	20261125140000_prodi_jenjang_kode_fakultas	\N	\N	2026-12-03 07:22:23.727163+00	1
82affd74-a531-4fad-ba0d-dd71644c53a1	52f3a010611c50268bc42323b21431d0b5202d62aee2a6fb8b07ba2ae70a1919	2026-12-03 07:22:23.739967+00	20261126090000_lobby_open_roles	\N	\N	2026-12-03 07:22:23.734858+00	1
34acdf41-ba4e-46dd-a459-ad600ad228dd	049643f17bfc7087be83e53bd1c5edd1338d8897934ef552a9a8d3fecf30a865	2026-12-03 07:22:23.747404+00	20261201120000_data_lomba_profil	\N	\N	2026-12-03 07:22:23.741486+00	1
eeb3fc1d-1227-4cc7-a64c-207c5cb2e5de	890edbf9ef4558a8440f53d9a5906c0f1ab1accfcc87c282b797500918ac52d9	2026-12-03 07:22:23.757785+00	20261202120000_lobby_revisi_prd_v09	\N	\N	2026-12-03 07:22:23.74903+00	1
154a92a6-4d38-4e50-b420-85745734ca64	f486bf67edb525acd336daae64891fd9cfe09a1b8b0c14636440a9a01fc120a8	2026-12-03 07:22:23.7653+00	20261203120000_mentor_daftar	\N	\N	2026-12-03 07:22:23.760096+00	1
7cf03096-3ab6-4c87-a7b2-2358feb071d6	dcbf67dec3665f974c95f4461201c4f7a71a2dc3940bee59937fc0f95e500884	2026-12-03 07:22:23.773534+00	20261204120000_mentor_files_in_db	\N	\N	2026-12-03 07:22:23.767073+00	1
0ab68138-7e6c-44e9-8d4d-7bdfcf3a6219	e49d754856152aabb1c4e728e1f99084307766f004f7bfc52f3a37d5ea902f11	2026-12-03 07:22:23.789506+00	20261205120000_lomba_mentoring_laporan	\N	\N	2026-12-03 07:22:23.775098+00	1
\.


--
-- Name: Campus_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public."Campus_id_seq"', 1, true);


--
-- Name: Faculty_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public."Faculty_id_seq"', 7, true);


--
-- Name: KegiatanCategory_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public."KegiatanCategory_id_seq"', 6, true);


--
-- Name: StudyProgram_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public."StudyProgram_id_seq"', 46, true);


--
-- Name: Bookmark Bookmark_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Bookmark"
    ADD CONSTRAINT "Bookmark_pkey" PRIMARY KEY ("userId", "kegiatanId");


--
-- Name: Campus Campus_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Campus"
    ADD CONSTRAINT "Campus_pkey" PRIMARY KEY (id);


--
-- Name: Faculty Faculty_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Faculty"
    ADD CONSTRAINT "Faculty_pkey" PRIMARY KEY (id);


--
-- Name: KegiatanCategory KegiatanCategory_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."KegiatanCategory"
    ADD CONSTRAINT "KegiatanCategory_pkey" PRIMARY KEY (id);


--
-- Name: KegiatanParticipant KegiatanParticipant_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."KegiatanParticipant"
    ADD CONSTRAINT "KegiatanParticipant_pkey" PRIMARY KEY (id);


--
-- Name: Kegiatan Kegiatan_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Kegiatan"
    ADD CONSTRAINT "Kegiatan_pkey" PRIMARY KEY (id);


--
-- Name: LobbyMember LobbyMember_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."LobbyMember"
    ADD CONSTRAINT "LobbyMember_pkey" PRIMARY KEY (id);


--
-- Name: Lobby Lobby_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Lobby"
    ADD CONSTRAINT "Lobby_pkey" PRIMARY KEY (id);


--
-- Name: MentorApplication MentorApplication_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."MentorApplication"
    ADD CONSTRAINT "MentorApplication_pkey" PRIMARY KEY (id);


--
-- Name: MentorCompetition MentorCompetition_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."MentorCompetition"
    ADD CONSTRAINT "MentorCompetition_pkey" PRIMARY KEY (id);


--
-- Name: MentorFile MentorFile_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."MentorFile"
    ADD CONSTRAINT "MentorFile_pkey" PRIMARY KEY (id);


--
-- Name: MentorSlot MentorSlot_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."MentorSlot"
    ADD CONSTRAINT "MentorSlot_pkey" PRIMARY KEY (id);


--
-- Name: Mentor Mentor_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Mentor"
    ADD CONSTRAINT "Mentor_pkey" PRIMARY KEY (id);


--
-- Name: MentoringSession MentoringSession_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."MentoringSession"
    ADD CONSTRAINT "MentoringSession_pkey" PRIMARY KEY (id);


--
-- Name: Mentoring Mentoring_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Mentoring"
    ADD CONSTRAINT "Mentoring_pkey" PRIMARY KEY (id);


--
-- Name: Notification Notification_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Notification"
    ADD CONSTRAINT "Notification_pkey" PRIMARY KEY (id);


--
-- Name: Plan Plan_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Plan"
    ADD CONSTRAINT "Plan_pkey" PRIMARY KEY (id);


--
-- Name: ReportFile ReportFile_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."ReportFile"
    ADD CONSTRAINT "ReportFile_pkey" PRIMARY KEY (id);


--
-- Name: SkillProfile SkillProfile_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."SkillProfile"
    ADD CONSTRAINT "SkillProfile_pkey" PRIMARY KEY (id);


--
-- Name: StudyProgram StudyProgram_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."StudyProgram"
    ADD CONSTRAINT "StudyProgram_pkey" PRIMARY KEY (id);


--
-- Name: Subscription Subscription_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Subscription"
    ADD CONSTRAINT "Subscription_pkey" PRIMARY KEY (id);


--
-- Name: TeamReport TeamReport_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."TeamReport"
    ADD CONSTRAINT "TeamReport_pkey" PRIMARY KEY (id);


--
-- Name: Transaction Transaction_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Transaction"
    ADD CONSTRAINT "Transaction_pkey" PRIMARY KEY (id);


--
-- Name: UserRole UserRole_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."UserRole"
    ADD CONSTRAINT "UserRole_pkey" PRIMARY KEY ("userId", role);


--
-- Name: User User_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."User"
    ADD CONSTRAINT "User_pkey" PRIMARY KEY (id);


--
-- Name: WebhookEvent WebhookEvent_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."WebhookEvent"
    ADD CONSTRAINT "WebhookEvent_pkey" PRIMARY KEY (id);


--
-- Name: _prisma_migrations _prisma_migrations_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public._prisma_migrations
    ADD CONSTRAINT _prisma_migrations_pkey PRIMARY KEY (id);


--
-- Name: Campus_emailDomain_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "Campus_emailDomain_key" ON public."Campus" USING btree ("emailDomain");


--
-- Name: Campus_name_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "Campus_name_key" ON public."Campus" USING btree (name);


--
-- Name: Faculty_campusId_code_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "Faculty_campusId_code_key" ON public."Faculty" USING btree ("campusId", code);


--
-- Name: Faculty_campusId_name_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "Faculty_campusId_name_key" ON public."Faculty" USING btree ("campusId", name);


--
-- Name: KegiatanCategory_name_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "KegiatanCategory_name_key" ON public."KegiatanCategory" USING btree (name);


--
-- Name: KegiatanParticipant_kegiatanId_status_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "KegiatanParticipant_kegiatanId_status_idx" ON public."KegiatanParticipant" USING btree ("kegiatanId", status);


--
-- Name: KegiatanParticipant_kegiatanId_userId_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "KegiatanParticipant_kegiatanId_userId_key" ON public."KegiatanParticipant" USING btree ("kegiatanId", "userId");


--
-- Name: Kegiatan_categoryId_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "Kegiatan_categoryId_idx" ON public."Kegiatan" USING btree ("categoryId");


--
-- Name: Kegiatan_jenis_published_visibleUntil_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "Kegiatan_jenis_published_visibleUntil_idx" ON public."Kegiatan" USING btree (jenis, published, "visibleUntil");


--
-- Name: Kegiatan_region_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "Kegiatan_region_idx" ON public."Kegiatan" USING btree (region);


--
-- Name: LobbyMember_lobbyId_userId_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "LobbyMember_lobbyId_userId_key" ON public."LobbyMember" USING btree ("lobbyId", "userId");


--
-- Name: LobbyMember_userId_status_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "LobbyMember_userId_status_idx" ON public."LobbyMember" USING btree ("userId", status);


--
-- Name: Lobby_hostId_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "Lobby_hostId_idx" ON public."Lobby" USING btree ("hostId");


--
-- Name: Lobby_inviteCode_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "Lobby_inviteCode_key" ON public."Lobby" USING btree ("inviteCode");


--
-- Name: Lobby_kegiatanId_status_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "Lobby_kegiatanId_status_idx" ON public."Lobby" USING btree ("kegiatanId", status);


--
-- Name: Lobby_openRoles_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "Lobby_openRoles_idx" ON public."Lobby" USING gin ("openRoles");


--
-- Name: MentorApplication_email_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "MentorApplication_email_idx" ON public."MentorApplication" USING btree (email);


--
-- Name: MentorApplication_status_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "MentorApplication_status_idx" ON public."MentorApplication" USING btree (status);


--
-- Name: MentorCompetition_kegiatanId_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "MentorCompetition_kegiatanId_idx" ON public."MentorCompetition" USING btree ("kegiatanId");


--
-- Name: MentorCompetition_mentorId_kegiatanId_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "MentorCompetition_mentorId_kegiatanId_key" ON public."MentorCompetition" USING btree ("mentorId", "kegiatanId");


--
-- Name: MentorFile_applicationId_kind_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "MentorFile_applicationId_kind_key" ON public."MentorFile" USING btree ("applicationId", kind);


--
-- Name: MentorSlot_mentorId_startsAt_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "MentorSlot_mentorId_startsAt_key" ON public."MentorSlot" USING btree ("mentorId", "startsAt");


--
-- Name: Mentor_userId_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "Mentor_userId_key" ON public."Mentor" USING btree ("userId");


--
-- Name: MentoringSession_bookedById_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "MentoringSession_bookedById_idx" ON public."MentoringSession" USING btree ("bookedById");


--
-- Name: MentoringSession_mentorId_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "MentoringSession_mentorId_idx" ON public."MentoringSession" USING btree ("mentorId");


--
-- Name: MentoringSession_mentoringId_stage_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "MentoringSession_mentoringId_stage_key" ON public."MentoringSession" USING btree ("mentoringId", stage);


--
-- Name: MentoringSession_slotId_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "MentoringSession_slotId_key" ON public."MentoringSession" USING btree ("slotId");


--
-- Name: Mentoring_kegiatanId_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "Mentoring_kegiatanId_idx" ON public."Mentoring" USING btree ("kegiatanId");


--
-- Name: Mentoring_lobbyId_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "Mentoring_lobbyId_key" ON public."Mentoring" USING btree ("lobbyId");


--
-- Name: Mentoring_mentorId_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "Mentoring_mentorId_idx" ON public."Mentoring" USING btree ("mentorId");


--
-- Name: Notification_userId_readAt_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "Notification_userId_readAt_idx" ON public."Notification" USING btree ("userId", "readAt");


--
-- Name: Plan_code_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "Plan_code_key" ON public."Plan" USING btree (code);


--
-- Name: ReportFile_reportId_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "ReportFile_reportId_key" ON public."ReportFile" USING btree ("reportId");


--
-- Name: SkillProfile_userId_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "SkillProfile_userId_key" ON public."SkillProfile" USING btree ("userId");


--
-- Name: StudyProgram_facultyId_name_level_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "StudyProgram_facultyId_name_level_key" ON public."StudyProgram" USING btree ("facultyId", name, level);


--
-- Name: Subscription_transactionId_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "Subscription_transactionId_key" ON public."Subscription" USING btree ("transactionId");


--
-- Name: Subscription_userId_endsAt_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "Subscription_userId_endsAt_idx" ON public."Subscription" USING btree ("userId", "endsAt");


--
-- Name: TeamReport_lobbyId_kind_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "TeamReport_lobbyId_kind_idx" ON public."TeamReport" USING btree ("lobbyId", kind);


--
-- Name: TeamReport_status_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "TeamReport_status_idx" ON public."TeamReport" USING btree (status);


--
-- Name: Transaction_orderId_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "Transaction_orderId_key" ON public."Transaction" USING btree ("orderId");


--
-- Name: Transaction_status_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "Transaction_status_idx" ON public."Transaction" USING btree (status);


--
-- Name: Transaction_userId_createdAt_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "Transaction_userId_createdAt_idx" ON public."Transaction" USING btree ("userId", "createdAt");


--
-- Name: User_email_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "User_email_key" ON public."User" USING btree (email);


--
-- Name: User_googleSub_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "User_googleSub_key" ON public."User" USING btree ("googleSub");


--
-- Name: WebhookEvent_eventKey_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "WebhookEvent_eventKey_key" ON public."WebhookEvent" USING btree ("eventKey");


--
-- Name: Bookmark Bookmark_kegiatanId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Bookmark"
    ADD CONSTRAINT "Bookmark_kegiatanId_fkey" FOREIGN KEY ("kegiatanId") REFERENCES public."Kegiatan"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: Bookmark Bookmark_userId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Bookmark"
    ADD CONSTRAINT "Bookmark_userId_fkey" FOREIGN KEY ("userId") REFERENCES public."User"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: Faculty Faculty_campusId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Faculty"
    ADD CONSTRAINT "Faculty_campusId_fkey" FOREIGN KEY ("campusId") REFERENCES public."Campus"(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: KegiatanParticipant KegiatanParticipant_kegiatanId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."KegiatanParticipant"
    ADD CONSTRAINT "KegiatanParticipant_kegiatanId_fkey" FOREIGN KEY ("kegiatanId") REFERENCES public."Kegiatan"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: KegiatanParticipant KegiatanParticipant_userId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."KegiatanParticipant"
    ADD CONSTRAINT "KegiatanParticipant_userId_fkey" FOREIGN KEY ("userId") REFERENCES public."User"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: Kegiatan Kegiatan_categoryId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Kegiatan"
    ADD CONSTRAINT "Kegiatan_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES public."KegiatanCategory"(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: Kegiatan Kegiatan_createdById_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Kegiatan"
    ADD CONSTRAINT "Kegiatan_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES public."User"(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: LobbyMember LobbyMember_lobbyId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."LobbyMember"
    ADD CONSTRAINT "LobbyMember_lobbyId_fkey" FOREIGN KEY ("lobbyId") REFERENCES public."Lobby"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: LobbyMember LobbyMember_userId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."LobbyMember"
    ADD CONSTRAINT "LobbyMember_userId_fkey" FOREIGN KEY ("userId") REFERENCES public."User"(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: Lobby Lobby_hostId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Lobby"
    ADD CONSTRAINT "Lobby_hostId_fkey" FOREIGN KEY ("hostId") REFERENCES public."User"(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: Lobby Lobby_kegiatanId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Lobby"
    ADD CONSTRAINT "Lobby_kegiatanId_fkey" FOREIGN KEY ("kegiatanId") REFERENCES public."Kegiatan"(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: MentorApplication MentorApplication_userId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."MentorApplication"
    ADD CONSTRAINT "MentorApplication_userId_fkey" FOREIGN KEY ("userId") REFERENCES public."User"(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: MentorCompetition MentorCompetition_kegiatanId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."MentorCompetition"
    ADD CONSTRAINT "MentorCompetition_kegiatanId_fkey" FOREIGN KEY ("kegiatanId") REFERENCES public."Kegiatan"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: MentorCompetition MentorCompetition_mentorId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."MentorCompetition"
    ADD CONSTRAINT "MentorCompetition_mentorId_fkey" FOREIGN KEY ("mentorId") REFERENCES public."Mentor"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: MentorFile MentorFile_applicationId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."MentorFile"
    ADD CONSTRAINT "MentorFile_applicationId_fkey" FOREIGN KEY ("applicationId") REFERENCES public."MentorApplication"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: MentorSlot MentorSlot_mentorId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."MentorSlot"
    ADD CONSTRAINT "MentorSlot_mentorId_fkey" FOREIGN KEY ("mentorId") REFERENCES public."Mentor"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: Mentor Mentor_userId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Mentor"
    ADD CONSTRAINT "Mentor_userId_fkey" FOREIGN KEY ("userId") REFERENCES public."User"(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: MentoringSession MentoringSession_bookedById_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."MentoringSession"
    ADD CONSTRAINT "MentoringSession_bookedById_fkey" FOREIGN KEY ("bookedById") REFERENCES public."User"(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: MentoringSession MentoringSession_mentorId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."MentoringSession"
    ADD CONSTRAINT "MentoringSession_mentorId_fkey" FOREIGN KEY ("mentorId") REFERENCES public."Mentor"(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: MentoringSession MentoringSession_mentoringId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."MentoringSession"
    ADD CONSTRAINT "MentoringSession_mentoringId_fkey" FOREIGN KEY ("mentoringId") REFERENCES public."Mentoring"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: MentoringSession MentoringSession_slotId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."MentoringSession"
    ADD CONSTRAINT "MentoringSession_slotId_fkey" FOREIGN KEY ("slotId") REFERENCES public."MentorSlot"(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: Mentoring Mentoring_createdById_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Mentoring"
    ADD CONSTRAINT "Mentoring_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES public."User"(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: Mentoring Mentoring_kegiatanId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Mentoring"
    ADD CONSTRAINT "Mentoring_kegiatanId_fkey" FOREIGN KEY ("kegiatanId") REFERENCES public."Kegiatan"(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: Mentoring Mentoring_lobbyId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Mentoring"
    ADD CONSTRAINT "Mentoring_lobbyId_fkey" FOREIGN KEY ("lobbyId") REFERENCES public."Lobby"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: Mentoring Mentoring_mentorId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Mentoring"
    ADD CONSTRAINT "Mentoring_mentorId_fkey" FOREIGN KEY ("mentorId") REFERENCES public."Mentor"(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: Notification Notification_userId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Notification"
    ADD CONSTRAINT "Notification_userId_fkey" FOREIGN KEY ("userId") REFERENCES public."User"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: ReportFile ReportFile_reportId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."ReportFile"
    ADD CONSTRAINT "ReportFile_reportId_fkey" FOREIGN KEY ("reportId") REFERENCES public."TeamReport"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: SkillProfile SkillProfile_userId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."SkillProfile"
    ADD CONSTRAINT "SkillProfile_userId_fkey" FOREIGN KEY ("userId") REFERENCES public."User"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: StudyProgram StudyProgram_facultyId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."StudyProgram"
    ADD CONSTRAINT "StudyProgram_facultyId_fkey" FOREIGN KEY ("facultyId") REFERENCES public."Faculty"(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: Subscription Subscription_planId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Subscription"
    ADD CONSTRAINT "Subscription_planId_fkey" FOREIGN KEY ("planId") REFERENCES public."Plan"(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: Subscription Subscription_transactionId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Subscription"
    ADD CONSTRAINT "Subscription_transactionId_fkey" FOREIGN KEY ("transactionId") REFERENCES public."Transaction"(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: Subscription Subscription_userId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Subscription"
    ADD CONSTRAINT "Subscription_userId_fkey" FOREIGN KEY ("userId") REFERENCES public."User"(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: TeamReport TeamReport_kegiatanId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."TeamReport"
    ADD CONSTRAINT "TeamReport_kegiatanId_fkey" FOREIGN KEY ("kegiatanId") REFERENCES public."Kegiatan"(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: TeamReport TeamReport_lobbyId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."TeamReport"
    ADD CONSTRAINT "TeamReport_lobbyId_fkey" FOREIGN KEY ("lobbyId") REFERENCES public."Lobby"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: TeamReport TeamReport_reportedById_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."TeamReport"
    ADD CONSTRAINT "TeamReport_reportedById_fkey" FOREIGN KEY ("reportedById") REFERENCES public."User"(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: Transaction Transaction_planId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Transaction"
    ADD CONSTRAINT "Transaction_planId_fkey" FOREIGN KEY ("planId") REFERENCES public."Plan"(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: Transaction Transaction_userId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Transaction"
    ADD CONSTRAINT "Transaction_userId_fkey" FOREIGN KEY ("userId") REFERENCES public."User"(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: UserRole UserRole_userId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."UserRole"
    ADD CONSTRAINT "UserRole_userId_fkey" FOREIGN KEY ("userId") REFERENCES public."User"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: User User_campusId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."User"
    ADD CONSTRAINT "User_campusId_fkey" FOREIGN KEY ("campusId") REFERENCES public."Campus"(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: User User_facultyId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."User"
    ADD CONSTRAINT "User_facultyId_fkey" FOREIGN KEY ("facultyId") REFERENCES public."Faculty"(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: User User_studyProgramId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."User"
    ADD CONSTRAINT "User_studyProgramId_fkey" FOREIGN KEY ("studyProgramId") REFERENCES public."StudyProgram"(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: WebhookEvent WebhookEvent_transactionId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."WebhookEvent"
    ADD CONSTRAINT "WebhookEvent_transactionId_fkey" FOREIGN KEY ("transactionId") REFERENCES public."Transaction"(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- PostgreSQL database dump complete
--

\unrestrict DoeSxMuItOFgIUb5IY4I7PMgWcYfkGl8zfj9g4eq4FZwqJ4cKU7GGLb7TKIoLnG

