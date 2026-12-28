import { describe, expect, test } from "vitest";

import { GET } from "@/app/public/pop-up.js/route";
import { popUpSource } from "@/client/popup/pop-up-source";

describe("GET /public/pop-up.js", () => {
  test("serves the self-contained widget with cache revalidation", async () => {
    const response = GET();

    expect(response.status).toBe(200);
    expect(await response.text()).toBe(popUpSource);
    expect(response.headers.get("Content-Type")).toBe("application/javascript; charset=utf-8");
    expect(response.headers.get("Cache-Control")).toBe("public, no-cache");
    expect(response.headers.get("X-Content-Type-Options")).toBe("nosniff");
  });
});
