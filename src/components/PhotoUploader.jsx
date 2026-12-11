import { useRef, useState } from "react";
import { ImagePlus, X } from "lucide-react";
import { compressImage } from "../utils/image";

export const MAX_PHOTOS = 4;

export default function PhotoUploader({ photos, onChange, disabled }) {
  const input = useRef(null);
  const [error, setError] = useState("");
  const [dragging, setDragging] = useState(false);

  const addFiles = async (fileList) => {
    setError("");
    const files = [...fileList].filter((f) => f.type.startsWith("image/"));
    if (!files.length) return setError("Choose image files (JPG, PNG or WebP).");
    const room = MAX_PHOTOS - photos.length;
    if (files.length > room) setError(`You can attach up to ${MAX_PHOTOS} photos.`);
    try {
      const added = await Promise.all(files.slice(0, room).map(compressImage));
      onChange([...photos, ...added]);
    } catch (e) {
      setError(e.message);
    }
  };

  const remove = (i) => onChange(photos.filter((_, idx) => idx !== i));

  return (
    <div>
      {photos.length < MAX_PHOTOS && (
        <button
          type="button"
          className={`dropzone${dragging ? " drag" : ""}`}
          disabled={disabled}
          onClick={() => input.current.click()}
          onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => { e.preventDefault(); setDragging(false); addFiles(e.dataTransfer.files); }}
        >
          <ImagePlus size={22} />
          <strong>Add photos</strong>
          <span>Drag and drop or tap to choose. Up to {MAX_PHOTOS} photos.</span>
        </button>
      )}

      <input ref={input} type="file" accept="image/*" multiple hidden
        onChange={(e) => { addFiles(e.target.files); e.target.value = ""; }} />

      {error && <p className="field-error" role="alert">{error}</p>}

      {photos.length > 0 && (
        <ul className="photo-grid">
          {photos.map((src, i) => (
            <li key={i}>
              <img src={src} alt={`Attached photo ${i + 1}`} />
              <button type="button" aria-label={`Remove photo ${i + 1}`} onClick={() => remove(i)} disabled={disabled}>
                <X size={14} />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
