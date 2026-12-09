export const ENQUIRY_STATUSES = ["new", "replied", "booked"] as const;
export type EnquiryStatus = (typeof ENQUIRY_STATUSES)[number];

export interface Enquiry {
  id: string;
  name: string;
  travelDate: string;
  travelers: number;
  pickup: string;
  tour: string;
  duration: string;
  requirements: string;
  contactInfo: string;
  status: EnquiryStatus;
  createdAt: string;
}
