export default function PageControls({ page, totalPages, onPageChange, disabled = false, label, className }) {
  if (totalPages <= 1) return null;
  return <nav className={className} aria-label={label}>
    <button type="button" className="btn btn-outline" disabled={disabled || page === 0}
      onClick={() => onPageChange(page - 1)}>Anterior</button>
    <span>Página {page + 1} de {totalPages}</span>
    <button type="button" className="btn btn-outline" disabled={disabled || page + 1 >= totalPages}
      onClick={() => onPageChange(page + 1)}>Siguiente</button>
  </nav>;
}
