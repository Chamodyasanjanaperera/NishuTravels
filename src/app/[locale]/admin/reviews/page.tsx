import type {Metadata} from "next";
import {AdminDashboard} from "@/components/AdminDashboard";

export const metadata: Metadata = {
  title: "Manage Reviews",
  robots: {index: false, follow: false},
};

export default function AdminReviewsPage() {
  return <>
    <section className="admin-header">
      <div className="wrap">
        <p className="eyebrow">Nishu Travels · Admin</p>
        <h1>Admin Dashboard</h1>
        <p>Add, edit, or delete tour packages and moderate guest feedback.</p>
      </div>
    </section>
    <section className="section admin-body">
      <div className="wrap">
        <AdminDashboard defaultTab="reviews" />
      </div>
    </section>
  </>;
}
