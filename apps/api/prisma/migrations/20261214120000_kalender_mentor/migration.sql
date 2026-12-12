-- Link Meet otomatis lewat Google Calendar mentor (FR-26, PRD v0.12).
CREATE TABLE "MentorCalendar" (
    "mentorId" TEXT NOT NULL,
    "googleEmail" TEXT NOT NULL,
    "refreshToken" TEXT NOT NULL,
    "connectedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "MentorCalendar_pkey" PRIMARY KEY ("mentorId")
);

ALTER TABLE "MentorCalendar" ADD CONSTRAINT "MentorCalendar_mentorId_fkey" FOREIGN KEY ("mentorId") REFERENCES "Mentor"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "MentoringSession" ADD COLUMN "calendarEventId" TEXT;
