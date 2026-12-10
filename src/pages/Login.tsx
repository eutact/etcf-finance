import { InlineHelp } from "../components/Help";
import { useState } from "react";
import { Navigate } from "react-router-dom";
import {
  ArrowRight,
  ShieldCheck,
  Users,
  Wallet,
  LockKeyhole,
} from "lucide-react";
import { useAuth, mode } from "../app/context";
import { configurationError } from "../app/config";
import type { Role } from "../domain/models";
import { Button, ErrorNotice } from "../components/ui";
export function Login() {
  const { user, login, error, loading } = useAuth(),
    [busy, setBusy] = useState(false);
  if (user) return <Navigate to="/dashboard" replace />;
  const enter = async (role?: Role) => {
    setBusy(true);
    try {
      await login(role);
    } catch {
      /* Auth provider displays the error. */
    } finally {
      setBusy(false);
    }
  };
  return (
    <main id="main-content" className="login-page">
      <section className="login-story">
        <div className="login-brand">
          <img src="/brand/etcf-logo.png" alt="ETCF logo" />
          <span>
            Edmonton Tamil
            <br />
            Catholic Family
          </span>
        </div>
        <p className="eyebrow">Faithful stewardship</p>
        <h1>
          More clarity.
          <br />
          More care.
          <br />
          <span>For our community.</span>
        </h1>
        <p>
          A considered space for managing collections, caring for records and
          keeping every month accountable.
        </p>
        <div className="login-footnote">
          <LockKeyhole size={16} />
          An internal workspace for authorized ETCF volunteers.
        </div>
      </section>
      <section className="login-form">
        <div className="login-box">
          <span className="login-mark">
            <Wallet size={25} />
          </span>
          <p className="eyebrow">ETCF Finance</p>
          <h2>{mode === "demo" ? "Explore the workspace" : "Welcome back"}</h2>
          <p>
            {mode === "demo"
              ? "Choose a role to try the local demonstration. All families, finances and accounts are fictional."
              : "Sign in with your activated ETCF Google Workspace account."}
          </p>
          <InlineHelp
            help={mode === "demo" ? "demo-mode" : "sign-in"}
            label={
              mode === "demo"
                ? "Help with the local demo"
                : "Need help signing in?"
            }
          />
          {error && <ErrorNotice message={error} />}
          <div className="login-options">
            {mode === "demo" ? (
              (
                [
                  {
                    role: "manager",
                    title: "Finance coordinator",
                    label: "Manager",
                    icon: Wallet,
                    description:
                      "Record collections, manage expenses and reconcile Masses.",
                  },
                  {
                    role: "viewer",
                    title: "Committee member",
                    label: "Viewer",
                    icon: Users,
                    description:
                      "Review finances and export reports. No editing.",
                  },
                  {
                    role: "admin",
                    title: "Administrator",
                    label: "Admin",
                    icon: ShieldCheck,
                    description:
                      "Manage access, rates and the complete finance workspace.",
                  },
                ] as const
              ).map((option) => (
                <button
                  className="login-role"
                  disabled={busy || loading}
                  key={option.role}
                  onClick={() => enter(option.role)}
                >
                  <option.icon size={23} />
                  <span>
                    <strong>
                      {option.title}
                      <small>{option.label}</small>
                    </strong>
                    <span>{option.description}</span>
                  </span>
                  <ArrowRight size={18} />
                </button>
              ))
            ) : (
              <Button
                className="wide"
                disabled={busy || loading || !!configurationError}
                onClick={() => enter()}
              >
                Continue with Google <ArrowRight size={18} />
              </Button>
            )}
          </div>
          <div className="login-security">
            <ShieldCheck size={17} />
            <p>
              {mode === "demo"
                ? "Local demo only. Data stays in this browser; it is not suitable for real financial records."
                : "No public registration. Both an ETCF-domain email and an active Finance authorization are required."}
            </p>
          </div>
        </div>
      </section>
    </main>
  );
}
