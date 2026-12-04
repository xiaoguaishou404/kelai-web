import { useSyncExternalStore } from "react";
import { COMPETENCY_MODEL } from "./seed";
import type { CompetencyModel } from "./types";

const STORAGE_KEY = "colasoft-competency-models-v1";

const clone = <T,>(value: T): T => JSON.parse(JSON.stringify(value)) as T;

function loadModels(): CompetencyModel[] {
  if (typeof window === "undefined") return [clone(COMPETENCY_MODEL)];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [clone(COMPETENCY_MODEL)];
    const parsed = JSON.parse(raw) as CompetencyModel[];
    if (!Array.isArray(parsed) || !parsed.length) return [clone(COMPETENCY_MODEL)];
    return parsed;
  } catch {
    return [clone(COMPETENCY_MODEL)];
  }
}

let models: CompetencyModel[] = loadModels();
const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((listener) => listener());
}

function persist() {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(models));
  } catch {
    // 存储不可用时保持内存状态
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function getSnapshot() {
  return models;
}

export function useCompetencyModels() {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}

export function saveCompetencyModel(model: CompetencyModel) {
  models = models.some((item) => item.id === model.id)
    ? models.map((item) => (item.id === model.id ? clone(model) : item))
    : [...models, clone(model)];
  persist();
  emit();
}

export function deleteCompetencyModel(id: string) {
  models = models.filter((item) => item.id !== id);
  persist();
  emit();
}

export function today() {
  return new Date().toISOString().slice(0, 10);
}

export function nextVersion(version: string) {
  const match = /^V(\d+)\.(\d+)$/.exec(version);
  if (!match) return version;
  return `V${match[1]}.${Number(match[2]) + 1}`;
}
