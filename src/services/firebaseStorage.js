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
    return ` Browser could not reach ${host} (connection dropped). Try a smaller file, hard-refresh, and sign in again.`;
  }
  return "";
}

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(new Error("Could not read the selected file."));
    reader.readAsDataURL(file);
  });
}

async function uploadMultipart(file, folder, onProgress) {
  const form = new FormData();
  form.append("file", file);
  form.append("folder", folder);

  const { data } = await axios.post("/media/firebase", form, {
    timeout: 180000,
    maxContentLength: Infinity,
    maxBodyLength: Infinity,
    headers: { "Content-Type": undefined },
    onUploadProgress: (event) => {
      if (typeof onProgress === "function" && event.total) {
        onProgress(Math.round((event.loaded / event.total) * 100));
      }
    },
  });
  return data;
}

async function uploadBase64(file, folder) {
  const dataUrl = await readFileAsDataUrl(file);
  const { data } = await axios.post(
    "/media/firebase-base64",
    {
      file_base64: dataUrl,
      file_name: file.name || "upload.bin",
      mime: file.type || "application/octet-stream",
      folder,
    },
    {
      timeout: 180000,
      headers: { "Content-Type": "application/json", Accept: "application/json" },
    }
  );
  return data;
}

export async function uploadToFirebase(file, folder = "hr", onProgress) {
  if (!file) {
    throw new Error("No file selected.");
  }
  if (!(await isFirebaseConfigured())) {
    throw new Error("Firebase is not configured. Images and documents must be uploaded to Firebase.");
  }

  try {
    const data = await uploadMultipart(file, folder, onProgress);
    if (!data?.url) {
      throw new Error(data?.message || "Firebase upload did not return a URL.");
    }
    return data.url;
  } catch (err) {
    const apiMessage = err?.response?.data?.message || err?.response?.data?.error;
    const isNetwork =
      !err?.response && /network error|timeout/i.test(String(err?.message || ""));

    // Multipart often fails as Network Error on ExiHR; retry as JSON/base64.
    if (isNetwork || err?.response?.status === 413) {
      try {
        if (typeof onProgress === "function") onProgress(10);
        const data = await uploadBase64(file, folder);
        if (typeof onProgress === "function") onProgress(100);
        if (!data?.url) {
          throw new Error(data?.message || "Firebase upload did not return a URL.");
        }
        return data.url;
      } catch (retryErr) {
        const retryMsg =
          retryErr?.response?.data?.message ||
          retryErr?.response?.data?.error ||
          retryErr?.message;
        const hint = uploadNetworkHint(retryErr?.response ? retryErr : err);
        const text = retryMsg || "Firebase upload failed.";
        throw Object.assign(
          new Error(/network error/i.test(String(text)) ? `${text}.${hint}` : `${text}${hint}`),
          { response: retryErr?.response, cause: retryErr }
        );
      }
    }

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
