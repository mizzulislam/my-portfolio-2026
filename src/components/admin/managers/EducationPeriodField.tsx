import { useRef, useState } from "react";
import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/src/components/ui/button";
import { Field, FieldLabel } from "@/src/components/ui/field";
import { PortalMenu } from "@/src/components/shared/portal-menu";
import { educationDateBoundary, formatEducationDate, formatEducationPeriod, parseEducationDate, parseEducationPeriod } from "@/src/features/education/educationPeriod";
import { cn } from "@/src/lib/utils";

const daysOfWeek = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];
const monthName = new Intl.DateTimeFormat("id-ID", { month: "long" });
const dateName = new Intl.DateTimeFormat("id-ID", { dateStyle: "long" });
const years = Array.from({ length: 201 }, (_, index) => 2100 - index);

function localISO(date: Date) {
  return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, "0"), String(date.getDate()).padStart(2, "0")].join("-");
}

function monthOf(value: string) {
  const [year, month = 1] = value.split("-").map(Number);
  return year ? new Date(year, month - 1, 1) : new Date();
}

export function EducationPeriodField({ value, onChange, single = false, invalid = false }: {
  invalid?: boolean;
  value: string;
  onChange: (value: string) => void;
  single?: boolean;
}) {
  const range = single ? null : parseEducationPeriod(value);
  return (
    <PeriodCalendarField
      invalid={invalid}
      id={single ? "certificate-date" : "education-period"}
      label={single ? "Tanggal Terbit" : "Periode Pendidikan"}
      value={value}
      savedStart={single ? parseEducationDate(value) : range?.start}
      savedEnd={range?.end}
      single={single}
      onSelect={(start, end) => onChange(single ? formatEducationDate(start, "id") : formatEducationPeriod(start, end, "id"))}
      onClear={single ? () => onChange("") : undefined}
    />
  );
}

