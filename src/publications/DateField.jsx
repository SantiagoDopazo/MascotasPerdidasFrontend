import { useState } from "react";
import { Calendar, localDateKey } from "./DateDialog.jsx";
import PickerField from "./PickerField.jsx";

const format = new Intl.DateTimeFormat("es-AR", { day: "numeric", month: "long", year: "numeric" });

export default function DateField({ id, max, title, describedBy, buttonRef, onSelect }) {
  const [day, setDay] = useState();
  return <PickerField id={id} title={title} describedBy={describedBy} buttonRef={buttonRef}
    value={day ? localDateKey(day) : ""} display={day ? format.format(day) : "Elegí una fecha"}>
    {close => <Calendar selected={day} maxDate={new Date(max + "T12:00:00")} onSelect={value => {
      setDay(value);
      onSelect(localDateKey(value));
      close();
    }} />}
  </PickerField>;
}
