import { test } from "node:test";
import assert from "node:assert/strict";
import {
  validateUploadRequest,
  isAllowedMime,
  maxBytesForKind,
} from "./media-validation.js";

test("accepts an allowed video upload within size limits", () => {
  const res = validateUploadRequest({
    kind: "VIDEO",
    contentType: "video/mp4",
    sizeBytes: 50 * 1024 * 1024,
  });
  assert.equal(res.ok, true);
});

test("rejects a disallowed content type for the kind", () => {
  const res = validateUploadRequest({
    kind: "IMAGE",
    contentType: "application/x-msdownload", // .exe
    sizeBytes: 1024,
  });
  assert.equal(res.ok, false);
  if (!res.ok) assert.match(res.message, /not allowed/i);
});

test("rejects a video that exceeds the per-kind size cap", () => {
  const tooBig = maxBytesForKind("VIDEO") + 1;
  const res = validateUploadRequest({
    kind: "VIDEO",
    contentType: "video/mp4",
    sizeBytes: tooBig,
  });
  assert.equal(res.ok, false);
  if (!res.ok) assert.match(res.message, /limit/i);
});

test("rejects non-positive sizes", () => {
  const res = validateUploadRequest({
    kind: "IMAGE",
    contentType: "image/png",
    sizeBytes: 0,
  });
  assert.equal(res.ok, false);
});

test("isAllowedMime is case-insensitive and kind-scoped", () => {
  assert.equal(isAllowedMime("IMAGE", "IMAGE/PNG"), true);
  assert.equal(isAllowedMime("CAPTION", "text/vtt"), true);
  assert.equal(isAllowedMime("VIDEO", "image/png"), false);
});

test("caption uploads have a small cap", () => {
  assert.ok(maxBytesForKind("CAPTION") <= 2 * 1024 * 1024);
});
