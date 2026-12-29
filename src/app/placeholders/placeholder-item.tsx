"use client";

import { type FormEvent, useState, useTransition } from "react";
import type { Placeholder } from "@/lib/placeholders";
import { savePlaceholder } from "./actions";

export function PlaceholderItem({ placeholder }: { placeholder: Placeholder }) {
  const { file, line, offset, token, revision, field, before, after } = placeholder;
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState("");
  const [hasImage, setHasImage] = useState(false);
  const [error, setError] = useState("");
  const [saving, startSaving] = useTransition();

  function save(form: FormData) {
    form.set("file", file);
    form.set("offset", String(offset));
    form.set("token", token);
    form.set("revision", revision);
    startSaving(async () => {
      const result = await savePlaceholder(form);
      setError(result?.error ?? "");
    });
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    // Not `action={…}`: that resets the form, dropping the chosen image when a save fails.
    event.preventDefault();
    save(new FormData(event.currentTarget));
  }

  return (
    <li className="placeholder-item">
      <button
        className="placeholder-item__open"
        type="button"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        <span className="placeholder-item__location">
          {file.replace("src/content/", "")}:{line}
          {field ? ` · ${field}` : ""}
        </span>
        <span>
          {before}
          <mark>{token}</mark>
          {after}
        </span>
      </button>
      {open ? (
        <form className="placeholder-item__form" onSubmit={submit}>
          <textarea
            name="value"
            aria-label={`Replacement for ${token}`}
            placeholder={`Replace ${token} with…`}
            rows={4}
            autoFocus
            value={value}
            onChange={(event) => setValue(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
                event.preventDefault();
                event.currentTarget.form?.requestSubmit();
              }
            }}
          />
          {field ? null : (
            <label>
              Add an image:{" "}
              <input
                name="image"
                type="file"
                accept="image/*"
                onChange={(event) => setHasImage(Boolean(event.target.files?.length))}
              />
            </label>
          )}
          <div className="placeholder-item__actions">
            <button
              className="editor-copy-button"
              type="submit"
              disabled={saving || (!value.trim() && !hasImage)}
            >
              {saving ? "Saving…" : "Save (⌘↵)"}
            </button>
            {field ? null : (
              <button
                className="editor-copy-button"
                type="button"
                disabled={saving}
                onClick={() => {
                  if (window.confirm(`Delete ${token} from ${file}?`)) save(new FormData());
                }}
              >
                Delete placeholder
              </button>
            )}
          </div>
          {error ? (
            <p className="placeholder-item__error" role="alert">
              {error}
            </p>
          ) : null}
        </form>
      ) : null}
    </li>
  );
}
