import { useState } from "react";
import PickerField from "./PickerField.jsx";

const digits = number => String(number).padStart(2, "0");
const minutes = Array.from({ length: 60 }, (_, index) => digits(index));
const hours = minutes.slice(0, 24);

function TimeChoice({ id, value, onConfirm }) {
  const now = new Date();
  const [hour, setHour] = useState(value ? value.slice(0, 2) : digits(now.getHours()));
  const [minute, setMinute] = useState(value ? value.slice(3) : digits(now.getMinutes()));
  return <>
    <div className="time-choice">
      <div className="form-group"><label htmlFor={id + "-hours"}>Hora</label>
        <select id={id + "-hours"} autoFocus value={hour} onChange={event => setHour(event.target.value)}>
          {hours.map(h => <option key={h}>{h}</option>)}
        </select></div>
      <div className="form-group"><label htmlFor={id + "-minutes"}>Minutos</label>
        <select id={id + "-minutes"} value={minute} onChange={event => setMinute(event.target.value)}>
          {minutes.map(m => <option key={m}>{m}</option>)}
        </select></div>
    </div>
    <button className="btn btn-primary" type="button" onClick={() => onConfirm(hour + ":" + minute)}>Usar esta hora</button>
  </>;
}

export default function TimeField({ id, value, onSelect, buttonRef, error }) {
  return <PickerField id={id} value={value} display={value || "Elegí una hora"} title="Elegí la hora aproximada" buttonRef={buttonRef} invalid={Boolean(error)} describedBy={error ? id + "-error" : undefined}>
    {close => <TimeChoice id={id} value={value} onConfirm={time => { onSelect(time); close(); }} />}
  </PickerField>;
}
