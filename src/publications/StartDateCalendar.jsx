import { DayPicker } from "react-day-picker";
import { es } from "react-day-picker/locale";
import "react-day-picker/style.css";
import "../../css/date-filter.css";

export default function StartDateCalendar({ selected, onSelect }) {
  return <DayPicker mode="single" required autoFocus locale={es} lang="es-AR"
    defaultMonth={selected} selected={selected} onSelect={onSelect} />;
}
