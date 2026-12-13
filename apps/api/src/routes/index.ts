import { Router } from "express";
import { authRouter } from "./auth.js";
import { calendarAuthRouter, mentorCalendarRouter } from "./calendar.js";
import { meRouter } from "./me.js";
import { categoryRouter, kegiatanRouter } from "./kegiatan.js";
import { adminKegiatanRouter } from "./adminKegiatan.js";
import { userRouter } from "./users.js";
import { masterRouter } from "./master.js";
import { lobbyRouter } from "./lobbies.js";
import { adminMentorApplicationRouter, adminMentorRouter, mentorRouter } from "./mentor.js";
import {
  adminMentoringRouter, adminPayoutRouter, mentorRouter as mentorDirectoryRouter,
  mentorSessionRouter, mentoringRouter, mentoringSessionRouter,
} from "./mentoring.js";
import { mentorPortalRouter } from "./mentorPortal.js";
import { adminReportRouter, reportRouter } from "./reports.js";
import { membershipRouter, paymentRouter } from "./membership.js";
import { adminRouter } from "./admin.js";
import { submissionRouter } from "./submission.js";
import { adminSubmissionRouter } from "./adminSubmission.js";

export const apiRouter = Router();

apiRouter.use("/auth/google/calendar", calendarAuthRouter);
apiRouter.use("/auth", authRouter);
apiRouter.use("/me", meRouter);
apiRouter.use("/users", userRouter);
apiRouter.use("/master", masterRouter);
apiRouter.use("/lobbies", lobbyRouter);
apiRouter.use("/kegiatan", kegiatanRouter);
apiRouter.use("/categories", categoryRouter);
apiRouter.use("/admin/kegiatan", adminKegiatanRouter);
apiRouter.use("/submissions", submissionRouter);
apiRouter.use("/admin/submissions", adminSubmissionRouter);
apiRouter.use("/mentor-applications", mentorRouter);
apiRouter.use("/admin/mentor-applications", adminMentorApplicationRouter);
apiRouter.use("/admin/mentors", adminMentorRouter);
apiRouter.use("/mentors/me/calendar", mentorCalendarRouter);
// Halaman mentor ("/mentors/me/…") didaftarkan sebelum direktori supaya tidak tertangkap "/mentors/:id".
apiRouter.use("/mentors/me", mentorPortalRouter);
apiRouter.use("/mentors", mentorDirectoryRouter);
apiRouter.use("/mentorings", mentoringRouter);
apiRouter.use("/mentoring-sessions", mentoringSessionRouter);
apiRouter.use("/admin/mentorings", adminMentoringRouter);
apiRouter.use("/mentor-sessions", mentorSessionRouter);
apiRouter.use("/admin/mentor-payouts", adminPayoutRouter);
apiRouter.use("/reports", reportRouter);
apiRouter.use("/admin/team-reports", adminReportRouter);
apiRouter.use("/membership", membershipRouter);
apiRouter.use("/payments", paymentRouter);
// Didaftarkan terakhir supaya route /admin/* yang lebih spesifik di atas dicek lebih dulu.
apiRouter.use("/admin", adminRouter);
