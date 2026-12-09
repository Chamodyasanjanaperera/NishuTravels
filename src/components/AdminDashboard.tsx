"use client";

import {useCallback, useEffect, useState, type FormEvent} from "react";
import Image from "next/image";
import {Link} from "@/i18n/navigation";
import {
  Briefcase,
  Database,
  ExternalLink,
  Eye,
  EyeOff,
  Image as ImageIcon,
  Inbox,
  Lock,
  LogOut,
  MessageSquare,
  Pencil,
  Plus,
  Star,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import {photos} from "@/data/photos";
import type {Tour} from "@/data/tours";
import type {Review} from "@/lib/reviews-store";
import {GALLERY_CATEGORIES, type GalleryCategory, type GalleryPhoto} from "@/lib/gallery-types";
import {ENQUIRY_STATUSES, type Enquiry, type EnquiryStatus} from "@/lib/enquiries-types";

const PHOTO_OPTIONS = [
  {label: "Sigiriya Sunrise (Hero)", src: photos.hero.src},
  {label: "Sigiriya Water Gardens (Cultural)", src: photos.cultural.src},
  {label: "Ella & Nine Arches Bridge", src: photos.ella.src},
  {label: "Galle Lighthouse (Southern Coast)", src: photos.coast.src},
  {label: "Mirissa Beach Aerial", src: photos.mirissa.src},
  {label: "Yala Leopard", src: photos.yala.src},
  {label: "Udawalawe Elephants (Safari)", src: photos.safari.src},
];

type PackageFormState = {
  title: string;
  duration: string;
  theme: string;
  destinationsText: string;
  description: string;
  photoSrc: string;
  highlightsText: string;
  itinerary: {title: string; detail: string}[];
  faqQuestion: string;
  faqAnswer: string;
};

const EMPTY_FORM: PackageFormState = {
  title: "",
  duration: "3 days",
  theme: "Private Sri Lanka tour",
  destinationsText: "",
  description: "",
  photoSrc: photos.ella.src,
  highlightsText: "",
  itinerary: [{title: "Day 1", detail: ""}],
  faqQuestion: "",
  faqAnswer: "",
};

function tourToForm(tour: Tour): PackageFormState {
  return {
    title: tour.title,
    duration: tour.duration,
    theme: tour.theme,
    destinationsText: tour.destinations.join(", "),
    description: tour.description,
    photoSrc: tour.photo.src,
    highlightsText: tour.highlights.join("\n"),
    itinerary: tour.itinerary.length ? tour.itinerary.map((i) => ({...i})) : [{title: "Day 1", detail: ""}],
    faqQuestion: tour.faq.question,
    faqAnswer: tour.faq.answer,
  };
}

function formatDate(iso: string) {
  try {
    return new Intl.DateTimeFormat("en", {day: "numeric", month: "short", year: "numeric"}).format(new Date(iso));
  } catch {
    return iso;
  }
}

export function AdminDashboard({defaultTab = "tours"}: {defaultTab?: "tours" | "reviews" | "gallery" | "enquiries"}) {
  const [checking, setChecking] = useState(true);
  const [configured, setConfigured] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);
  const [storageMode, setStorageMode] = useState<"supabase" | "local">("local");
  const [tab, setTab] = useState<"tours" | "reviews" | "gallery" | "enquiries">(defaultTab);

  // Auth form
  const [password, setPassword] = useState("");
  const [authError, setAuthError] = useState<string | null>(null);
  const [loggingIn, setLoggingIn] = useState(false);

  // Tours state
  const [tours, setTours] = useState<Tour[]>([]);
  const [loadingTours, setLoadingTours] = useState(false);
  const [editingSlug, setEditingSlug] = useState<string | "new" | null>(null);
  const [form, setForm] = useState<PackageFormState>(EMPTY_FORM);
  const [savingTour, setSavingTour] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [tourError, setTourError] = useState<string | null>(null);
  const [tourStatus, setTourStatus] = useState<string | null>(null);
  const [confirmDeleteSlug, setConfirmDeleteSlug] = useState<string | null>(null);
  const [busySlug, setBusySlug] = useState<string | null>(null);

  // Reviews state
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loadingReviews, setLoadingReviews] = useState(false);
  const [reviewFilter, setReviewFilter] = useState<"all" | "visible" | "hidden">("all");
  const [busyReviewId, setBusyReviewId] = useState<string | null>(null);
  const [confirmDeleteReviewId, setConfirmDeleteReviewId] = useState<string | null>(null);
  const [reviewStatus, setReviewStatus] = useState<string | null>(null);

  // Gallery state
  const [gallery, setGallery] = useState<GalleryPhoto[]>([]);
  const [loadingGallery, setLoadingGallery] = useState(false);
  const [galleryFilter, setGalleryFilter] = useState<"All" | GalleryCategory>("All");
  const [addingGallery, setAddingGallery] = useState(false);
  const [gTitle, setGTitle] = useState("");
  const [gCategory, setGCategory] = useState<GalleryCategory>("Happy Guests");
  const [gLocation, setGLocation] = useState("");
  const [gSrc, setGSrc] = useState("");
  const [uploadingGalleryPhoto, setUploadingGalleryPhoto] = useState(false);
  const [savingGallery, setSavingGallery] = useState(false);
  const [galleryError, setGalleryError] = useState<string | null>(null);
  const [galleryStatus, setGalleryStatus] = useState<string | null>(null);
  const [busyGalleryId, setBusyGalleryId] = useState<string | null>(null);
  const [confirmDeleteGalleryId, setConfirmDeleteGalleryId] = useState<string | null>(null);

  // Enquiries state
  const [enquiries, setEnquiries] = useState<Enquiry[]>([]);
  const [loadingEnquiries, setLoadingEnquiries] = useState(false);
  const [enquiryFilter, setEnquiryFilter] = useState<"all" | EnquiryStatus>("all");
  const [busyEnquiryId, setBusyEnquiryId] = useState<string | null>(null);
  const [confirmDeleteEnquiryId, setConfirmDeleteEnquiryId] = useState<string | null>(null);
  const [enquiryStatusMsg, setEnquiryStatusMsg] = useState<string | null>(null);

  const loadAllData = useCallback(async () => {
    setLoadingTours(true);
    setLoadingReviews(true);
    setLoadingGallery(true);
    setLoadingEnquiries(true);
    try {
      const [toursRes, reviewsRes, galleryRes, enquiriesRes] = await Promise.all([
        fetch("/api/tours", {cache: "no-store"}),
        fetch("/api/reviews?all=1", {cache: "no-store"}),
        fetch("/api/gallery", {cache: "no-store"}),
        fetch("/api/enquiries", {cache: "no-store"}),
      ]);
      if (toursRes.ok) {
        const tData = await toursRes.json();
        setTours(Array.isArray(tData.tours) ? tData.tours : []);
      }
      if (reviewsRes.ok) {
        const rData = await reviewsRes.json();
        setReviews(Array.isArray(rData.reviews) ? rData.reviews : []);
      }
      if (galleryRes.ok) {
        const gData = await galleryRes.json();
        setGallery(Array.isArray(gData.photos) ? gData.photos : []);
      }
      if (enquiriesRes.ok) {
        const eData = await enquiriesRes.json();
        setEnquiries(Array.isArray(eData.enquiries) ? eData.enquiries : []);
      }
    } finally {
      setLoadingTours(false);
      setLoadingReviews(false);
      setLoadingGallery(false);
      setLoadingEnquiries(false);
    }
  }, []);

  useEffect(() => {
    fetch("/api/admin/auth", {cache: "no-store"})
      .then((res) => res.json())
      .then((data) => {
        setConfigured(Boolean(data.configured));
        setAuthenticated(Boolean(data.authenticated));
        if (data.storage === "supabase" || data.storage === "local") {
          setStorageMode(data.storage);
        }
        if (data.authenticated) {
          loadAllData();
        }
      })
      .catch(() => {})
      .finally(() => setChecking(false));
  }, [loadAllData]);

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
        await loadAllData();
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
    setTours([]);
    setReviews([]);
    setGallery([]);
    setEnquiries([]);
    setEditingSlug(null);
    setAddingGallery(false);
  }

  function startNewPackage() {
    setForm(EMPTY_FORM);
    setEditingSlug("new");
    setTourError(null);
    setTourStatus(null);
  }

  function startEditPackage(tour: Tour) {
    setForm(tourToForm(tour));
    setEditingSlug(tour.slug);
    setTourError(null);
    setTourStatus(null);
  }

  async function handlePhotoUpload(file: File | undefined) {
    if (!file) return;
    setTourError(null);
    setUploadingPhoto(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/upload", {method: "POST", body: fd});
      const data = await res.json();
      if (!res.ok) {
        setTourError(data.error ?? "Photo upload failed.");
      } else if (data.url) {
        setForm((f) => ({...f, photoSrc: data.url}));
      }
    } catch {
      setTourError("Network error while uploading photo.");
    } finally {
      setUploadingPhoto(false);
    }
  }

  async function handleSavePackage(e: FormEvent) {
    e.preventDefault();
    setTourError(null);
    setTourStatus(null);
    setSavingTour(true);

    const payload = {
      title: form.title,
      duration: form.duration,
      theme: form.theme,
      destinations: form.destinationsText.split(",").map((s) => s.trim()).filter(Boolean),
      description: form.description,
      photoSrc: form.photoSrc,
      highlights: form.highlightsText.split("\n").map((s) => s.trim()).filter(Boolean),
      itinerary: form.itinerary,
      faqQuestion: form.faqQuestion,
      faqAnswer: form.faqAnswer,
    };

    try {
      const isNew = editingSlug === "new";
      const url = isNew ? "/api/tours" : `/api/tours/${encodeURIComponent(editingSlug!)}`;
      const method = isNew ? "POST" : "PATCH";
      const res = await fetch(url, {
        method,
        headers: {"Content-Type": "application/json"},
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setTourError(data.error ?? "Could not save package.");
      } else if (data.tour) {
        if (isNew) {
          setTours((prev) => [...prev, data.tour]);
          setTourStatus(`Added "${data.tour.title}". It is now live on the site.`);
        } else {
          setTours((prev) => prev.map((t) => (t.slug === editingSlug ? data.tour : t)));
          setTourStatus(`Updated "${data.tour.title}". Changes are live.`);
        }
        setEditingSlug(null);
      }
    } catch {
      setTourError("Network error while saving package.");
    } finally {
      setSavingTour(false);
    }
  }

  async function handleDeletePackage(tour: Tour) {
    setBusySlug(tour.slug);
    setTourStatus(null);
    try {
      const res = await fetch(`/api/tours/${encodeURIComponent(tour.slug)}`, {method: "DELETE"});
      if (res.ok) {
        setTours((prev) => prev.filter((t) => t.slug !== tour.slug));
        setConfirmDeleteSlug(null);
        if (editingSlug === tour.slug) setEditingSlug(null);
        setTourStatus(`Deleted "${tour.title}".`);
      }
    } finally {
      setBusySlug(null);
    }
  }

  async function handleToggleReview(review: Review) {
    setBusyReviewId(review.id);
    setReviewStatus(null);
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
        setReviewStatus(nextVisible ? `Review from ${review.name} is now visible.` : `Review from ${review.name} is now hidden.`);
      }
    } finally {
      setBusyReviewId(null);
    }
  }

  async function handleDeleteReview(review: Review) {
    setBusyReviewId(review.id);
    setReviewStatus(null);
    try {
      const res = await fetch(`/api/reviews/${review.id}`, {method: "DELETE"});
      if (res.ok) {
        setReviews((prev) => prev.filter((item) => item.id !== review.id));
        setConfirmDeleteReviewId(null);
        setReviewStatus(`Deleted review from ${review.name}.`);
      }
    } finally {
      setBusyReviewId(null);
    }
  }

  async function handleGalleryFileUpload(file: File | undefined) {
    if (!file) return;
    setGalleryError(null);
    setUploadingGalleryPhoto(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/upload", {method: "POST", body: fd});
      const data = await res.json();
      if (!res.ok) {
        setGalleryError(data.error ?? "Photo upload failed.");
      } else if (data.url) {
        setGSrc(data.url);
      }
    } catch {
      setGalleryError("Network error while uploading photo.");
    } finally {
      setUploadingGalleryPhoto(false);
    }
  }

  async function handleAddGalleryPhoto(e: FormEvent) {
    e.preventDefault();
    setGalleryError(null);
    setGalleryStatus(null);
    setSavingGallery(true);
    try {
      const res = await fetch("/api/gallery", {
        method: "POST",
        headers: {"Content-Type": "application/json"},
        body: JSON.stringify({
          title: gTitle,
          category: gCategory,
          location: gLocation,
          src: gSrc,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setGalleryError(data.error ?? "Could not add photo.");
      } else if (data.photo) {
        setGallery((prev) => [data.photo, ...prev]);
        setGTitle("");
        setGLocation("");
        setGSrc("");
        setAddingGallery(false);
        setGalleryStatus(`Added "${data.photo.title}" to ${data.photo.category}.`);
      }
    } catch {
      setGalleryError("Network error while saving photo.");
    } finally {
      setSavingGallery(false);
    }
  }

  async function handleDeleteGalleryPhoto(photo: GalleryPhoto) {
    setBusyGalleryId(photo.id);
    setGalleryStatus(null);
    try {
      const res = await fetch(`/api/gallery/${encodeURIComponent(photo.id)}`, {method: "DELETE"});
      if (res.ok) {
        setGallery((prev) => prev.filter((item) => item.id !== photo.id));
        setConfirmDeleteGalleryId(null);
        setGalleryStatus(`Deleted "${photo.title}" from the gallery.`);
      }
    } finally {
      setBusyGalleryId(null);
    }
  }

  async function handleUpdateEnquiryStatus(enquiry: Enquiry, status: EnquiryStatus) {
    setBusyEnquiryId(enquiry.id);
    setEnquiryStatusMsg(null);
    try {
      const res = await fetch(`/api/enquiries/${encodeURIComponent(enquiry.id)}`, {
        method: "PATCH",
        headers: {"Content-Type": "application/json"},
        body: JSON.stringify({status}),
      });
      if (res.ok) {
        setEnquiries((prev) =>
          prev.map((item) => (item.id === enquiry.id ? {...item, status} : item)),
        );
        setEnquiryStatusMsg(`Marked enquiry from ${enquiry.name} as ${status}.`);
      }
    } finally {
      setBusyEnquiryId(null);
    }
  }

  async function handleDeleteEnquiry(enquiry: Enquiry) {
    setBusyEnquiryId(enquiry.id);
    setEnquiryStatusMsg(null);
    try {
      const res = await fetch(`/api/enquiries/${encodeURIComponent(enquiry.id)}`, {method: "DELETE"});
      if (res.ok) {
        setEnquiries((prev) => prev.filter((item) => item.id !== enquiry.id));
        setConfirmDeleteEnquiryId(null);
        setEnquiryStatusMsg(`Deleted enquiry from ${enquiry.name}.`);
      }
    } finally {
      setBusyEnquiryId(null);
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
            <p className="muted">Sign in with the Nishu Travels passcode to manage tour packages and guest reviews.</p>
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
  const filteredReviews = reviews.filter((r) =>
    reviewFilter === "all" ? true : reviewFilter === "visible" ? r.visible : !r.visible,
  );

  return (
    <div className="admin-panel">
      {/* Top workspace tabs & sign out */}
      <div className="admin-toolbar">
        <div className="filters" role="tablist" aria-label="Admin sections">
          <button
            type="button"
            role="tab"
            aria-selected={tab === "tours"}
            aria-pressed={tab === "tours"}
            className="button button-outline"
            onClick={() => setTab("tours")}
          >
            <Briefcase size={16} aria-hidden="true" />
            <span>Tour Packages ({tours.length})</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === "reviews"}
            aria-pressed={tab === "reviews"}
            className="button button-outline"
            onClick={() => setTab("reviews")}
          >
            <MessageSquare size={16} aria-hidden="true" />
            <span>Guest Reviews ({reviews.length})</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === "gallery"}
            aria-pressed={tab === "gallery"}
            className="button button-outline"
            onClick={() => setTab("gallery")}
          >
            <ImageIcon size={16} aria-hidden="true" />
            <span>Gallery ({gallery.length})</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === "enquiries"}
            aria-pressed={tab === "enquiries"}
            className="button button-outline"
            onClick={() => setTab("enquiries")}
          >
            <Inbox size={16} aria-hidden="true" />
            <span>Enquiries ({enquiries.length})</span>
          </button>
        </div>
        <div className="admin-toolbar-right">
          <span className={`admin-storage-pill ${storageMode === "supabase" ? "is-supabase" : ""}`}>
            <Database size={14} aria-hidden="true" />
            <span>{storageMode === "supabase" ? "Supabase Connected" : "Local Storage"}</span>
          </span>
          <button type="button" className="button button-outline" onClick={handleLogout}>
            <LogOut size={16} aria-hidden="true" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>

      {/* ================================================================= */}
      {/* TAB 1: TOUR PACKAGES                                              */}
      {/* ================================================================= */}
      {tab === "tours" && (
        <div className="admin-section">
          <div className="admin-section-head">
            <div>
              <h2>Tour packages</h2>
              <p className="muted">Changes update immediately on the homepage showcase, Tours page, and package detail pages.</p>
            </div>
            {editingSlug === null && (
              <button type="button" className="button button-dark" onClick={startNewPackage}>
                <Plus size={17} aria-hidden="true" />
                <span>Add Package</span>
              </button>
            )}
          </div>

          {tourStatus && <p className="notice" role="status">{tourStatus}</p>}

          {editingSlug !== null && (
            <form className="enquiry-form admin-package-form" onSubmit={handleSavePackage}>
              <div className="admin-form-head">
                <h3>{editingSlug === "new" ? "Add new tour package" : "Edit tour package"}</h3>
                <button type="button" className="button button-outline" onClick={() => setEditingSlug(null)}>
                  <X size={16} aria-hidden="true" />
                  <span>Cancel</span>
                </button>
              </div>

              <div className="fields">
                <label className="wide">
                  <span>Package title</span>
                  <input
                    type="text"
                    required
                    minLength={3}
                    maxLength={120}
                    placeholder="e.g. Kandy, Ella & South Coast 5-Day Tour"
                    value={form.title}
                    onChange={(e) => setForm((f) => ({...f, title: e.target.value}))}
                  />
                </label>

                <label>
                  <span>Duration</span>
                  <input
                    type="text"
                    required
                    maxLength={40}
                    placeholder="e.g. 4 days"
                    value={form.duration}
                    onChange={(e) => setForm((f) => ({...f, duration: e.target.value}))}
                  />
                </label>

                <label>
                  <span>Theme / Category</span>
                  <input
                    type="text"
                    maxLength={80}
                    placeholder="e.g. Culture, hills & coast"
                    value={form.theme}
                    onChange={(e) => setForm((f) => ({...f, theme: e.target.value}))}
                  />
                </label>

                <label>
                  <span>Destinations (comma-separated)</span>
                  <input
                    type="text"
                    placeholder="e.g. Sigiriya, Kandy, Ella, Mirissa"
                    value={form.destinationsText}
                    onChange={(e) => setForm((f) => ({...f, destinationsText: e.target.value}))}
                  />
                </label>

                <label>
                  <span>Cover photo preset</span>
                  <select
                    value={PHOTO_OPTIONS.some((o) => o.src === form.photoSrc) ? form.photoSrc : "custom"}
                    onChange={(e) => {
                      if (e.target.value !== "custom") {
                        setForm((f) => ({...f, photoSrc: e.target.value}));
                      }
                    }}
                  >
                    {PHOTO_OPTIONS.map((opt) => (
                      <option key={opt.src} value={opt.src}>{opt.label}</option>
                    ))}
                    <option value="custom">Custom URL / Uploaded photo</option>
                  </select>
                </label>

                <div className="wide admin-photo-field">
                  <div className="admin-photo-inputs">
                    <label>
                      <span>Image URL (paste https://... or upload below)</span>
                      <input
                        type="text"
                        placeholder="https://... or /images/destinations/ella.jpg"
                        value={form.photoSrc}
                        onChange={(e) => setForm((f) => ({...f, photoSrc: e.target.value}))}
                      />
                    </label>
                    <label className="button button-outline admin-upload-btn">
                      <Upload size={16} aria-hidden="true" />
                      <span>{uploadingPhoto ? "Uploading..." : "Upload Photo"}</span>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp,image/avif"
                        disabled={uploadingPhoto}
                        onChange={(e) => {
                          handlePhotoUpload(e.target.files?.[0]);
                          e.target.value = "";
                        }}
                      />
                    </label>
                  </div>
                  {form.photoSrc && (form.photoSrc.startsWith("/") || /^https?:\/\//i.test(form.photoSrc)) && (
                    <div className="admin-photo-preview">
                      <img src={form.photoSrc} alt="Cover preview" />
                    </div>
                  )}
                </div>

                <label className="wide">
                  <span>Short description</span>
                  <textarea
                    rows={3}
                    required
                    minLength={10}
                    maxLength={600}
                    placeholder="Describe the route, highlights, and who this package suits best..."
                    value={form.description}
                    onChange={(e) => setForm((f) => ({...f, description: e.target.value}))}
                  />
                </label>

                <label className="wide">
                  <span>Highlights (one per line)</span>
                  <textarea
                    rows={3}
                    placeholder={"Sigiriya rock fortress\nScenic hill-country tea estates\nSunset at Galle Fort"}
                    value={form.highlightsText}
                    onChange={(e) => setForm((f) => ({...f, highlightsText: e.target.value}))}
                  />
                </label>

                <div className="wide admin-itinerary-editor">
                  <div className="admin-itinerary-head">
                    <span>Day-by-day itinerary</span>
                    <button
                      type="button"
                      className="button button-outline"
                      onClick={() =>
                        setForm((f) => ({
                          ...f,
                          itinerary: [...f.itinerary, {title: `Day ${f.itinerary.length + 1}`, detail: ""}],
                        }))
                      }
                    >
                      <Plus size={15} aria-hidden="true" />
                      <span>Add Day / Stop</span>
                    </button>
                  </div>
                  {form.itinerary.map((stop, idx) => (
                    <div key={idx} className="admin-itinerary-row">
                      <input
                        type="text"
                        placeholder={`Day ${idx + 1} · Location`}
                        value={stop.title}
                        onChange={(e) =>
                          setForm((f) => ({
                            ...f,
                            itinerary: f.itinerary.map((item, i) => (i === idx ? {...item, title: e.target.value} : item)),
                          }))
                        }
                      />
                      <textarea
                        rows={2}
                        placeholder="Details for this day..."
                        value={stop.detail}
                        onChange={(e) =>
                          setForm((f) => ({
                            ...f,
                            itinerary: f.itinerary.map((item, i) => (i === idx ? {...item, detail: e.target.value} : item)),
                          }))
                        }
                      />
                      {form.itinerary.length > 1 && (
                        <button
                          type="button"
                          className="button button-danger-outline"
                          aria-label={`Remove day ${idx + 1}`}
                          onClick={() =>
                            setForm((f) => ({
                              ...f,
                              itinerary: f.itinerary.filter((_, i) => i !== idx),
                            }))
                          }
                        >
                          <Trash2 size={15} aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>

                <label>
                  <span>FAQ question (optional)</span>
                  <input
                    type="text"
                    maxLength={200}
                    placeholder="e.g. Can we adjust the start time or stops?"
                    value={form.faqQuestion}
                    onChange={(e) => setForm((f) => ({...f, faqQuestion: e.target.value}))}
                  />
                </label>

                <label>
                  <span>FAQ answer (optional)</span>
                  <input
                    type="text"
                    maxLength={500}
                    placeholder="e.g. Yes, every route is tailored around your group."
                    value={form.faqAnswer}
                    onChange={(e) => setForm((f) => ({...f, faqAnswer: e.target.value}))}
                  />
                </label>
              </div>

              {tourError && <p className="notice feedback-error" role="alert">{tourError}</p>}

              <div className="actions">
                <button type="submit" className="button button-dark" disabled={savingTour}>
                  {savingTour ? "Saving..." : editingSlug === "new" ? "Create Package" : "Save Changes"}
                </button>
                <button type="button" className="button button-outline" onClick={() => setEditingSlug(null)}>
                  Cancel
                </button>
              </div>
            </form>
          )}

          {loadingTours ? (
            <p className="muted">Loading packages...</p>
          ) : tours.length === 0 ? (
            <div className="feedback-empty">
              <p>No tour packages yet. Click “Add Package” to create your first route.</p>
            </div>
          ) : (
            <div className="admin-review-list">
              {tours.map((tour) => {
                const isBusy = busySlug === tour.slug;
                const confirming = confirmDeleteSlug === tour.slug;
                return (
                  <article key={tour.slug} className="admin-package-card">
                    <div className="admin-package-thumb">
                      <Image src={tour.photo.src} alt={tour.photo.alt} fill sizes="160px" />
                    </div>
                    <div className="admin-package-body">
                      <div className="admin-review-top">
                        <div>
                          <div className="admin-review-badges">
                            <span className="admin-badge is-visible">{tour.duration}</span>
                            <span className="muted admin-review-meta">{tour.theme}</span>
                          </div>
                          <h3>{tour.title}</h3>
                          <p className="muted admin-review-meta">{tour.destinations.join(" · ")}</p>
                        </div>

                        <div className="actions">
                          <Link
                            href={`/tours/${tour.slug}`}
                            className="button button-outline"
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            <ExternalLink size={15} aria-hidden="true" />
                            <span>View</span>
                          </Link>
                          <button
                            type="button"
                            className="button button-outline"
                            disabled={isBusy}
                            onClick={() => startEditPackage(tour)}
                          >
                            <Pencil size={15} aria-hidden="true" />
                            <span>Edit</span>
                          </button>

                          {confirming ? (
                            <>
                              <button
                                type="button"
                                className="button button-danger"
                                disabled={isBusy}
                                onClick={() => handleDeletePackage(tour)}
                              >
                                Confirm Delete
                              </button>
                              <button
                                type="button"
                                className="button button-outline"
                                disabled={isBusy}
                                onClick={() => setConfirmDeleteSlug(null)}
                              >
                                Cancel
                              </button>
                            </>
                          ) : (
                            <button
                              type="button"
                              className="button button-danger-outline"
                              disabled={isBusy}
                              onClick={() => setConfirmDeleteSlug(tour.slug)}
                            >
                              <Trash2 size={15} aria-hidden="true" />
                              <span>Delete</span>
                            </button>
                          )}
                        </div>
                      </div>
                      <p className="admin-review-message">{tour.description}</p>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ================================================================= */}
      {/* TAB 2: GUEST REVIEWS                                              */}
      {/* ================================================================= */}
      {tab === "reviews" && (
        <div className="admin-section">
          <div className="admin-toolbar">
            <div className="filters" role="group" aria-label="Filter reviews">
              <button type="button" className="button button-outline" aria-pressed={reviewFilter === "all"} onClick={() => setReviewFilter("all")}>
                All ({reviews.length})
              </button>
              <button type="button" className="button button-outline" aria-pressed={reviewFilter === "visible"} onClick={() => setReviewFilter("visible")}>
                Visible ({visibleCount})
              </button>
              <button type="button" className="button button-outline" aria-pressed={reviewFilter === "hidden"} onClick={() => setReviewFilter("hidden")}>
                Hidden ({hiddenCount})
              </button>
            </div>
          </div>

          {reviewStatus && <p className="notice" role="status">{reviewStatus}</p>}

          {loadingReviews ? (
            <p className="muted">Loading reviews...</p>
          ) : filteredReviews.length === 0 ? (
            <div className="feedback-empty">
              <p>No reviews in this view yet.</p>
            </div>
          ) : (
            <div className="admin-review-list">
              {filteredReviews.map((review) => {
                const isBusy = busyReviewId === review.id;
                const confirming = confirmDeleteReviewId === review.id;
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
                          onClick={() => handleToggleReview(review)}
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
                              onClick={() => handleDeleteReview(review)}
                            >
                              Confirm Delete
                            </button>
                            <button
                              type="button"
                              className="button button-outline"
                              disabled={isBusy}
                              onClick={() => setConfirmDeleteReviewId(null)}
                            >
                              Cancel
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            className="button button-danger-outline"
                            disabled={isBusy}
                            onClick={() => setConfirmDeleteReviewId(review.id)}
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
      )}

      {/* ================================================================= */}
      {/* TAB 3: GALLERY                                                    */}
      {/* ================================================================= */}
      {tab === "gallery" && (
        <div className="admin-section">
          <div className="admin-section-head">
            <div>
              <h2>Photo gallery</h2>
              <p className="muted">Upload real photos from your phone or paste an image URL — they appear immediately on the Gallery page.</p>
            </div>
            {!addingGallery && (
              <button
                type="button"
                className="button button-dark"
                onClick={() => {
                  setAddingGallery(true);
                  setGalleryError(null);
                  setGalleryStatus(null);
                }}
              >
                <Plus size={17} aria-hidden="true" />
                <span>Add Photo</span>
              </button>
            )}
          </div>

          {galleryStatus && <p className="notice" role="status">{galleryStatus}</p>}

          {addingGallery && (
            <form className="enquiry-form admin-package-form" onSubmit={handleAddGalleryPhoto}>
              <div className="admin-form-head">
                <h3>Add photo to gallery</h3>
                <button type="button" className="button button-outline" onClick={() => setAddingGallery(false)}>
                  <X size={16} aria-hidden="true" />
                  <span>Cancel</span>
                </button>
              </div>

              <div className="fields">
                <label>
                  <span>Caption / Title</span>
                  <input
                    type="text"
                    required
                    minLength={2}
                    maxLength={120}
                    placeholder="e.g. Happy guests at Nine Arches Bridge"
                    value={gTitle}
                    onChange={(e) => setGTitle(e.target.value)}
                  />
                </label>

                <label>
                  <span>Category</span>
                  <select
                    value={gCategory}
                    onChange={(e) => setGCategory(e.target.value as GalleryCategory)}
                  >
                    {GALLERY_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>{cat}</option>
                    ))}
                  </select>
                </label>

                <label className="wide">
                  <span>Location (optional)</span>
                  <input
                    type="text"
                    maxLength={80}
                    placeholder="e.g. Ella · Central Highlands"
                    value={gLocation}
                    onChange={(e) => setGLocation(e.target.value)}
                  />
                </label>

                <div className="wide admin-photo-field">
                  <div className="admin-photo-inputs">
                    <label>
                      <span>Image URL (paste https://... or upload from phone/PC)</span>
                      <input
                        type="text"
                        required
                        placeholder="https://... or /uploads/..."
                        value={gSrc}
                        onChange={(e) => setGSrc(e.target.value)}
                      />
                    </label>
                    <label className="button button-outline admin-upload-btn">
                      <Upload size={16} aria-hidden="true" />
                      <span>{uploadingGalleryPhoto ? "Uploading..." : "Upload Photo"}</span>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp,image/avif"
                        disabled={uploadingGalleryPhoto}
                        onChange={(e) => {
                          handleGalleryFileUpload(e.target.files?.[0]);
                          e.target.value = "";
                        }}
                      />
                    </label>
                  </div>
                  {gSrc && (gSrc.startsWith("/") || /^https?:\/\//i.test(gSrc)) && (
                    <div className="admin-photo-preview">
                      <img src={gSrc} alt="Gallery upload preview" />
                    </div>
                  )}
                </div>
              </div>

              {galleryError && <p className="notice feedback-error" role="alert">{galleryError}</p>}

              <div className="actions">
                <button type="submit" className="button button-dark" disabled={savingGallery || uploadingGalleryPhoto}>
                  {savingGallery ? "Saving..." : "Publish Photo"}
                </button>
                <button type="button" className="button button-outline" onClick={() => setAddingGallery(false)}>
                  Cancel
                </button>
              </div>
            </form>
          )}

          <div className="filters" role="group" aria-label="Filter gallery">
            {(["All", ...GALLERY_CATEGORIES] as const).map((cat) => (
              <button
                key={cat}
                type="button"
                className="button button-outline"
                aria-pressed={galleryFilter === cat}
                onClick={() => setGalleryFilter(cat)}
              >
                {cat} ({cat === "All" ? gallery.length : gallery.filter((p) => p.category === cat).length})
              </button>
            ))}
          </div>

          {loadingGallery ? (
            <p className="muted">Loading gallery...</p>
          ) : (
            (() => {
              const filteredGallery = galleryFilter === "All"
                ? gallery
                : gallery.filter((p) => p.category === galleryFilter);
              if (filteredGallery.length === 0) {
                return (
                  <div className="feedback-empty">
                    <p>No photos in this category yet. Click “Add Photo” to upload one.</p>
                  </div>
                );
              }
              return (
                <div className="admin-gallery-grid">
                  {filteredGallery.map((photo) => {
                    const isBusy = busyGalleryId === photo.id;
                    const confirming = confirmDeleteGalleryId === photo.id;
                    return (
                      <article key={photo.id} className="admin-gallery-card">
                        <div className="admin-gallery-thumb">
                          <Image src={photo.src} alt={photo.alt} fill sizes="280px" />
                          <span className="admin-gallery-cat">{photo.category}</span>
                        </div>
                        <div className="admin-gallery-body">
                          <h3>{photo.title}</h3>
                          {photo.location && <p className="muted">{photo.location}</p>}
                          <div className="actions">
                            {confirming ? (
                              <>
                                <button
                                  type="button"
                                  className="button button-danger"
                                  disabled={isBusy}
                                  onClick={() => handleDeleteGalleryPhoto(photo)}
                                >
                                  Confirm Delete
                                </button>
                                <button
                                  type="button"
                                  className="button button-outline"
                                  disabled={isBusy}
                                  onClick={() => setConfirmDeleteGalleryId(null)}
                                >
                                  Cancel
                                </button>
                              </>
                            ) : (
                              <button
                                type="button"
                                className="button button-danger-outline"
                                disabled={isBusy}
                                onClick={() => setConfirmDeleteGalleryId(photo.id)}
                              >
                                <Trash2 size={15} aria-hidden="true" />
                                <span>Delete</span>
                              </button>
                            )}
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              );
            })()
          )}
        </div>
      )}

      {/* ================================================================= */}
      {/* TAB 4: ENQUIRIES INBOX                                            */}
      {/* ================================================================= */}
      {tab === "enquiries" && (
        <div className="admin-section">
          <div className="admin-section-head">
            <div>
              <h2>Enquiries inbox</h2>
              <p className="muted">Every Contact form submission is saved here automatically so Nishaka never misses a lead.</p>
            </div>
          </div>

          <div className="filters" role="group" aria-label="Filter enquiries">
            <button type="button" className="button button-outline" aria-pressed={enquiryFilter === "all"} onClick={() => setEnquiryFilter("all")}>
              All ({enquiries.length})
            </button>
            {ENQUIRY_STATUSES.map((st) => (
              <button
                key={st}
                type="button"
                className="button button-outline"
                aria-pressed={enquiryFilter === st}
                onClick={() => setEnquiryFilter(st)}
              >
                {st[0].toUpperCase() + st.slice(1)} ({enquiries.filter((e) => e.status === st).length})
              </button>
            ))}
          </div>

          {enquiryStatusMsg && <p className="notice" role="status">{enquiryStatusMsg}</p>}

          {loadingEnquiries ? (
            <p className="muted">Loading enquiries...</p>
          ) : (
            (() => {
              const filtered = enquiryFilter === "all"
                ? enquiries
                : enquiries.filter((e) => e.status === enquiryFilter);
              if (filtered.length === 0) {
                return (
                  <div className="feedback-empty">
                    <p>No enquiries in this view yet.</p>
                  </div>
                );
              }
              return (
                <div className="admin-review-list">
                  {filtered.map((enquiry) => {
                    const isBusy = busyEnquiryId === enquiry.id;
                    const confirming = confirmDeleteEnquiryId === enquiry.id;
                    return (
                      <article key={enquiry.id} className="admin-review-card">
                        <div className="admin-review-top">
                          <div>
                            <div className="admin-review-badges">
                              <span className={`admin-badge ${enquiry.status === "booked" ? "is-visible" : "is-hidden"}`}>
                                {enquiry.status}
                              </span>
                              <span className="muted admin-review-meta">{formatDate(enquiry.createdAt)}</span>
                            </div>
                            <h3>{enquiry.name}</h3>
                            <p className="muted admin-review-meta">
                              {[
                                enquiry.tour,
                                enquiry.travelDate ? `Date: ${enquiry.travelDate}` : "",
                                `${enquiry.travelers} ${enquiry.travelers === 1 ? "traveler" : "travelers"}`,
                                enquiry.duration ? enquiry.duration : "",
                              ].filter(Boolean).join(" · ")}
                            </p>
                          </div>

                          <div className="actions">
                            {enquiry.status !== "replied" && (
                              <button
                                type="button"
                                className="button button-outline"
                                disabled={isBusy}
                                onClick={() => handleUpdateEnquiryStatus(enquiry, "replied")}
                              >
                                Mark Replied
                              </button>
                            )}
                            {enquiry.status !== "booked" && (
                              <button
                                type="button"
                                className="button button-dark"
                                disabled={isBusy}
                                onClick={() => handleUpdateEnquiryStatus(enquiry, "booked")}
                              >
                                Mark Booked
                              </button>
                            )}
                            {confirming ? (
                              <>
                                <button
                                  type="button"
                                  className="button button-danger"
                                  disabled={isBusy}
                                  onClick={() => handleDeleteEnquiry(enquiry)}
                                >
                                  Confirm Delete
                                </button>
                                <button
                                  type="button"
                                  className="button button-outline"
                                  disabled={isBusy}
                                  onClick={() => setConfirmDeleteEnquiryId(null)}
                                >
                                  Cancel
                                </button>
                              </>
                            ) : (
                              <button
                                type="button"
                                className="button button-danger-outline"
                                disabled={isBusy}
                                onClick={() => setConfirmDeleteEnquiryId(enquiry.id)}
                              >
                                <Trash2 size={15} aria-hidden="true" />
                                <span>Delete</span>
                              </button>
                            )}
                          </div>
                        </div>

                        <div className="admin-enquiry-details">
                          {enquiry.pickup && <p><strong>Pickup:</strong> {enquiry.pickup}</p>}
                          {enquiry.contactInfo && <p><strong>Contact:</strong> {enquiry.contactInfo}</p>}
                          {enquiry.requirements && <p><strong>Notes:</strong> {enquiry.requirements}</p>}
                        </div>
                      </article>
                    );
                  })}
                </div>
              );
            })()
          )}
        </div>
      )}
    </div>
  );
}
