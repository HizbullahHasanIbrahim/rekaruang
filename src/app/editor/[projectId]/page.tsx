// src/app/editor/[projectId]/page.tsx
import { Suspense } from "react";
import { EditorClient } from "@/components/editor/EditorClient";

async function EditorLoader({
  params,
}: {
  params: Promise<{ projectId: string }>;
}) {
  const { projectId } = await params;
  return <EditorClient projectId={projectId} />;
}

export default function EditorPage({
  params,
}: {
  params: Promise<{ projectId: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center h-screen bg-zinc-50 text-zinc-500 text-sm">
          Memuat editor 3D...
        </div>
      }
    >
      <EditorLoader params={params} />
    </Suspense>
  );
}
