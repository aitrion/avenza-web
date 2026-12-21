import type { QrContentType, UploadQrBody } from "./schemas";

/** M2 addendum: PNG, JPEG or WebP, at most 300 KB decoded. The server checks again. */
export const QR_CONTENT_TYPES: readonly QrContentType[] = ["image/png", "image/jpeg", "image/webp"];
export const QR_MAX_BYTES = 300 * 1024;

function isQrContentType(type: string): type is QrContentType {
  return (QR_CONTENT_TYPES as readonly string[]).includes(type);
}

/** A user-facing problem with the chosen file, or null when it can be uploaded. */
export function validateQrFile(file: Pick<File, "type" | "size">): string | null {
  if (!isQrContentType(file.type)) return "Choose a PNG, JPEG or WebP image.";
  if (file.size > QR_MAX_BYTES) {
    return `The image is ${Math.ceil(file.size / 1024)} KB. Use one of 300 KB or less.`;
  }
  if (file.size === 0) return "That file is empty. Choose another image.";
  return null;
}

/** Reads a validated file into the upload body `{ contentType, dataBase64 }`. */
export function readQrFile(file: File): Promise<UploadQrBody> {
  return new Promise((resolve, reject) => {
    if (!isQrContentType(file.type)) {
      reject(new Error("Unsupported image type."));
      return;
    }
    const contentType = file.type;
    const reader = new FileReader();
    reader.onerror = () => reject(reader.error ?? new Error("Couldn't read the file."));
    reader.onload = () => {
      const result = typeof reader.result === "string" ? reader.result : "";
      const comma = result.indexOf(",");
      resolve({ contentType, dataBase64: comma >= 0 ? result.slice(comma + 1) : result });
    };
    reader.readAsDataURL(file);
  });
}
