import { CalendarPlus, CheckCircle2, Clock, LogIn, X } from 'lucide-react';
import { useNow } from '../../hooks/useNow';
import { formatOverstay, overstayMinutes } from '../../lib/overdue';
import Modal from '../ui/Modal';

interface BookingChoiceModalProps {
  roomIds: string[];
  /** Set when the room is free again but its last guest overstayed (and left unconfirmed). */
  overdue?: {
    guestName: string | null;
    timeOut: string | null;
    onConfirmLeft: () => void;
  };
  onCheckIn: () => void;
  onSchedule: () => void;
  onClose: () => void;
}

/** Shown after tapping a room (or "Book Selected"): start the stay now, or reserve it for later. */
export default function BookingChoiceModal({
  roomIds,
  overdue,
  onCheckIn,
  onSchedule,
  onClose,
}: BookingChoiceModalProps) {
  const now = useNow(1000);

  return (
    <Modal onClose={onClose} label="Choose booking type">
      <div className="p-5 sm:p-6">
        <div className="mb-5 flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="label">{roomIds.length === 1 ? 'Room' : 'Rooms'}</div>
            <div className="break-words font-display text-3xl font-semibold">
              {roomIds.join(', ')}
            </div>
          </div>
          <button onClick={onClose} aria-label="Close" className="rounded-lg p-2.5 hover:bg-ink/10">
            <X size={20} />
          </button>
        </div>

        {overdue && (
          <div
            role="status"
            className="mb-4 rounded-lg bg-overdue/15 px-4 py-3 text-sm text-overdue-bright"
          >
            <div className="flex items-start gap-2 font-medium">
              <Clock size={16} className="mt-0.5 shrink-0" />
              <span>
                {overdue.guestName ?? 'The last guest'} stayed{' '}
                {formatOverstay(overstayMinutes(overdue.timeOut ?? now.toISOString(), now))} past
                the time-out and was checked out automatically.
              </span>
            </div>
            <button
              onClick={overdue.onConfirmLeft}
              className="btn-outline mt-2 h-11 w-full border-overdue-bright text-overdue-bright"
            >
              <CheckCircle2 size={16} /> Confirm guest left
            </button>
          </div>
        )}

        <div className="grid gap-3">
          <button onClick={onCheckIn} className="btn-primary h-14 text-base">
            <LogIn size={20} /> Check in now
          </button>
          <button onClick={onSchedule} className="btn-outline h-14 text-base">
            <CalendarPlus size={20} /> Schedule a booking
          </button>
        </div>

        <p className="mt-4 text-xs text-muted">
          Check in now starts the stay at the current time. Schedule a booking reserves the room for
          a later date and time.
        </p>
      </div>
    </Modal>
  );
}
