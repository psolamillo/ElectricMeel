import { useEffect, useState } from "react";
import "./Signup.css";

function Signup({ onAuthenticated }) {
  const [mode, setMode] = useState(null);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const isSignup = mode === "signup";

  useEffect(() => {
    if (!mode) return;

    function handleKeyDown(event) {
      if (event.key === "Escape") {
        setMode(null);
        setError("");
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [mode]);

  function openModal(nextMode) {
    setMode(nextMode);
    setError("");
  }

  function closeModal() {
    setMode(null);
    setError("");
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setIsSubmitting(true);
    const fallbackMessage = isSignup
      ? "Unable to create your account."
      : "Unable to log in.";

    try {
      const response = await fetch(`/auth/${mode}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(
          isSignup ? { name, email, password } : { email, password },
        ),
      });
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || fallbackMessage);
      }

      onAuthenticated(data.user);
      closeModal();
      setName("");
      setEmail("");
      setPassword("");
    } catch (submitError) {
      setError(submitError.message || fallbackMessage);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <>
      <button
        type="button"
        className="signup-trigger"
        onClick={() => openModal("login")}
      >
        Log in
      </button>
      <button
        type="button"
        className="signup-trigger"
        onClick={() => openModal("signup")}
      >
        Sign up
      </button>

      {mode && (
        <div className="modal-backdrop" onMouseDown={closeModal}>
          <div
            className="signup-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="auth-modal-title"
            onMouseDown={(event) => event.stopPropagation()}
          >
            <div className="signup-modal__header">
              <h2 id="auth-modal-title">
                {isSignup ? "Create an account" : "Log in"}
              </h2>
              <button
                type="button"
                className="signup-modal__close"
                aria-label={`Close ${isSignup ? "signup" : "login"} modal`}
                onClick={closeModal}
              >
                &times;
              </button>
            </div>

            <form className="signup-modal__form" onSubmit={handleSubmit}>
              {isSignup && (
                <label>
                  Name
                  <input
                    type="text"
                    name="name"
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    autoComplete="name"
                    required
                  />
                </label>
              )}

              <label>
                Email
                <input
                  type="email"
                  name="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  autoComplete="email"
                  required
                />
              </label>

              <label>
                Password
                <input
                  type="password"
                  name="password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  autoComplete={isSignup ? "new-password" : "current-password"}
                  minLength={isSignup ? 8 : undefined}
                  required
                />
              </label>

              {error && (
                <p className="signup-modal__error" role="alert">
                  {error}
                </p>
              )}

              <button type="submit" disabled={isSubmitting}>
                {isSubmitting
                  ? isSignup
                    ? "Creating account..."
                    : "Logging in..."
                  : isSignup
                    ? "Create account"
                    : "Log in"}
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

export default Signup;
