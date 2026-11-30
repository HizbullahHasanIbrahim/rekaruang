// src/app/api/health/route.ts
export async function GET() {
  return Response.json({
    status: "ok",
    app: "RekaRuang",
    version: "1.0.0",
    timestamp: new Date().toISOString(),
  });
}
