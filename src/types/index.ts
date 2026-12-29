export type RoomStatus = 'vacant' | 'occupied';
/** scheduled = pre-booked for later, cancelled = reservation dropped */
export type TxnStatus = 'active' | 'scheduled' | 'completed' | 'cancelled';
export type PaymentMethod = 'Cash' | 'GCash' | 'Maya' | 'Credit Card' | 'Bank Transfer';
export type Role = 'frontdesk' | 'owner';
export type View = 'frontdesk' | 'owner';
export type Theme = 'light' | 'dark';

export interface Room {
  id: string;
  number: string;
  /** hourly rate in PHP */
  rate: number;
  status: RoomStatus;
  /** reference of the active transaction occupying this room */
  txnId: string | null;
  guestName: string | null;
  /** ISO time the current stay ends */
  timeOut: string | null;
  /** No longer used (older versions flagged rooms after an automatic checkout). Always cleared. */
  overstayRef?: string | null;
}

export interface Transaction {
  /** unique reference, INN-YYYYMMDD-XXXX */
  ref: string;
  guestName: string;
  roomIds: string[];
  adults?: number;
  children?: number;
  hours: number;
  /** ISO */
  timeIn: string;
  /** ISO */
  timeOut: string;
  /** ISO, set when the guest actually checks out */
  actualTimeOut?: string | null;
  paymentMethod: PaymentMethod;
  totalAmount: number;
  status: TxnStatus;
  /** ISO */
  createdAt: string;
  /** Why a reservation was cancelled / refunded */
  cancelReason?: string | null;
  cancelNote?: string | null;
  refundAmount?: number | null;
  cancelledAt?: string | null;
  /** Minutes the guest stayed past their time-out (0 / empty = on time) */
  overstayMinutes?: number | null;
  /** true when the system checked the guest out after the grace period */
  autoCheckedOut?: boolean;
}

export type ReportFrequency = 'off' | 'daily' | 'weekly' | 'biweekly' | 'monthly';

export interface Settings {
  innName: string;
  tagline: string;
  ownerEmail: string;
  recipientEmails: string[];
  reportFrequency: ReportFrequency;
  taxRate: number;
  defaultRate: number;
  /** Minutes after the time-out before an overdue guest is removed automatically */
  graceMinutes: number;
}
