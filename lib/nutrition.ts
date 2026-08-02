export type Food = {
  id: string;
  user_id: string | null;
  name: string;
  serving: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fibre: number;
  is_favorite?: boolean;
};

export type Meal = "Breakfast" | "Lunch" | "Dinner" | "Snack";

export type LogEntry = {
  id: string;
  user_id: string;
  food_id: string | null;
  name: string;
  meal: Meal;
  log_date: string; // YYYY-MM-DD
  eaten_at: string | null; // HH:MM
  servings: number;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fibre: number;
};

export type WeightEntry = {
  id: string;
  user_id: string;
  log_date: string;
  weight_kg: number;
};

export type Profile = {
  id: string;
  name: string | null;
  calorie_goal: number;
  protein_goal: number;
  fibre_goal: number;
  units: "kg" | "lb";
};

export const MEALS: Meal[] = ["Breakfast", "Lunch", "Dinner", "Snack"];

export type Totals = { calories: number; protein: number; carbs: number; fat: number; fibre: number };

export function sumTotals(
  entries: { calories: number; protein: number; carbs: number; fat: number; fibre: number }[]
): Totals {
  return entries.reduce(
    (acc, e) => ({
      calories: acc.calories + e.calories,
      protein: acc.protein + e.protein,
      carbs: acc.carbs + e.carbs,
      fat: acc.fat + e.fat,
      fibre: acc.fibre + e.fibre,
    }),
    { calories: 0, protein: 0, carbs: 0, fat: 0, fibre: 0 }
  );
}

export function round(n: number, decimals = 0): number {
  const p = Math.pow(10, decimals);
  return Math.round(n * p) / p;
}

/** Scale a food's nutrition by servings. */
export function scale(food: Food, servings: number) {
  return {
    calories: round(food.calories * servings),
    protein: round(food.protein * servings, 1),
    carbs: round(food.carbs * servings, 1),
    fat: round(food.fat * servings, 1),
    fibre: round(food.fibre * servings, 1),
  };
}

/** Calorie bar color: green below target, orange 90-100%, red over. */
export function calorieColor(consumed: number, goal: number): string {
  if (goal <= 0) return "var(--accent)";
  const pct = consumed / goal;
  if (consumed > goal) return "var(--danger)";
  if (pct >= 0.9) return "var(--warn)";
  return "var(--accent)";
}

/** Green when goal reached, otherwise accent-dim. Used for protein and fibre. */
export function proteinColor(consumed: number, goal: number): string {
  return consumed >= goal && goal > 0 ? "var(--accent)" : "var(--accent-dim)";
}
export const fibreColor = proteinColor;

export function todayISO(): string {
  const d = new Date();
  return localISO(d);
}

export function localISO(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function nowHM(): string {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

export function prettyDate(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  const date = new Date(y, m - 1, d);
  return date.toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" });
}
