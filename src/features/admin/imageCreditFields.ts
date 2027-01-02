import type { FormField } from "./components/InlineForm";

// The two fields that say where a picture came from. `prefix` matches the
// image field's name, so "coverImage" gives coverImageCredit and coverImageLicense.
export function imageCreditFields(
  prefix: string,
  saved?: { credit?: string | null; license?: string | null },
): FormField[] {
  return [
    {
      name: `${prefix}Credit`,
      label: "Image credit",
      placeholder: "Photographer or institution",
      initial: saved?.credit ?? "",
    },
    {
      name: `${prefix}License`,
      label: "Image license",
      placeholder: "For example CC BY-SA 4.0 or Public domain",
      initial: saved?.license ?? "",
    },
  ];
}

// Birth and death written the way readers should see them, for people with
// no exact date on record.
export function lifeTextFields(saved?: {
  birth?: string | null;
  death?: string | null;
}): FormField[] {
  return [
    {
      name: "birthDisplay",
      label: "Born, as readers see it",
      placeholder: "c. 1905, 1920s or unknown",
      hint: "Use this when there's no exact date. It shows instead of the year.",
      initial: saved?.birth ?? "",
    },
    {
      name: "deathDisplay",
      label: "Died, as readers see it",
      placeholder: "c. 1960 or unknown",
      initial: saved?.death ?? "",
    },
  ];
}
