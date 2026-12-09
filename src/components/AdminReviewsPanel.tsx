"use client";

import {useCallback, useEffect, useState, type FormEvent} from "react";
import {Eye, EyeOff, Lock, LogOut, Star, Trash2} from "lucide-react";
import type {Review} from "@/lib/reviews-store";

function formatDate(iso: string) {
  try {
    return new Intl.DateTimeFormat("en", {day: "numeric", month: "short", year: "numeric"}).format(new Date(iso));
  } catch {
    return iso;
  }
}

export function AdminReviewsPanel() {
  const [checking, setChecking] = useState(true);
  const [configured, setConfigured] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);

  const [password, setPassword] = useState("");
  const [authError, setAuthError] = useState<string | null>(null);
  const [loggingIn, setLoggingIn] = useState(false);

  const [reviews, setReviews] = useState<Review[]>([]);
  const [loadingReviews, setLoadingReviews] = useState(false);
  const [filter, setFilter] = useState<"all" | "visible" | "hidden">("all");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const loadAllReviews = useCallback(async () => {
    setLoadingReviews(true);
    try {
      const res = await fetch("/api/reviews?all=1", {cache: "no-store"});
      if (res.ok) {
        const data = await res.json();
        setReviews(Array.isArray(data.reviews) ? data.reviews : []);
      }
    } finally {
      setLoadingReviews(false);
    }
  }, []);

  useEffect(() => {
    fetch("/api/admin/auth", {cache: "no-store"})
      .then((res) => res.json())
      .then((data) => {
        setConfigured(Boolean(data.configured));
        setAuthenticated(Boolean(data.authenticated));
        if (data.authenticated) {
          loadAllReviews();
        }
      })
      .catch(() => {})
      .finally(() => setChecking(false));
  }, [loadAllReviews]);

  async function handleLogin(e: FormEvent) {
    e.preventDefault();
    setAuthError(null);
    setLoggingIn(true);
    try {
      const res = await fetch("/api/admin/auth", {
        method: "POST",
        headers: {"Content-Type": "application/json"},
        body: JSON.stringify({password}),
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.error ?? "Login failed.");
      } else {
        setPassword("");
        setAuthenticated(true);
        await loadAllReviews();
      }
    } catch {
      setAuthError("Network error while signing in.");
    } finally {
      setLoggingIn(false);
    }
  }

  async function handleLogout() {
    await fetch("/api/admin/auth", {method: "DELETE"});
    setAuthenticated(false);
    setReviews([]);
    setStatusMessage(null);
  }

  async function handleToggleVisibility(review: Review) {
    setBusyId(review.id);
    setStatusMessage(null);
    try {
      const nextVisible = !review.visible;
      const res = await fetch(`/api/reviews/${review.id}`, {
        method: "PATCH",
        headers: {"Content-Type": "application/json"},
        body: JSON.stringify({visible: nextVisible}),
      });
      if (res.ok) {
        setReviews((prev) =>
          prev.map((item) => (item.id === review.id ? {...item, visible: nextVisible} : item)),
        );
        setStatusMessage(nextVisible ? `Review from ${review.name} is now visible.` : `Review from ${review.name} is now hidden.`);
      }
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(review: Review) {
    setBusyId(review.id);
    setStatusMessage(null);
    try {
      const res = await fetch(`/api/reviews/${review.id}`, {method: "DELETE"});
      if (res.ok) {
        setReviews((prev) => prev.filter((item) => item.id !== review.id));
        setConfirmDeleteId(null);
        setStatusMessage(`Deleted review from ${review.name}.`);
      }
    } finally {
      setBusyId(null);
    }
  }

  if (checking) {
    return <p className="muted">Checking admin session...</p>;
  }

  if (!configured) {
    return (
      <div className="notice">
        <strong>Admin passcode not configured.</strong> Set <code>ADMIN_SECRET</code> in your <code>.env.local</code> file and restart the server.
      </div>
    );
  }

  if (!authenticated) {
    return (
      <form className="enquiry-form admin-login-card" onSubmit={handleLogin}>
        <div className="admin-login-head">
          <span className="trust-icon" aria-hidden="true"><Lock size={18} /></span>
          <div>
            <h2>Admin sign in</h2>
            <p className="muted">Enter the Nishu Travels admin passcode to hide, show, or delete guest reviews.</p>
          </div>
        </div>
        <div className="fields">
          <label className="wide">
            <span>Admin passcode</span>
            <input
              type="password"
              required
              autoComplete="current-password"
              placeholder="Enter admin passcode"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </label>
        </div>
        {authError && <p className="notice feedback-error" role="alert">{authError}</p>}
        <button type="submit" className="button button-dark" disabled={loggingIn}>
          {loggingIn ? "Signing in..." : "Sign In"}
        </button>
      </form>
    );
  }

  const visibleCount = reviews.filter((r) => r.visible).length;
  const hiddenCount = reviews.length - visibleCount;
  const filtered = reviews.filter((r) =>
    filter === "all" ? true : filter === "visible" ? r.visible : !r.visible,
  );

  return (
    <div className="admin-panel">
      <div className="admin-toolbar">
        <div className="filters" role="group" aria-label="Filter reviews">
          <button type="button" className="button button-outline" aria-pressed={filter === "all"} onClick={() => setFilter("all")}>
            All ({reviews.length})
          </button>
          <button type="button" className="button button-outline" aria-pressed={filter === "visible"} onClick={() => setFilter("visible")}>
            Visible ({visibleCount})
          </button>
          <button type="button" className="button button-outline" aria-pressed={filter === "hidden"} onClick={() => setFilter("hidden")}>
            Hidden ({hiddenCount})
          </button>
        </div>
        <button type="button" className="button button-outline" onClick={handleLogout}>
          <LogOut size={16} aria-hidden="true" />
          <span>Sign Out</span>
        </button>
      </div>

      {statusMessage && (
        <p className="notice" role="status">{statusMessage}</p>
      )}

      {loadingReviews ? (
        <p className="muted">Loading reviews...</p>
      ) : filtered.length === 0 ? (
        <div className="feedback-empty">
          <p>No reviews in this view yet.</p>
        </div>
      ) : (
        <div className="admin-review-list">
          {filtered.map((review) => {
            const isBusy = busyId === review.id;
            const confirming = confirmDeleteId === review.id;
            return (
              <article key={review.id} className={`admin-review-card ${review.visible ? "" : "is-hidden"}`}>
                <div className="admin-review-top">
                  <div>
                    <div className="admin-review-badges">
                      <span className={`admin-badge ${review.visible ? "is-visible" : "is-hidden"}`}>
                        {review.visible ? "Visible" : "Hidden"}
                      </span>
                      <span className="feedback-stars" aria-label={`${review.rating} out of 5 stars`}>
                        {[1, 2, 3, 4, 5].map((star) => (
                          <Star
                            key={star}
                            size={14}
                            fill={star <= review.rating ? "currentColor" : "none"}
                            className={star <= review.rating ? "is-filled" : "is-empty"}
                            aria-hidden="true"
                          />
                        ))}
                      </span>
                    </div>
                    <h3>{review.name}</h3>
                    <p className="muted admin-review-meta">
                      {[review.trip, formatDate(review.createdAt)].filter(Boolean).join(" · ")}
                    </p>
                  </div>

                  <div className="actions">
                    <button
                      type="button"
                      className="button button-outline"
                      disabled={isBusy}
                      onClick={() => handleToggleVisibility(review)}
                    >
                      {review.visible ? <EyeOff size={16} aria-hidden="true" /> : <Eye size={16} aria-hidden="true" />}
                      <span>{review.visible ? "Hide" : "Show"}</span>
                    </button>

                    {confirming ? (
                      <>
                        <button
                          type="button"
                          className="button button-danger"
                          disabled={isBusy}
                          onClick={() => handleDelete(review)}
                        >
                          Confirm Delete
                        </button>
                        <button
                          type="button"
                          className="button button-outline"
                          disabled={isBusy}
                          onClick={() => setConfirmDeleteId(null)}
                        >
                          Cancel
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        className="button button-danger-outline"
                        disabled={isBusy}
                        onClick={() => setConfirmDeleteId(review.id)}
                      >
                        <Trash2 size={16} aria-hidden="true" />
                        <span>Delete</span>
                      </button>
                    )}
                  </div>
                </div>

                <p className="admin-review-message">“{review.message}”</p>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