export function PeriodCalendarField({
  id, label, value, savedStart = "", savedEnd = "", single = false, ongoingLabel, onSelect, onClear, required = !single, invalid = false,
}: {
  id: string;
  label: string;
  value: string;
  required?: boolean;
  invalid?: boolean;
  savedStart?: string;
  savedEnd?: string;
  single?: boolean;
  ongoingLabel?: string;
  onSelect: (start: string, end: string) => void;
  onClear?: () => void;
}) {
  const trigger = useRef<HTMLButtonElement>(null);
  const calendar = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [viewDate, setViewDate] = useState(new Date());
  const [start, setStart] = useState("");
  const year = viewDate.getFullYear();
  const month = viewDate.getMonth();
  const firstDay = new Date(year, month, 1).getDay();
  const today = localISO(new Date());
  const selectClass = "h-8 min-w-0 rounded-lg border border-border bg-muted/40 px-2 text-xs font-semibold hover:border-primary/40 focus-visible:outline-2 focus-visible:outline-primary";

  const changeOpen = (nextOpen: boolean) => {
    setOpen(nextOpen);
    if (nextOpen) {
      setStart("");
      setViewDate(monthOf(savedStart));
      requestAnimationFrame(() => calendar.current?.focus());
    } else if (calendar.current?.contains(document.activeElement)) {
      trigger.current?.focus();
    }
  };

  const selectDay = (day: string) => {
    if (single) {
      onSelect(day, "");
      changeOpen(false);
    } else if (!start) {
      setStart(day);
      setViewDate(new Date());
      calendar.current?.focus();
    } else if (day >= start) {
      onSelect(start, day);
      changeOpen(false);
    }
  };

  return (
    <Field>
      <FieldLabel htmlFor={id} required={required}>{label}</FieldLabel>
      <Button
        ref={trigger}
        aria-invalid={invalid || undefined}
        aria-describedby={invalid ? `${id}-error` : undefined}
        id={id}
        type="button"
        variant="outline"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={open ? `${id}-calendar` : undefined}
        className={cn("w-full min-w-0 justify-between rounded-xl border-field-border bg-field-bg px-3 font-normal hover:bg-field-bg hover:border-primary/50", !value && "text-muted-foreground")}
        onClick={() => changeOpen(!open)}
      >
        <span className="truncate">{value || (single ? "Pilih tanggal terbit" : "Pilih rentang tanggal")}</span>
        <CalendarDays aria-hidden="true" className="text-primary" />
      </Button>
      <PortalMenu open={open} onOpenChange={changeOpen} anchorRef={trigger} minWidth={304} maxHeight={420} matchAnchorWidth={false} className="admin-scrollbar p-3">
        <div ref={calendar} id={`${id}-calendar`} role="dialog" tabIndex={-1} aria-label={`Kalender ${label.toLowerCase()}`} className="outline-none">
          <p aria-live="polite" className="mb-2 text-sm font-semibold">{single ? "Pilih tanggal terbit" : start ? "Pilih tanggal selesai" : "Pilih tanggal mulai"}</p>
          {start && <p className="mb-2 text-xs text-muted-foreground">Mulai {dateName.format(new Date(`${start}T00:00:00`))}</p>}
          <div className="mb-3 flex items-center gap-1.5">
            <select aria-label="Bulan kalender" className={cn(selectClass, "flex-1")} value={month} onChange={(event) => setViewDate(new Date(year, Number(event.target.value), 1))}>
              {Array.from({ length: 12 }, (_, index) => <option key={index} value={index}>{monthName.format(new Date(year, index, 1))}</option>)}
            </select>
            <select aria-label="Tahun kalender" className={selectClass} value={year} onChange={(event) => setViewDate(new Date(Number(event.target.value), month, 1))}>
              {years.map((option) => <option key={option} value={option}>{option}</option>)}
            </select>
            <Button variant="ghost" size="table-action" type="button" aria-label="Bulan sebelumnya" onClick={() => setViewDate(new Date(year, month - 1, 1))}>
              <ChevronLeft />
            </Button>
            <Button variant="ghost" size="table-action" type="button" aria-label="Bulan berikutnya" onClick={() => setViewDate(new Date(year, month + 1, 1))}>
              <ChevronRight />
            </Button>
          </div>
          <div className="grid grid-cols-7 gap-1 text-center">
            {daysOfWeek.map((day) => <span key={day} aria-hidden="true" className="py-1 text-[10px] font-semibold text-muted-foreground">{day}</span>)}
            {Array.from({ length: 42 }, (_, index) => {
              const date = new Date(year, month, index - firstDay + 1);
              const day = localISO(date);
              const selected = day === (start || educationDateBoundary(savedStart)) || (!start && day === educationDateBoundary(savedEnd, true));
              return (
                <Button
                  key={day}
                  type="button"
                  size="sm"
                  variant={selected ? "default" : "ghost"}
                  className={cn("w-full rounded-lg px-0 tabular-nums", date.getMonth() !== month && !selected && "text-muted-foreground/60", day === today && !selected && "border border-primary text-primary")}
                  aria-label={dateName.format(date)}
                  aria-pressed={Boolean(selected)}
                  aria-current={day === today ? "date" : undefined}
                  disabled={Boolean(start && day < start)}
                  onClick={() => selectDay(day)}
                >
                  {date.getDate()}
                </Button>
              );
            })}
          </div>
          <div className="mt-2 flex flex-wrap justify-between gap-1 border-t border-border pt-2">
            <Button variant="ghost" size="sm" type="button" className="text-primary" onClick={() => selectDay(today)} disabled={Boolean(start && today < start)}>Hari ini</Button>
            {onClear && value && (
              <Button variant="ghost" size="sm" type="button" onClick={() => { onClear(); changeOpen(false); }}>Hapus tanggal</Button>
            )}
            {ongoingLabel && start && (
              <Button variant="outline" size="sm" type="button" onClick={() => { onSelect(start, ""); changeOpen(false); }}>{ongoingLabel}</Button>
            )}
            <Button variant="ghost" size="sm" type="button" onClick={() => changeOpen(false)}>Tutup</Button>
          </div>
        </div>
      </PortalMenu>
    </Field>
  );
}
