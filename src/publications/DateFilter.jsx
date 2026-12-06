import { useRef, useState } from "react";

import DateDialog, { localDateKey } from "./DateDialog.jsx";
const periods = [[1, "Hoy"], [7, "Últimos 7 días"], [30, "Últimos 30 días"]];
const labels = { LOST: "Fecha de pérdida", FOUND: "Fecha de hallazgo" };
const shortDate = new Intl.DateTimeFormat("es-AR", { day: "numeric", month: "short" });
const fullDate = new Intl.DateTimeFormat("es-AR", { day: "numeric", month: "short", year: "numeric" });

function periodStart(days, today) {
  const start = new Date(today);
  start.setDate(start.getDate() - days + 1);
  return localDateKey(start);
}

export default function DateFilter({ type, value, onChange }) {
  const dialog = useRef(null);
  const field = useRef(null);
  const [open, setOpen] = useState(false);
  const [exactChoice, setExactChoice] = useState("");
  const today = new Date();
  const date = new Date(value + "T12:00:00");
  const selected = localDateKey(date) === value ? date : undefined;
  const preset = periods.find(([days]) => periodStart(days, today) === value);
  const exact = value && (exactChoice === value || !preset);
  const displayed = exact ? "exact" : (preset ? String(preset[0]) : "");
  const formatter = selected?.getFullYear() === today.getFullYear() ? shortDate : fullDate;

  function changePeriod(event) {
    const choice = event.target.value;
    if (choice === "calendar") {
      dialog.current.showModal();
      setOpen(true);
      return;
    }
    setExactChoice("");
    onChange(field.current.form, choice ? periodStart(Number(choice), new Date()) : "");
  }

  function chooseDay(day) {
    const start = localDateKey(day);
    dialog.current.close();
    field.current.focus();
    setExactChoice(start);
    onChange(field.current.form, start);
  }

  return <div>
    <input type="hidden" name="dateFrom" value={value} />
    <label>{labels[type] || "Pérdida o hallazgo"}
      <select ref={field} value={displayed} onChange={changePeriod}>
        <option value="">Cualquier fecha</option>
        {periods.map(([days, label]) => <option key={days} value={days}>{label}</option>)}
        {exact && <option value="exact" disabled>
          {selected ? "Desde el " + formatter.format(selected) : "Fecha inválida"}
        </option>}
        <option value="calendar">Elegir fecha de inicio…</option>
      </select>
    </label>
    <DateDialog dialog={dialog} open={open} title="Elegí la fecha de inicio" selected={selected}
      onSelect={chooseDay} onClose={() => { setOpen(false); field.current.focus(); }} />
  </div>;
}
