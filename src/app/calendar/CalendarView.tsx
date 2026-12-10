"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import FullCalendar from "@fullcalendar/react";
import dayGridPlugin from "@fullcalendar/daygrid";
import timeGridPlugin from "@fullcalendar/timegrid";
import interactionPlugin from "@fullcalendar/interaction";
import type { EventClickArg, EventApi } from "@fullcalendar/core";
import type { Role, TaskStatus } from "@prisma/client";
import { useToast } from "@/components/Toast";
import { rescheduleTask } from "./actions";
import EditTaskModal from "./EditTaskModal";
import DaySummary from "./DaySummary";
import DayMap from "./DayMap";

// Flattened task shape the calendar renders, plus the raw fields the admin
// editor needs to prefill (workerId, serviceId, durationMin).
export type CalendarBill = {
  amount: number;
  paid: number;
  balance: number;
  status: "PENDING" | "PARTIAL" | "PAID";
  method: "CASH" | "CHECK" | "ONLINE" | null;
  paidAt: string | null;
  payUrl: string | null;
};

export type CalendarTask = {
  id: string;
  title: string;
  clientName: string;
  address: string;
  price: number | null;
  workerId: string;
  workerName: string;
  serviceId: string;
  durationMin: number;
  start: string;
  end: string;
  status: TaskStatus;
  /** Part of a repeating series. */
  recurring: boolean;
  /** Material already logged against the job, if it has been closed out. */
  materialsUsed: TaskMaterialUsed[];
  // Null until the job is finished (or for non-admins, who don't see money).
  bill: CalendarBill | null;
};

/** A material this job consumed. Quantities only — no prices. */
export type TaskMaterialUsed = {
  name: string;
  unit: string;
  quantityUsed: number;
};

type Worker = { id: string; name: string };
type MaterialOption = { id: string; name: string; unit: string };
type Service = { id: string; name: string; basePrice: number; defaultDurationMin: number };

/** "08:00" -> "8 AM", "13:30" -> "1:30 PM". */
function hourLabel(hhmm: string): string {
  const [h, m] = hhmm.split(":").map(Number);
  const suffix = h >= 12 ? "PM" : "AM";
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return m === 0 ? `${h12} ${suffix}` : `${h12}:${String(m).padStart(2, "0")} ${suffix}`;
}

// Kept in step with StatusBadge: aqua = in progress, slate = submitted.
// Amber stays reserved for genuine problems. The values are CSS variables set
// from the Tailwind tokens in globals.css, so the palette lives in one place.
// Every fill carries white text at 4.5:1 or better, except cancelled, which is
// a pale fill with dark text so it recedes without dropping below AA (white
// on the old #9ca3af grey was 2.5:1).
const STATUS_COLOR: Record<TaskStatus, string> = {
  SCHEDULED: "var(--status-scheduled)",
  IN_PROGRESS: "var(--status-in-progress)",
  SUBMITTED: "var(--status-submitted)",
  APPROVED: "var(--status-approved)",
  FLAGGED: "var(--status-flagged)",
  CANCELLED: "var(--status-cancelled)",
};
const STATUS_TEXT: Partial<Record<TaskStatus, string>> = {
  CANCELLED: "var(--status-cancelled-text)",
};

