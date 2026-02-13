import { useMemo, useState } from "react";

const PASSCODE_ENV = import.meta.env.VITE_BUILDER_PASSCODE || import.meta.env.REACT_APP_BUILDER_PASSCODE;
const SESSION_KEY = "spec_builder_access_granted_v1";

export const AccessGate = ({ children }: { children: React.ReactNode }) => {
  const [input, setInput] = useState("");
  const [error, setError] = useState("");
  const [authorized, setAuthorized] = useState(() => sessionStorage.getItem(SESSION_KEY) === "1");

  const requiresPasscode = useMemo(() => Boolean(PASSCODE_ENV && PASSCODE_ENV.trim()), []);

  if (!requiresPasscode) {
    return (
      <div className="app-main">
        <section className="panel">
          <h2>Builder Passcode Not Configured</h2>
          <p>Set `VITE_BUILDER_PASSCODE` in `.env` to enable access control.</p>
        </section>
      </div>
    );
  }

  if (authorized) {
    return <>{children}</>;
  }

  return (
    <div className="app-main">
      <section className="panel">
        <h2>Enter Builder Passcode</h2>
        <label>
          <span>Passcode</span>
          <input
            type="password"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Enter passcode"
          />
        </label>
        {error && <p className="error-text">{error}</p>}
        <button
          type="button"
          onClick={() => {
            if (input === PASSCODE_ENV) {
              sessionStorage.setItem(SESSION_KEY, "1");
              setAuthorized(true);
              setError("");
              return;
            }
            setError("Invalid passcode.");
          }}
        >
          Unlock Builder
        </button>
      </section>
    </div>
  );
};
