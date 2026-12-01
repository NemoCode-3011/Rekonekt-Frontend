import { http } from "../../../services/api/client";

export interface ExhibitionNarration {
  sectionId: number;
  sectionTitle: string;
  audioUrls: string[];
}

export async function getExhibitionNarration(
  slug: string,
  sectionId: number,
  signal: AbortSignal,
) {
  const res = await http.get<{
    message: string;
    data: ExhibitionNarration;
  }>(`/exhibitions/${encodeURIComponent(slug)}/narration/${sectionId}`, {
    signal,
  });

  return res.data.data;
}