export default function CalendarView({
  tasks,
  role,
  initialDate,
  slotMinTime,
  slotMaxTime,
  workStart,
  workEnd,
  timezone,
  workers,
  services,
  materials,
}: {
  tasks: CalendarTask[];
  role: Role;
  initialDate: string;
  /** Grid bounds — the business hours plus an hour of padding each side. */
  slotMinTime: string;
  slotMaxTime: string;
  /** The configured business hours themselves, as "HH:MM". */
  workStart: string;
  workEnd: string;
  /**
   * The business timezone. Times below are formatted in it explicitly so they
   * read the same wherever the viewer is. The FullCalendar grid itself stays on
   * browser-local time — named zones there need an extra plugin — which is
   * identical for anyone actually in the business zone.
   */
  timezone: string;
  workers: Worker[];
  services: Service[];
  /** Catalog offered when closing a job out. */
  materials: MaterialOption[];
}) {
  const calendarRef = useRef<FullCalendar>(null);
  const router = useRouter();
  const toast = useToast();
  const [view, setView] = useState<"day" | "week" | "map">("week");
  // The visible range the summary below the grid describes: [focusDate,
  // rangeEnd). One day in Day view, seven in Week view.
  const [focusDate, setFocusDate] = useState(() => new Date(`${initialDate}T00:00:00`));
  const [rangeEnd, setRangeEnd] = useState(() => {
    const d = new Date(`${initialDate}T00:00:00`);
    d.setDate(d.getDate() + 1);
    return d;
  });
  // Track the open job by id (not the object) so the modal always renders the
  // freshest data after an action refreshes the page.
  const [editingId, setEditingId] = useState<string | null>(null);
  const isAdmin = role === "ADMIN";
  const editing = editingId ? tasks.find((t) => t.id === editingId) ?? null : null;

  const events = tasks.map((t) => ({
    id: t.id,
    // Client only — "Client — Service" was long enough to truncate in a week
    // column. The service moves to the event's bottom line.
    title: t.clientName,
    start: t.start,
    end: t.end,
    backgroundColor: STATUS_COLOR[t.status],
    borderColor: STATUS_COLOR[t.status],
    textColor: STATUS_TEXT[t.status] ?? "#ffffff",
    extendedProps: {
      address: t.address,
      price: t.price,
      workerName: t.workerName,
      serviceName: t.title,
      status: t.status,
    },
  }));

  // A 7-column week grid is unreadable on a phone — events truncate to a few
  // characters. Field crews open this on a phone and care about today, so
  // start on Day view at small widths (the toggle still works).
  useEffect(() => {
    if (window.matchMedia("(max-width: 639px)").matches) {
      setView("day");
      calendarRef.current?.getApi().changeView("timeGridDay");
    }
  }, []);

  function switchView(next: "day" | "week" | "map") {
    setView(next);
    // The grid stays mounted (hidden) under the map so it keeps its place;
    // it only needs re-measuring when it's shown again.
    if (next === "map") return;
    const api = calendarRef.current?.getApi();
    api?.changeView(next === "day" ? "timeGridDay" : "timeGridWeek");
    requestAnimationFrame(() => api?.updateSize());
  }

  function onEventClick(arg: EventClickArg) {
    if (!isAdmin) return;
    setEditingId(arg.event.id);
  }

  // Drag or resize -> persist the new start + duration, then refresh.
  // Typed to the minimal shape both eventDrop and eventResize provide.
  async function onEventChange(arg: { event: EventApi; revert: () => void }) {
    const { event } = arg;
    if (!event.start) return;
    const end = event.end ?? new Date(event.start.getTime() + 30 * 60_000);
    const durationMin = Math.round((end.getTime() - event.start.getTime()) / 60_000);
    const res = await rescheduleTask(event.id, event.start.toISOString(), durationMin);
    if (res?.error) {
      // Business-hours or double-booking rejection: put the event back where it
      // was and say why.
      arg.revert();
      toast(res.error, "error");
      return;
    }
    toast("Job rescheduled.");
    router.refresh();
  }

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold leading-tight text-ink">
            {role === "WORKER" ? "My schedule" : "Job "}
            {role !== "WORKER" && <span className="accent">calendar</span>}
          </h1>
          {isAdmin && (
            <p className="mt-0.5 text-sm text-muted">
              Click a job to edit its time, service, or worker · drag to
              reschedule · open{" "}
              <span className="font-medium text-ink">
                {hourLabel(workStart)}–{hourLabel(workEnd)}
              </span>{" "}
              (shaded hours are closed)
            </p>
          )}
        </div>

        <div className="flex overflow-hidden rounded-full border border-line bg-white p-0.5 shadow-sm">
          <button
            onClick={() => switchView("day")}
            className={`rounded-full px-4 py-1.5 text-sm font-semibold transition ${
              view === "day" ? "bg-navy-700 text-white" : "text-ink hover:bg-chrome-100"
            }`}
          >
            Day
          </button>
          <button
            onClick={() => switchView("week")}
            className={`rounded-full px-4 py-1.5 text-sm font-semibold transition ${
              view === "week" ? "bg-navy-700 text-white" : "text-ink hover:bg-chrome-100"
            }`}
          >
            Week
          </button>
          <button
            onClick={() => switchView("map")}
            className={`rounded-full px-4 py-1.5 text-sm font-semibold transition ${
              view === "map" ? "bg-navy-700 text-white" : "text-ink hover:bg-chrome-100"
            }`}
          >
            Map
          </button>
        </div>
      </div>

      {view === "map" && (
        <DayMap
          initialDay={initialDate}
          role={role}
          onOpenJob={isAdmin ? setEditingId : undefined}
          refreshToken={tasks}
        />
      )}

      <div
        className={`calendar-shell rounded-2xl border border-line/80 bg-white p-3 shadow-card sm:p-4 ${
          view === "map" ? "hidden" : ""
        }`}
      >
        <FullCalendar
          ref={calendarRef}
          plugins={[dayGridPlugin, timeGridPlugin, interactionPlugin]}
          initialView="timeGridWeek"
          initialDate={initialDate}
          headerToolbar={{ left: "prev,next today", center: "title", right: "" }}
          height="auto"
          // Every job is timed, so the all-day strip was permanently empty.
          allDaySlot={false}
          // ponytail: 3+ overlapping jobs shrank to ~40px slivers; show 2 and a "+n more" link.
          eventMaxStack={2}
          slotMinTime={slotMinTime}
          slotMaxTime={slotMaxTime}
          // Shades hours outside the configured workday, so the padding above
          // and below open hours reads as closed rather than bookable.
          businessHours={{
            daysOfWeek: [0, 1, 2, 3, 4, 5, 6],
            startTime: workStart,
            endTime: workEnd,
          }}
          // Refuse the drag/resize outright instead of letting it land and
          // bouncing back from the server. The server still re-checks.
          eventConstraint="businessHours"
          // Keep the summary in step with whatever range the grid moves to.
          // activeStart/activeEnd are the dates actually on screen; the anchor
          // date from getDate() could sit on an empty day and make the summary
          // look like work was missing.
          datesSet={(arg) => {
            setFocusDate(arg.view.activeStart);
            setRangeEnd(arg.view.activeEnd);
          }}
          events={events}
          editable={isAdmin}
          eventStartEditable={isAdmin}
          eventDurationEditable={isAdmin}
          eventClick={onEventClick}
          eventDrop={onEventChange}
          eventResize={onEventChange}
          eventContent={(arg) => {
            const { address, price, workerName, serviceName } = arg.event
              .extendedProps as {
              address: string;
              price: number | null;
              workerName: string;
              serviceName: string;
            };
            const start = arg.event.start;
            const end = arg.event.end;

            // Only render what the block is tall enough to hold. A slot row is
            // ~37px per half hour, so a 30-minute job fits one line; forcing
            // three in caused the lower lines to be sliced through the middle
            // of the glyphs instead of dropping cleanly.
            const mins =
              start && end ? (end.getTime() - start.getTime()) / 60_000 : 60;
            const showAddress = mins >= 45;
            const showMeta = mins >= 60;

            return (
              // Deliberate hierarchy: time and client read first, the address is
              // secondary, and service/worker/price sit quietest at the bottom.
              // The steps come from weight and position, not opacity: faded
              // text on the coloured fills fell below AA contrast.
              <div className="flex h-full min-w-0 flex-col gap-[1px] overflow-hidden px-1.5 py-1 leading-[1.2]">
                <div className="flex min-w-0 items-baseline gap-1.5">
                  {start && (
                    <span className="shrink-0 text-xs font-bold tabular-nums">
                      {start.toLocaleTimeString("en-US", {
                        timeZone: timezone,
                        hour: "numeric",
                        minute: "2-digit",
                      })}
                    </span>
                  )}
                  <span
                    className={`truncate text-xs font-semibold tracking-[-0.01em] ${
                      arg.event.extendedProps.status === "CANCELLED" ? "line-through" : ""
                    }`}
                  >
                    {arg.event.title}
                  </span>
                </div>

                {showAddress && (
                  <span className="truncate text-xs">{address}</span>
                )}

                {showMeta && (
                  <span className="mt-auto truncate text-xs">
                    {serviceName}
                    {role !== "WORKER" && ` · ${workerName}`}
                    {role !== "WORKER" && price !== null && ` · $${price}`}
                  </span>
                )}
              </div>
            );
          }}
        />
      </div>

      {view !== "map" && (
      <DaySummary
        tasks={tasks}
        from={focusDate}
        to={rangeEnd}
        timezone={timezone}
        role={role}
        onSelect={isAdmin ? setEditingId : undefined}
      />
      )}

      {editing && isAdmin && (
        <EditTaskModal
          // Finishing or charging refreshes the page while this modal stays
          // open. Its duration/price live in useState and its date/time are
          // uncontrolled defaultValues, so without remounting on a data change
          // the form would keep showing — and then re-save — stale values.
          key={`${editing.id}:${editing.start}:${editing.durationMin}:${editing.price}:${editing.status}`}
          task={editing}
          workers={workers}
          services={services}
          materials={materials}
          workStart={workStart}
          workEnd={workEnd}
          timezone={timezone}
          onClose={() => setEditingId(null)}
        />
      )}
    </>
  );
}
