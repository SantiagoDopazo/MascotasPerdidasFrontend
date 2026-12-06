import { DayPicker } from "react-day-picker";
import { es } from "react-day-picker/locale";
import "react-day-picker/style.css";
import "../../css/date-filter.css";

export default function StartDateCalendar({ selected, maxDate, onSelect }) {
  return <DayPicker mode="single" required autoFocus locale={es} lang="es-AR"
    defaultMonth={selected || maxDate} endMonth={maxDate} disabled={maxDate && { after: maxDate }}
    selected={selected} onSelect={onSelect} />;
}
