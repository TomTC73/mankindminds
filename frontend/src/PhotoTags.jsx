import { useState } from "react";
import { useAccount } from "./AccountContext";

export default function PhotoTags({ imageId, initialTags, disabled }) {
  const { request } = useAccount();
  const [value, setValue] = useState(initialTags.join(", "));
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);

  async function saveTags(event) {
    event.preventDefault();
    setSaving(true);
    setMessage("");
    try {
      const tags = value.split(",").map((tag) => tag.trim()).filter(Boolean);
      await request(`/discovery/images/${encodeURIComponent(imageId)}/tags`, {
        method: "PUT",
        body: JSON.stringify({ tags }),
      });
      setMessage("Tags saved.");
    } catch (error) {
      setMessage(error.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <form className="photo-tags" onSubmit={saveTags}>
      <label htmlFor={`tags-${imageId}`}>Search tags</label>
      <input id={`tags-${imageId}`} value={value} onChange={(event) => setValue(event.target.value)}
        placeholder="e.g. nature, sketch" disabled={disabled || saving} />
      <small>Separate tags with commas. Tags are public.</small>
      <button type="submit" disabled={disabled || saving}>{saving ? "Saving…" : "Save tags"}</button>
      {message && <small role="status">{message}</small>}
    </form>
  );
}
