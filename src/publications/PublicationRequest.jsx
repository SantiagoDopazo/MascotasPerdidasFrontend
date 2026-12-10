import { useEffect, useState } from "react";
import { readPublicationData } from "./public-api.js";

export default function PublicationRequest({ url, preview, fallback, children, load = readPublicationData }) {
  const [result, setResult] = useState(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    load(url, controller.signal).then(
      data => { if (!controller.signal.aborted) setResult({ data }); },
      error => {
        if (!controller.signal.aborted) {
          const message = error instanceof TypeError
            ? "No se pudo conectar. Revisá tu conexión y volvé a intentar."
            : error.message;
          setResult({ error: message });
        }
      },
    );
    return () => controller.abort();
  }, [url, attempt, load]);

  if (!result) return preview ? children(preview) : fallback;
  if (result.error) return <div className="empty-message" role="alert">
    <p>{result.error}</p>
    <button className="btn btn-outline" onClick={() => {
      setResult(null);
      setAttempt(attempt + 1);
    }}>Reintentar</button>
  </div>;
  return children(result.data);
}

