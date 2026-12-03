"use client";

import { useMemo, useState } from "react";

const REFLECTION_PROMPTS = [
  {
    id: "understood",
    label: "מה הבנתי השבוע?",
    placeholder: "רעיון אחד שהתבהר לי...",
  },
  {
    id: "noticed",
    label: "מה ניסיתי או שמתי לב אליו?",
    placeholder: "שיחה, תרגול או רגע קטן ששמתי לב אליו...",
  },
  {
    id: "carry",
    label: "מה ארצה לקחת איתי לשבוע הבא?",
    placeholder: "בחירה קטנה, גבול או תרגול שאפשר לנסות...",
  },
] as const;

type ReflectionId = (typeof REFLECTION_PROMPTS)[number]["id"];
type ReflectionValues = Record<ReflectionId, string>;

const EMPTY_VALUES: ReflectionValues = {
  understood: "",
  noticed: "",
  carry: "",
};

export function PrivateWeeklyReflection() {
  const [values, setValues] = useState<ReflectionValues>(EMPTY_VALUES);
  const [status, setStatus] = useState<"idle" | "copied" | "error">("idle");

  const hasContent = Object.values(values).some((value) => value.trim());
  const summary = useMemo(
    () =>
      REFLECTION_PROMPTS.map(({ id, label }) => {
        const answer = values[id].trim() || "—";
        return `${label}\n${answer}`;
      }).join("\n\n"),
    [values]
  );

  async function copyReflection() {
    if (!hasContent) return;
    try {
      await navigator.clipboard.writeText(summary);
      setStatus("copied");
    } catch {
      setStatus("error");
    }
  }

  function clearReflection() {
    setValues(EMPTY_VALUES);
    setStatus("idle");
  }

  return (
    <section
      className="mt-8 rounded-3xl border border-border bg-muted/50 p-6 shadow-sm sm:p-8"
      aria-labelledby="private-weekly-reflection-title"
    >
      <div className="mb-6 max-w-2xl">
        <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-brand-600 dark:text-primary">
          עצירה קצרה, בלי ציון
        </p>
        <h2
          id="private-weekly-reflection-title"
          className="text-2xl font-bold text-zinc-900 dark:text-white"
        >
          סיכום שבועי פרטי
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-zinc-600 dark:text-zinc-300">
          הכתיבה נשארת רק במסך הזה: היא אינה נשמרת בחשבון, אינה נשלחת ל-AI
          ונמחקת ברענון או ביציאה. אפשר לענות רק על מה שמועיל עכשיו.
        </p>
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        {REFLECTION_PROMPTS.map(({ id, label, placeholder }) => (
          <label key={id} className="block">
            <span className="mb-2 block text-sm font-semibold text-zinc-800 dark:text-zinc-100">
              {label}
            </span>
            <textarea
              value={values[id]}
              onChange={(event) => {
                setValues((current) => ({
                  ...current,
                  [id]: event.target.value,
                }));
                setStatus("idle");
              }}
              maxLength={500}
              rows={5}
              placeholder={placeholder}
              className="w-full resize-y rounded-xl border border-border bg-card p-3 text-sm leading-relaxed text-foreground outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/15"
            />
          </label>
        ))}
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={copyReflection}
          disabled={!hasContent}
          className="inline-flex min-h-11 items-center rounded-full bg-brand-500 px-6 text-sm font-semibold text-white transition-colors hover:bg-brand-600 disabled:cursor-not-allowed disabled:opacity-45"
        >
          להעתיק לעצמי
        </button>
        <button
          type="button"
          onClick={clearReflection}
          disabled={!hasContent}
          className="inline-flex min-h-11 items-center rounded-xl border border-zinc-300 bg-white px-5 text-sm font-medium text-zinc-700 hover:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-45 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800"
        >
          לנקות
        </button>
        <p className="text-sm text-zinc-600 dark:text-zinc-300" role="status" aria-live="polite">
          {status === "copied"
            ? "הסיכום הועתק. עכשיו אפשר לשמור אותו במקום פרטי שבחרת."
            : status === "error"
              ? "הדפדפן לא אפשר העתקה. אפשר לסמן את הטקסט ולהעתיק ידנית."
              : "אין חובה למלא את כל השדות."}
        </p>
      </div>
    </section>
  );
}
