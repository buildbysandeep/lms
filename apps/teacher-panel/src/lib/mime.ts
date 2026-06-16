/** Map file extensions to MIME types for uploads when the browser omits file.type. */
const EXT_MIME: Record<string, string> = {
  pdf: "application/pdf",
  zip: "application/zip",
  txt: "text/plain",
  md: "text/markdown",
  json: "application/json",
  doc: "application/msword",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  ppt: "application/vnd.ms-powerpoint",
  pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  webp: "image/webp",
  vtt: "text/vtt",
  srt: "application/x-subrip",
};

export function mimeFromFileName(name: string, browserType?: string): string {
  if (browserType && browserType !== "application/octet-stream") return browserType;
  const ext = name.includes(".") ? name.split(".").pop()!.toLowerCase() : "";
  return ext ? EXT_MIME[ext] ?? "application/octet-stream" : "application/octet-stream";
}
