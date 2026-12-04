// Plain Indonesian for the engine's reason codes (docs/ARCHITECTURE.md section 4).
export const REASON_TEXT: Record<string, string> = {
  clear: "Tidak ada hutan 2020, kawasan hutan, atau kehilangan tutupan pohon di atas ambang.",
  forest_2020_present: "Peta hutan 2020 (JRC) menandai hutan di kebun, sering karena pohon naungan.",
  in_forest_estate: "Kebun berada di kawasan hutan negara.",
  loss_above_threshold: "Kehilangan tutupan pohon setelah 2020 di atas ambang.",
  loss_below_threshold: "Ada sedikit tutupan pohon yang hilang setelah 2020, masih di bawah ambang.",
};
