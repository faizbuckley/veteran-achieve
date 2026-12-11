// Integrasi Google Calendar dan link meeting untuk sesi yang sudah terkonfirmasi (Figma: Sesi per pembeli).
// Belum ada endpoint backend untuk semuanya, jadi tiap fungsi di bawah masih placeholder yang jujur:
// ia menolak dengan pesan, dan tampilan menunjukkan pesan itu. Ganti isi fungsi saat endpoint tersedia.

export interface CalendarConnection {
  connected: boolean;
  /** Akun Google yang tersambung. */
  email: string | null;
}

export const UNAVAILABLE = "Fitur ini belum tersedia di server.";

// TODO: Connect to backend API when available
// Status koneksi Google Calendar mentor, mis. GET /mentors/me/calendar.
export const getCalendarConnection = async (): Promise<CalendarConnection> => ({ connected: false, email: null });

// TODO: Connect to backend API when available
// Mulai OAuth Google Calendar, mis. POST /mentors/me/calendar/connect.
export const connectCalendar = async (): Promise<CalendarConnection> => {
  throw new Error("Menyambungkan Google Calendar belum tersedia di server.");
};

// TODO: Connect to backend API when available
// Putuskan Google Calendar, mis. DELETE /mentors/me/calendar.
export const disconnectCalendar = async (): Promise<void> => {
  throw new Error("Memutus Google Calendar belum tersedia di server.");
};

// TODO: Connect to backend API when available
// Buat event + link Google Meet untuk satu sesi, mis. POST /mentor-sessions/:id/meet. Mengembalikan link.
export const generateMeetLink = async (sessionId: string): Promise<string> => {
  void sessionId;
  throw new Error("Membuat link Meet otomatis belum tersedia di server.");
};

// TODO: Connect to backend API when available
// Simpan link meeting manual untuk sesi terkonfirmasi dan kabari pembeli, mis. PUT /mentor-sessions/:id/meet-url.
export const saveMeetLink = async (sessionId: string, meetUrl: string): Promise<void> => {
  void [sessionId, meetUrl];
  throw new Error("Menyimpan link meeting untuk sesi terkonfirmasi belum tersedia di server.");
};

// TODO: Connect to backend API when available
// Jadwalkan ulang sesi karena mentor berhalangan, mis. POST /mentor-sessions/:id/reschedule.
export const rescheduleSession = async (sessionId: string): Promise<void> => {
  void sessionId;
  throw new Error("Jadwal ulang sesi belum tersedia. Batalkan sesi dengan alasan, lalu buka slot baru.");
};
