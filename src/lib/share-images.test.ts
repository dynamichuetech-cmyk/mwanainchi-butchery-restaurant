import { expect, it } from "vitest";
import { pageShareImages, shareImageMeta } from "./share-images";

it("gives every leaf page a different image and an absolute URL on its deployment", () => {
  expect(new Set(Object.values(pageShareImages)).size).toBe(Object.keys(pageShareImages).length);
  const tags = shareImageMeta("home", "https://shop.example.com");
  expect(tags[0]?.content).toMatch(/^https:\/\/shop\.example\.com\//);
  expect(tags[2]?.content).toBe(tags[0]?.content);
});