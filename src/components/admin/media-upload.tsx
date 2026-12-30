"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { uploadMedia } from "@/app/actions/admin/media";

/** Sends one file at a time, so a large batch never exceeds the request limit. */
export function MediaUpload() {
  const router = useRouter();
  const [folder, setFolder] = useState("");
  const [status, setStatus] = useState("");

  async function upload(files: File[]) {
    const problems: string[] = [];
    for (const [index, file] of files.entries()) {
      setStatus(`Uploading ${index + 1} of ${files.length}…`);
      const data = new FormData();
      data.set("file", file);
      data.set("folder", folder);
      const { error } = await uploadMedia(data);
      if (error) problems.push(error);
    }
    setStatus([`${files.length - problems.length} uploaded.`, ...problems].join(" "));
    router.refresh();
  }

  return (
    <div className="mb-8 flex flex-wrap items-end gap-3">
      <label className="text-sm font-medium">Folder (optional)<input value={folder} onChange={(event) => setFolder(event.target.value)} maxLength={60} className="field mt-2 font-normal" /></label>
      <label className="button-primary has-focus-visible:outline-2">
        Upload pictures
        <input type="file" multiple accept="image/jpeg,image/png,image/webp,image/avif" className="sr-only" onChange={(event) => { const files = [...(event.target.files ?? [])]; event.target.value = ""; if (files.length) upload(files); }} />
      </label>
      <p role="status" className="min-h-11 content-center text-muted">{status}</p>
    </div>
  );
}
