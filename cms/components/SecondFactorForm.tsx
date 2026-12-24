"use client";

import { useState, type FormEvent } from "react";

type SecondFactorFormProps = {
  /** `POST` endpoint of the code check (`/api/users/totp/verify`). */
  action: string;
  /** Admin page to open after a correct code. */
  target: string;
  logoutHref: string;
};

const FALLBACK_ERROR = "Potvrda nije uspela. Pokušajte ponovo.";

/**
 * The code field of "Potvrda prijave" (NFR-055). A correct code sets an HttpOnly cookie, so the
 * page reloads fully: the server then grants the admin and renders the page the user wanted.
 */
export function SecondFactorForm({ action, target, logoutHref }: SecondFactorFormProps) {
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const response = await fetch(action, {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code }),
      });
      const body = (await response.json().catch(() => ({}))) as { ok?: boolean; message?: string };
      if (response.ok && body.ok === true) {
        window.location.assign(target);
        return;
      }
      setError(body.message ?? FALLBACK_ERROR);
    } catch {
      setError(FALLBACK_ERROR);
    }
    setCode("");
    setBusy(false);
  }

  return (
    <form className="pregmat-2fa__form" onSubmit={submit} noValidate>
      <p id="pregmat-2fa-help">
        Otvorite aplikaciju za autentifikaciju na telefonu i upišite šestocifreni kod za PREGMAT.
      </p>
      <label htmlFor="pregmat-2fa-code">Kod iz aplikacije</label>
      <input
        id="pregmat-2fa-code"
        name="code"
        type="text"
        inputMode="numeric"
        autoComplete="one-time-code"
        maxLength={7}
        required
        autoFocus
        value={code}
        onChange={(event) => setCode(event.target.value)}
        aria-describedby={error ? "pregmat-2fa-help pregmat-2fa-error" : "pregmat-2fa-help"}
        aria-invalid={error ? true : undefined}
      />
      {error ? (
        <p id="pregmat-2fa-error" className="pregmat-2fa__error" role="alert">
          {error}
        </p>
      ) : null}
      <div className="pregmat-2fa__actions">
        <button type="submit" className="pregmat-2fa__submit" disabled={busy}>
          {busy ? "Proveravam…" : "Potvrdi"}
        </button>
        <a className="pregmat-logout" href={logoutHref}>
          Odjava
        </a>
      </div>
    </form>
  );
}
