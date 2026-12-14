// ИИ (Gemini) подключается через свой сервер: backend/Code.gs в Google Apps Script.
// Ключ Gemini хранится на сервере, приложение знает только адрес и пароль (S.ai).
import { S, save } from './store.js';
import { targets } from './nutrition.js';

export const aiReady = () => !!(S.ai.url && S.ai.token);

// kind: 'photo' | 'recipe' | 'advice'. Ответ — JSON, формат описан в backend/Code.gs
export async function ask(kind, payload) {
  if (!aiReady()) throw new Error('ШІ не підключено');
  const r = await fetch(S.ai.url, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ token: S.ai.token, kind, payload }) });
  if (!r.ok) throw new Error('Сервер відповів ' + r.status);
  const j = await r.json(); if (j.error) throw new Error(j.error);
  S.stats.ai++; save(); return j;
}
// Коротко о человеке: это уходит в запрос вместо имени и лишних данных
export function persona() {
  const p = S.profile, t = targets();
  return { sex: p.sex, age: p.age, height: p.height, weight: p.weight, goal: p.goal, diet: p.diet, avoid: p.avoid, kcal: t.kcal, protein: t.p, fat: t.f, carbs: t.c };
}
// Сжимает фото до 1024 px и отдаёт base64 без префикса
export function shrink(file) {
  return new Promise((res, rej) => {
    const img = new Image(); img.onload = () => {
      const k = Math.min(1, 1024 / Math.max(img.width, img.height)), c = document.createElement('canvas');
      c.width = img.width * k; c.height = img.height * k; c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      res(c.toDataURL('image/jpeg', 0.8).split(',')[1]); URL.revokeObjectURL(img.src);
    }; img.onerror = rej; img.src = URL.createObjectURL(file);
  });
}
