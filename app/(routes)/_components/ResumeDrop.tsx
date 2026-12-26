"use client";

import { useDropzone, type FileRejection } from "react-dropzone";
import { FileText, UploadCloud, X } from "lucide-react";
import { cn } from "@/lib/utils";

const MAX_BYTES = 5 * 1024 * 1024;

export function ResumeDrop({
  file,
  onFile,
  onError,
}: {
  file: File | null;
  onFile: (f: File | null) => void;
  onError: (message: string | null) => void;
}) {
  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    multiple: false,
    maxSize: MAX_BYTES,
    accept: { "application/pdf": [".pdf"] },
    onDropAccepted: (files) => {
      onError(null);
      onFile(files[0] ?? null);
    },
    onDropRejected: (rejections: FileRejection[]) => {
      const code = rejections[0]?.errors[0]?.code;
      onError(code === "file-too-large" ? "That file is over 5 MB. Try a smaller PDF." : "Please upload your resume as a PDF.");
    },
  });

  if (file) {
    return (
      <div className="flex items-center gap-4 rounded-3xl border border-line bg-card p-4 shadow-lift">
        <span className="inline-flex size-12 items-center justify-center rounded-2xl bg-coral-soft text-coral-ink">
          <FileText className="size-6" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate font-semibold">{file.name}</p>
          <p className="text-[13px] text-muted-foreground">{(file.size / (1024 * 1024)).toFixed(2)} MB · PDF</p>
        </div>
        <button
          type="button"
          onClick={() => onFile(null)}
          className="inline-flex size-9 items-center justify-center rounded-full bg-accent text-muted-foreground hover:text-foreground"
          aria-label="Remove file"
        >
          <X className="size-4" />
        </button>
      </div>
    );
  }

  return (
    <div
      {...getRootProps()}
      className={cn(
        "flex cursor-pointer flex-col items-center justify-center rounded-3xl border-2 border-dashed px-6 py-12 text-center transition",
        isDragActive ? "border-sky-deep bg-sky-soft" : "border-border bg-card hover:border-sky-deep/60 hover:bg-sky-soft/50"
      )}
    >
      <input {...getInputProps()} />
      <span className="inline-flex size-14 items-center justify-center rounded-full bg-sky-soft text-sky-ink">
        <UploadCloud className="size-7" />
      </span>
      <p className="mt-4 font-semibold">{isDragActive ? "Drop it here" : "Drop your resume here"}</p>
      <p className="mt-1 text-[13.5px] text-muted-foreground">or click to browse · PDF up to 5 MB</p>
    </div>
  );
}
