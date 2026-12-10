// Registro y alta de administradores comparten el contrato de creación de cuenta.
export function errorDeAlta(input) {
  const valor = input.value;
  switch (input.name) {
    case "username":
      return valor.trim().length < input.minLength ? `Ingresá un nombre de al menos ${input.minLength} caracteres.` : "";
    case "email":
      if (!valor.trim()) return "Ingresá tu email.";
      return input.validity.typeMismatch ? "Ingresá un email válido." : "";
    case "password":
      if (!valor) return "Ingresá tu contraseña.";
      if (!valor.trim()) return "La contraseña no puede contener solo espacios.";
      if (valor.length < input.minLength) return `Usá al menos ${input.minLength} caracteres.`;
      if (new TextEncoder().encode(valor).length > 72) {
        return "Acortá la contraseña. Con tildes o emojis, el límite puede ser menor a 72 caracteres.";
      }
      return "";
    default:
      return "";
  }
}
