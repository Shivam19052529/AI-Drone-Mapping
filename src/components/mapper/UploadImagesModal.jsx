import { useEffect, useState } from "react";
import {
  FaCloudUploadAlt,
  FaImage,
  FaPlus,
  FaTimes,
  FaTrash,
} from "react-icons/fa";

function formatBytes(bytes) {
  if (!bytes) return "0 Bytes";

  const units = ["Bytes", "KB", "MB", "GB"];
  const index = Math.floor(Math.log(bytes) / Math.log(1024));

  return `${(bytes / 1024 ** index).toFixed(2)} ${units[index]}`;
}

function UploadImagesModal({
  isOpen,
  files,
  onFilesChange,
  onAddMore,
  onClose,
  onConfirm,
}) {
  const [previews, setPreviews] = useState([]);

  useEffect(() => {
    if (!isOpen) return undefined;

    const nextPreviews = files.map((file) => ({
      id: `${file.name}-${file.size}-${file.lastModified}`,
      file,
      url: URL.createObjectURL(file),
    }));

    setPreviews(nextPreviews);

    return () => {
      nextPreviews.forEach((item) => URL.revokeObjectURL(item.url));
    };
  }, [files, isOpen]);

  if (!isOpen) return null;

  const totalSize = files.reduce((total, file) => total + file.size, 0);

  const removeFile = (fileToRemove) => {
    const updatedFiles = files.filter(
      (file) =>
        !(
          file.name === fileToRemove.name &&
          file.size === fileToRemove.size &&
          file.lastModified === fileToRemove.lastModified
        ),
    );

    onFilesChange(updatedFiles);
  };

  const clearAll = () => {
    onFilesChange([]);
  };

  const handleConfirm = () => {
    if (files.length === 0) return;
    onConfirm(files);
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/85 p-4 backdrop-blur-md">
      <div className="max-h-[90vh] w-full max-w-5xl overflow-y-auto rounded-3xl border border-slate-700 bg-[#07111e] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 px-6 py-5">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.25em] text-cyan-400">
              Project Input
            </p>

            <h2 className="mt-1 text-2xl font-bold text-white">
              Review Drone Images
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-700 text-slate-400 transition hover:border-red-400 hover:text-red-400"
            aria-label="Close"
          >
            <FaTimes />
          </button>
        </div>

        <div className="p-6">
          {/* Summary */}
          <div className="flex flex-col gap-4 rounded-2xl border border-slate-800 bg-slate-950/60 p-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-cyan-500/10 text-xl text-cyan-400">
                <FaImage />
              </div>

              <div>
                <p className="font-semibold text-white">
                  {files.length} drone images selected
                </p>

                <p className="mt-1 text-sm text-slate-500">
                  Total size: {formatBytes(totalSize)}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={onAddMore}
                className="inline-flex items-center gap-2 rounded-xl border border-cyan-500/30 px-4 py-2.5 text-sm font-semibold text-cyan-400 transition hover:bg-cyan-500/10"
              >
                <FaPlus />
                Add More
              </button>

              {files.length > 0 && (
                <button
                  type="button"
                  onClick={clearAll}
                  className="inline-flex items-center gap-2 rounded-xl border border-red-500/30 px-4 py-2.5 text-sm font-semibold text-red-300 transition hover:bg-red-500/10"
                >
                  <FaTrash />
                  Clear All
                </button>
              )}
            </div>
          </div>

          {/* Preview grid */}
          {previews.length > 0 ? (
            <div className="mt-6 grid gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
              {previews.map((item, index) => (
                <article
                  key={item.id}
                  className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/60"
                >
                  <div className="relative h-40 overflow-hidden">
                    <img
                      src={item.url}
                      alt={`Drone image ${index + 1}`}
                      className="h-full w-full object-cover"
                    />

                    <div className="absolute left-2 top-2 rounded-lg bg-slate-950/85 px-2 py-1 text-xs font-semibold text-white">
                      {index + 1}
                    </div>

                    <button
                      type="button"
                      onClick={() => removeFile(item.file)}
                      className="absolute right-2 top-2 flex h-8 w-8 items-center justify-center rounded-lg bg-slate-950/90 text-red-400 transition hover:bg-red-500 hover:text-white"
                      aria-label={`Remove ${item.file.name}`}
                    >
                      <FaTimes />
                    </button>
                  </div>

                  <div className="p-3">
                    <p className="truncate text-sm font-medium text-white">
                      {item.file.name}
                    </p>

                    <p className="mt-1 text-xs text-slate-500">
                      {formatBytes(item.file.size)}
                    </p>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="mt-6 rounded-2xl border-2 border-dashed border-slate-700 px-6 py-14 text-center">
              <FaCloudUploadAlt className="mx-auto text-4xl text-slate-600" />

              <h3 className="mt-4 text-lg font-semibold text-white">
                No images selected
              </h3>

              <button
                type="button"
                onClick={onAddMore}
                className="mt-5 rounded-xl bg-cyan-500 px-5 py-3 font-semibold text-slate-950 transition hover:bg-cyan-400"
              >
                Choose Drone Images
              </button>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex flex-col-reverse gap-3 border-t border-slate-800 px-6 py-5 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-700 px-5 py-3 font-semibold text-slate-300 transition hover:border-slate-500 hover:text-white"
          >
            Cancel
          </button>

          <button
            type="button"
            onClick={handleConfirm}
            disabled={files.length === 0}
            className="rounded-xl bg-cyan-500 px-6 py-3 font-semibold text-slate-950 transition hover:bg-cyan-400 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Continue With {files.length} Images
          </button>
        </div>
      </div>
    </div>
  );
}

export default UploadImagesModal;