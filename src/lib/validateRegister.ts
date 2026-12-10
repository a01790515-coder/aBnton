import type { Gender, GoalHours } from "./types";

export interface RegisterForm {
  driverLicense: string;
  schoolId: string;
  plates: string;
  make: string;
  model: string;
  color: string;
  objective: string;
  description: string;
  music: string;
  goal: GoalHours;
  gender: Gender;
  sameGenderOnly: boolean;
}

// Matrícula del Tec: A + 8 dígitos (ej. A01790515)
const MATRICULA_RE = /^[Aa]\d{8}$/;
// Solo letras (incluye acentos y ñ) y espacios
const LETTERS_RE = /^[A-Za-zÁÉÍÓÚÜÑáéíóúüñ\s]+$/;
// Placas: 5 a 8 caracteres alfanuméricos y guiones
const PLATES_RE = /^[A-Za-z0-9-]{5,8}$/;

/** ¿El texto es "basura"? (vacío, muy corto, o un solo carácter repetido) */
function isJunk(s: string, min: number): boolean {
  const v = s.trim();
  if (v.length < min) return true;
  if (/^(.)\1+$/.test(v.replace(/\s/g, ""))) return true; // "aaaa", "....."
  return false;
}

/**
 * Valida el formulario de registro. Devuelve una lista de mensajes de error
 * legibles (vacía si todo está bien). La UI muestra un solo mensaje con la lista.
 */
export function validateRegister(f: RegisterForm, lang: "es" | "en" = "es"): string[] {
  const es = lang === "es";
  const e: string[] = [];
  const t = (esMsg: string, enMsg: string) => e.push(es ? esMsg : enMsg);

  // Matrícula
  if (!MATRICULA_RE.test(f.schoolId.trim())) {
    t("La matrícula debe ser una A seguida de 8 dígitos (ej. A01790515).",
      "Student ID must be an A followed by 8 digits (e.g. A01790515).");
  }

  // Licencia
  if (f.driverLicense.trim().length < 4) {
    t("La licencia de conducir no es válida.", "Driver's license is not valid.");
  }

  // Placas
  if (!PLATES_RE.test(f.plates.trim())) {
    t("Las placas deben tener de 5 a 8 caracteres (letras, números o guiones).",
      "Plates must be 5–8 characters (letters, numbers or dashes).");
  }

  // Vehículo: marca y modelo
  if (!LETTERS_RE.test(f.make.trim()) || f.make.trim().length < 2) {
    t("La marca del coche solo debe contener letras.", "Vehicle make must contain only letters.");
  }
  if (f.model.trim().length < 1) {
    t("Escribe el modelo del coche.", "Enter the vehicle model.");
  }
  if (f.color.trim() && !LETTERS_RE.test(f.color.trim())) {
    t("El color solo debe contener letras.", "Color must contain only letters.");
  }

  // Textos del perfil social
  if (isJunk(f.objective, 10)) {
    t("Describe tu objetivo en la app (mínimo 10 caracteres).",
      "Describe your goal in the app (min. 10 characters).");
  }
  if (isJunk(f.description, 10)) {
    t("Escribe una descripción válida (mínimo 10 caracteres).",
      "Write a valid description (min. 10 characters).");
  }
  if (isJunk(f.music, 2)) {
    t("Escribe tu gusto musical.", "Enter your music taste.");
  }

  return e;
}
