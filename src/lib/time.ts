import "server-only";

/** Waktu server saat ini (ms). Dipisah agar mudah dibaca di komponen server. */
export function nowMs() {
  return Date.now();
}
