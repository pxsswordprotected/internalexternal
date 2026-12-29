"use server";

import { revalidatePath } from "next/cache";
import { replacePlaceholder } from "@/lib/placeholders";

export async function savePlaceholder(form: FormData): Promise<{ error: string } | null> {
  // Server actions can be posted to any route, so the proxy matcher alone is not enough.
  if (process.env.NODE_ENV !== "development") {
    return { error: "Editing is available only in local development." };
  }

  const image = form.get("image");
  try {
    await replacePlaceholder(
      {
        file: String(form.get("file")),
        offset: Number(form.get("offset")),
        token: String(form.get("token")),
        revision: String(form.get("revision")),
      },
      String(form.get("value") ?? ""),
      image instanceof File && image.size > 0 ? image : null,
    );
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Unable to save." };
  }

  revalidatePath("/", "layout");
  return null;
}
