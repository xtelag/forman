import { popUpSource } from "@/client/popup/pop-up-source";

export function GET() {
  return new Response(popUpSource, {
    headers: {
      "Cache-Control": "public, no-cache",
      "Content-Type": "application/javascript; charset=utf-8",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
