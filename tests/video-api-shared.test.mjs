import test from "node:test";
import assert from "node:assert/strict";
import { getSpaceBase, isSameOrigin, validEventId } from "../functions/api/video/_shared.mjs";

test("Space ID resolves only to a Hugging Face Space host", () => {
  assert.equal(getSpaceBase({ HF_SPACE_ID: "amsss-studio/amsss-video-ai" }).url,
    "https://amsss-studio-amsss-video-ai.hf.space");
  assert.equal(getSpaceBase({ HF_SPACE_ID: "https://evil.example" }), null);
});

test("same-origin requests are accepted and cross-origin requests are rejected", () => {
  const same = new Request("https://amsss-studio.pages.dev/api/video/status", {
    headers: { Origin: "https://amsss-studio.pages.dev" }
  });
  const other = new Request("https://amsss-studio.pages.dev/api/video/status", {
    headers: { Origin: "https://evil.example" }
  });
  assert.equal(isSameOrigin(same), true);
  assert.equal(isSameOrigin(other), false);
});

test("Gradio event IDs are strictly validated", () => {
  assert.equal(validEventId("abc12345-6789"), true);
  assert.equal(validEventId("../admin"), false);
  assert.equal(validEventId("short"), false);
});
