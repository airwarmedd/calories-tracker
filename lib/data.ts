"use client";

import { createClient } from "@/lib/supabase-browser";
import type { Food, LogEntry, Profile, WeightEntry } from "@/lib/nutrition";

const sb = () => createClient();

export async function getUserId(): Promise<string | null> {
  const {
    data: { user },
  } = await sb().auth.getUser();
  return user?.id ?? null;
}

export async function getProfile(): Promise<Profile | null> {
  const {
    data: { user },
  } = await sb().auth.getUser();
  if (!user) return null;

  const { data } = await sb().from("profiles").select("*").eq("id", user.id).single();
  if (data) return data as Profile;

  // First login: create a default profile.
  const fallback: Profile = {
    id: user.id,
    name: user.email?.split("@")[0] ?? null,
    calorie_goal: 1350,
    protein_goal: 75,
    fibre_goal: 30,
    units: "kg",
  };
  await sb().from("profiles").insert(fallback);
  return fallback;
}

export async function updateProfile(patch: Partial<Profile>) {
  const id = await getUserId();
  if (!id) return;
  await sb().from("profiles").update(patch).eq("id", id);
}

export async function getFoods(): Promise<Food[]> {
  const id = await getUserId();
  const { data: foods } = await sb().from("foods").select("*").order("name");
  const { data: favs } = await sb().from("favorites").select("food_id").eq("user_id", id);
  const favSet = new Set((favs ?? []).map((f) => f.food_id));
  return (foods ?? []).map((f) => ({ ...f, is_favorite: favSet.has(f.id) })) as Food[];
}

export async function toggleFavorite(foodId: string, on: boolean) {
  const id = await getUserId();
  if (!id) return;
  if (on) await sb().from("favorites").insert({ user_id: id, food_id: foodId });
  else await sb().from("favorites").delete().eq("user_id", id).eq("food_id", foodId);
}

export async function saveFood(food: Partial<Food> & { name: string }) {
  const id = await getUserId();
  if (!id) return;
  if (food.id) {
    await sb().from("foods").update({
      name: food.name, serving: food.serving, calories: food.calories,
      protein: food.protein, carbs: food.carbs, fat: food.fat, fibre: food.fibre,
    }).eq("id", food.id).eq("user_id", id);
  } else {
    await sb().from("foods").insert({
      user_id: id, name: food.name, serving: food.serving ?? "1",
      calories: food.calories ?? 0, protein: food.protein ?? 0,
      carbs: food.carbs ?? 0, fat: food.fat ?? 0, fibre: food.fibre ?? 0,
    });
  }
}

export async function deleteFood(foodId: string) {
  const id = await getUserId();
  if (!id) return;
  await sb().from("foods").delete().eq("id", foodId).eq("user_id", id);
}

export async function getLogs(date: string): Promise<LogEntry[]> {
  const { data } = await sb().from("logs").select("*").eq("log_date", date).order("eaten_at");
  return (data ?? []) as LogEntry[];
}

export async function getLogsRange(from: string, to: string): Promise<LogEntry[]> {
  const { data } = await sb()
    .from("logs")
    .select("*")
    .gte("log_date", from)
    .lte("log_date", to)
    .order("log_date");
  return (data ?? []) as LogEntry[];
}

export async function addLog(entry: Omit<LogEntry, "id" | "user_id">) {
  const id = await getUserId();
  if (!id) return;
  await sb().from("logs").insert({ ...entry, user_id: id });
}

export async function updateLog(logId: string, patch: Partial<LogEntry>) {
  await sb().from("logs").update(patch).eq("id", logId);
}

export async function deleteLog(logId: string) {
  await sb().from("logs").delete().eq("id", logId);
}

export async function duplicateDay(from: string, to: string) {
  const id = await getUserId();
  if (!id) return;
  const rows = await getLogs(from);
  if (rows.length === 0) return;
  const copies = rows.map((r) => ({
    user_id: id, food_id: r.food_id, name: r.name, meal: r.meal,
    log_date: to, eaten_at: r.eaten_at, servings: r.servings,
    calories: r.calories, protein: r.protein, carbs: r.carbs, fat: r.fat, fibre: r.fibre,
  }));
  await sb().from("logs").insert(copies);
}

export async function getWeights(): Promise<WeightEntry[]> {
  const { data } = await sb().from("weights").select("*").order("log_date");
  return (data ?? []) as WeightEntry[];
}

export async function saveWeight(date: string, weightKg: number) {
  const id = await getUserId();
  if (!id) return;
  await sb().from("weights").upsert(
    { user_id: id, log_date: date, weight_kg: weightKg },
    { onConflict: "user_id,log_date" }
  );
}

export async function deleteWeight(weightId: string) {
  await sb().from("weights").delete().eq("id", weightId);
}
