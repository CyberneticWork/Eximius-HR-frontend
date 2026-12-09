import axios from "@utils/axios";
import config from "../config";

let configuredCache = null;

function liveApiHost() {
  return String(config?.apiBaseUrl || import.meta.env.VITE_API_BASE_URL || "https://apiexihr.insourceit.cc")
    .replace(/\/index\.php$/i, "")
    .replace(/\/$/, "")
    .replace(/^https?:\/\//i, "");
}

export async function isFirebaseConfigured() {
  if (configuredCache !== null) {
    return configuredCache;
  }
  try {
    const { data } = await axios.get("/public/firebase-status");
    configuredCache = Boolean(data?.configured);
  } catch {
    configuredCache = false;
  }
  return configuredCache;
}

function uploadNetworkHint(err) {
  const msg = String(err?.message || "");
  const host = liveApiHost() || "apiexihr.insourceit.cc";
  if (err?.response) return "";
  if (/timeout/i.test(msg)) {
    return ` Upload timed out — try a smaller image, or check that ${host} can reach Firebase.`;
  }
  if (/Network Error/i.test(msg)) {
    return ` Check you are on the live ExiHR site (API ${host}), not an old cyberneticde / urbanhr host, then hard-refresh and sign in again.`;
  }
  return "";
}

export async function uploadToFirebase(file, folder = "hr", onProgress) {
  if (!file) {
    throw new Error("No file selected.");
  }
  if (!(await isFirebaseConfigured())) {
    throw new Error("Firebase is not configured. Images and documents must be uploaded to Firebase.");
  }

  const form = new FormData();
  form.append("file", file);
  form.append("folder", folder);

  try {
    const { data } = await axios.post("/media/firebase", form, {
      timeout: 180000,
      maxContentLength: Infinity,
      maxBodyLength: Infinity,
      // Let the browser set multipart boundary — never force Content-Type.
      headers: { "Content-Type": undefined },
      onUploadProgress: (event) => {
        if (typeof onProgress === "function" && event.total) {
          onProgress(Math.round((event.loaded / event.total) * 100));
        }
      },
    });

    if (!data?.url) {
      throw new Error(data?.message || "Firebase upload did not return a URL.");
    }
    return data.url;
  } catch (err) {
    const apiMessage = err?.response?.data?.message || err?.response?.data?.error;
    if (apiMessage) {
      throw Object.assign(new Error(apiMessage), { response: err.response });
    }
    const hint = uploadNetworkHint(err);
    throw Object.assign(
      new Error(`${err?.message || "Firebase upload failed."}${hint}`),
      { response: err?.response, cause: err }
    );
  }
}
