// Cross-platform multipart upload helper. Use this for every file upload.
import { Platform } from "react-native";
import { fetch as expoFetch } from "expo/fetch";

export async function uploadForm(
  url: string,
  file: { uri: string; name: string; type: string },
  fields: Record<string, string> = {},
  headers: Record<string, string> = {},
) {
  const form = new FormData();
  Object.entries(fields).forEach(([k, v]) => form.append(k, v));
  if (Platform.OS === "web") {
    const blob = await (await fetch(file.uri)).blob();
    form.append("file", blob, file.name);
    return fetch(url, { method: "POST", body: form, headers });
  }
  const blob = await (await expoFetch(file.uri)).blob();
  form.append("file", blob as any, file.name);
  return expoFetch(url, { method: "POST", body: form as any, headers }) as unknown as Response;
}
