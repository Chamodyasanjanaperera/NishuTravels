"use client";

import {useEffect, useState, type FormEvent} from "react";
import {MessageSquarePlus, Quote, Star} from "lucide-react";
import {useCopy} from "@/i18n/copy";
import {SectionHeading} from "./SectionHeading";
import {Reveal} from "./TravelMotion";
import type {Review} from "@/lib/reviews-store";

function formatDate(iso: string) {
  try {
    return new Intl.DateTimeFormat("en", {month: "short", year: "numeric"}).format(new Date(iso));
  } catch {
    return "";
  }
}

export function Testimonials() {
  const copy = useCopy();
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [formOpen, setFormOpen] = useState(false);

  const [name, setName] = useState("");
  const [trip, setTrip] = useState("");
  const [rating, setRating] = useState(5);
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    let active = true;
    fetch("/api/reviews", {cache: "no-store"})
      .then((res) => (res.ok ? res.json() : {reviews: []}))
      .then((data) => {
        if (active && Array.isArray(data.reviews)) {
          setReviews(data.reviews);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(false);
    setSubmitting(true);

    try {
      const res = await fetch("/api/reviews", {
        method: "POST",
        headers: {"Content-Type": "application/json"},
        body: JSON.stringify({name, trip, rating, message}),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Could not submit your feedback. Please try again.");
      } else if (data.review) {
        setReviews((prev) => [data.review, ...prev]);
        setName("");
        setTrip("");
        setRating(5);
        setMessage("");
        setSuccess(true);
        setFormOpen(false);
      }
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section id="feedback" className="section feedback-section" aria-label={copy("Guest feedback")}>
      <div className="wrap">
        <Reveal className="section-top">
          <SectionHeading
            eyebrow={copy("Guest feedback")}
            title={copy("Stories from the road")}
          >
            {copy("Real words from travelers who explored Sri Lanka with Nishaka and Nishu Travels.")}
          </SectionHeading>
          <button
            type="button"
            className="button button-dark"
            aria-expanded={formOpen}
            onClick={() => {
              setFormOpen((v) => !v);
              setSuccess(false);
              setError(null);
            }}
          >
            <MessageSquarePlus size={17} aria-hidden="true" />
            <span>{formOpen ? copy("Close Form") : copy("Leave Feedback")}</span>
          </button>
        </Reveal>

        {success && (
          <p className="notice" role="status">
            {copy("Thank you for sharing your review! Your feedback is now live below.")}
          </p>
        )}

        {formOpen && (
          <form className="enquiry-form feedback-form" onSubmit={handleSubmit}>
            <div className="fields">
              <label>
                <span>{copy("Your name")}</span>
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={80}
                  placeholder={copy("e.g. Sarah & Tom")}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </label>

              <label>
                <span>{copy("Your trip or country (optional)")}</span>
                <input
                  type="text"
                  maxLength={120}
                  placeholder={copy("e.g. 7-day Kandy, Ella & Mirissa · UK")}
                  value={trip}
                  onChange={(e) => setTrip(e.target.value)}
                />
              </label>

              <div className="wide feedback-rating-field">
                <span className="feedback-rating-label">{copy("Rating")}</span>
                <div className="star-picker" role="radiogroup" aria-label={copy("Rating")}>
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      role="radio"
                      aria-checked={rating === star}
                      aria-label={`${star} ${star === 1 ? "star" : "stars"}`}
                      className={`star-btn ${star <= rating ? "is-filled" : ""}`}
                      onClick={() => setRating(star)}
                    >
                      <Star size={22} fill={star <= rating ? "currentColor" : "none"} aria-hidden="true" />
                    </button>
                  ))}
                  <span className="star-picker-value">{rating} / 5</span>
                </div>
              </div>

              <label className="wide">
                <span>{copy("Your review")}</span>
                <textarea
                  rows={4}
                  required
                  minLength={10}
                  maxLength={1000}
                  placeholder={copy("How was your journey, vehicle comfort, and experience with Nishaka?")}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                />
              </label>
            </div>

            {error && <p className="notice feedback-error" role="alert">{error}</p>}

            <div className="actions">
              <button type="submit" className="button button-dark" disabled={submitting}>
                {submitting ? copy("Publishing...") : copy("Publish Review")}
              </button>
              <button type="button" className="button button-outline" onClick={() => setFormOpen(false)}>
                {copy("Cancel")}
              </button>
            </div>
          </form>
        )}

        {loading ? (
          <p className="muted">{copy("Loading guest feedback...")}</p>
        ) : reviews.length === 0 ? (
          <div className="feedback-empty">
            <Quote size={26} aria-hidden="true" />
            <p>{copy("Travelled with Nishu Travels? Be the first to share your Sri Lanka experience.")}</p>
            {!formOpen && (
              <button type="button" className="button button-outline" onClick={() => setFormOpen(true)}>
                {copy("Write the First Review")}
              </button>
            )}
          </div>
        ) : (
          <div className={`feedback-grid ${reviews.length === 1 ? "feedback-grid-1" : reviews.length === 2 ? "feedback-grid-2" : ""}`}>
            {reviews.map((review, index) => (
              <Reveal key={review.id} delay={Math.min(index * 0.06, 0.24)} className="feedback-card-wrap">
                <figure className="feedback-card">
                  <div className="feedback-stars" aria-label={`${review.rating} out of 5 stars`}>
                    {[1, 2, 3, 4, 5].map((star) => (
                      <Star
                        key={star}
                        size={15}
                        fill={star <= review.rating ? "currentColor" : "none"}
                        className={star <= review.rating ? "is-filled" : "is-empty"}
                        aria-hidden="true"
                      />
                    ))}
                  </div>
                  <blockquote>“{review.message}”</blockquote>
                  <figcaption>
                    <strong>{review.name}</strong>
                    <span>
                      {[review.trip, formatDate(review.createdAt)].filter(Boolean).join(" · ")}
                    </span>
                  </figcaption>
                </figure>
              </Reveal>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
