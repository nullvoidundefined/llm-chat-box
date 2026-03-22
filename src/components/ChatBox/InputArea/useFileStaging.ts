import { useState, useCallback } from "react";

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

interface UseFileStagingOptions {
  maxFiles: number;
  maxFileSize: number;
  acceptedFileTypes?: string[];
  onFilesAttached?: (files: File[]) => void;
  onFileRemoved?: (file: File) => void;
}

interface UseFileStagingReturn {
  stagedFiles: File[];
  error: string | null;
  addFiles: (files: File[]) => void;
  removeFile: (file: File) => void;
  clearStaged: () => void;
}

function matchesMimeType(file: File, accepted: string[]): boolean {
  return accepted.some((pattern) => {
    if (pattern.endsWith("/*")) {
      return file.type.startsWith(pattern.replace("/*", "/"));
    }
    if (pattern.startsWith(".")) {
      return file.name.toLowerCase().endsWith(pattern.toLowerCase());
    }
    return file.type === pattern;
  });
}

export function useFileStaging({
  maxFiles,
  maxFileSize,
  acceptedFileTypes,
  onFilesAttached,
  onFileRemoved,
}: UseFileStagingOptions): UseFileStagingReturn {
  const [stagedFiles, setStagedFiles] = useState<File[]>([]);
  const [error, setError] = useState<string | null>(null);

  const addFiles = useCallback(
    (incoming: File[]) => {
      setError(null);
      const current = stagedFiles;

      const valid: File[] = [];
      const errors: string[] = [];

      for (const file of incoming) {
        if (current.length + valid.length >= maxFiles) {
          errors.push(`Maximum ${maxFiles} files allowed.`);
          break;
        }
        if (file.size > maxFileSize) {
          errors.push(
            `"${file.name}" exceeds the ${formatBytes(maxFileSize)} size limit.`
          );
          continue;
        }
        if (acceptedFileTypes && !matchesMimeType(file, acceptedFileTypes)) {
          errors.push(`"${file.name}" is not an accepted file type.`);
          continue;
        }
        valid.push(file);
      }

      if (errors.length) {
        setError(errors[0]);
        setTimeout(() => setError(null), 4000);
      }

      if (valid.length) {
        setStagedFiles((prev) => [...prev, ...valid]);
        onFilesAttached?.(valid);
      }
    },
    [stagedFiles, maxFiles, maxFileSize, acceptedFileTypes, onFilesAttached]
  );

  const removeFile = useCallback(
    (file: File) => {
      setStagedFiles((prev) => prev.filter((f) => f !== file));
      onFileRemoved?.(file);
    },
    [onFileRemoved]
  );

  const clearStaged = useCallback(() => {
    setStagedFiles([]);
  }, []);

  return { stagedFiles, error, addFiles, removeFile, clearStaged };
}
