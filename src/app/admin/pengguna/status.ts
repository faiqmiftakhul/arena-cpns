export const STATUS_LABEL: Record<string, { text: string; cls: string }> = {
  approved: { text: "Disetujui", cls: "bg-greens text-green" },
  pending: { text: "Menunggu", cls: "bg-diamati-bg text-diamati" },
  blocked: { text: "Diblokir", cls: "bg-danger-bg text-danger" },
  expired: { text: "Kedaluwarsa", cls: "bg-bg text-slate" },
};

export const fmtDate = (d: Date | null) =>
  d ? d.toLocaleDateString("id-ID", { dateStyle: "medium", timeZone: "Asia/Jakarta" }) : "–";
