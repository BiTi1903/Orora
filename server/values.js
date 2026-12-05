import { createHash } from "node:crypto";

// Tiện ích nhỏ dùng chung giữa các API.
export const isUuid = (value) => typeof value === "string" && /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(value);
export const sha256 = (value) => createHash("sha256").update(value).digest("hex");
// Firestore Timestamp, chuỗi ngày hoặc số → mili giây; thiếu thì 0.
export const millis = (value) => value?.toMillis?.() ?? (value ? new Date(value).getTime() : 0);
