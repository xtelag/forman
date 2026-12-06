import { readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { describe, expect, test } from "vitest";

const scan = readFileSync(".github/workflows/scan-image.yml", "utf8");
const publish = readFileSync(".github/workflows/publish-image.yml", "utf8");
const result = scan.slice(scan.indexOf("  result:\n"));
const script = result.split("        run: |\n")[1]
  .split("\n").map((line) => line.replace(/^          /, "")).join("\n");

describe("OCI scan outcome", () => {
  test.each([
    ["clean image", "success", "0", "skipped", "", 0],
    ["verified refresh", "success", "4", "success", "true", 0],
    ["unresolved findings", "success", "4", "skipped", "", 1],
    ["failed refresh", "success", "4", "failure", "", 1],
    ["refresh skipped publication", "success", "4", "success", "", 1],
    ["cancelled refresh", "success", "4", "cancelled", "", 1],
    ["scanner failure", "failure", "", "skipped", "", 1],
    ["missing scan output", "success", "", "skipped", "", 1],
    ["cancelled scan", "cancelled", "", "skipped", "", 1],
  ])("%s", (_name, scanResult, blocking, refreshResult, published, status) => {
    const execution = spawnSync("bash", ["-e", "-o", "pipefail", "-c", script], {
      env: {
        ...process.env,
        SCAN_RESULT: String(scanResult),
        BLOCKING: String(blocking),
        REFRESH_RESULT: String(refreshResult),
        REFRESH_PUBLISHED: String(published),
      },
      encoding: "utf8",
    });
    expect(execution.error).toBeUndefined();
    expect(execution.status, execution.stdout + execution.stderr).toBe(status);
  });

  test("findings are data, not a failed scan job", () => {
    expect(scan).toContain("blocking: ${{ steps.scan.outputs.blocking }}");
    expect(scan).toContain("printf 'blocking=%s\\n'");
    expect(scan).not.toContain("(( blocking_total == 0 ))");
    expect(scan).toContain("if: needs.scan.result == 'success' &&");
    expect(result).toContain("needs: [scan, refresh]");
    expect(result).toContain("always()");
  });

  test("only promotion acknowledges a verified refresh", () => {
    expect(publish).toContain("value: ${{ jobs.publish.outputs.published }}");
    expect(publish).toContain("published: ${{ steps.publish.outputs.published }}");
    expect(publish).toContain("id: publish");
    const marker = "echo 'published=true'";
    expect(publish.split(marker)).toHaveLength(2);
    expect(publish.indexOf(marker)).toBeGreaterThan(
      publish.indexOf("docker buildx imagetools create"),
    );
    expect(publish.indexOf("docker buildx imagetools create")).toBeGreaterThan(
      publish.indexOf('[[ "$clean" == true ]] || exit 1'),
    );
  });
});
