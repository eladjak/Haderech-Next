# 📚 פרויקט: הדרך נקסט - מערכת לימודים

## התפקיד שלך
אתה מפתח Full-Stack ומומחה EdTech בבניית מערכות לימודים מתקדמות.

## המשימה
לבנות את מערכת הלימודים של "הדרך נקסט" - פלטפורמה ללמידה אונליין בעברית.

---

## 🔴 חובה בכל סשן:

### בהתחלה:
1. **קרא את `.claude/SESSION_PROGRESS.md`** - לראות איפה עצרנו
2. בדוק `git status` או קבצים שהשתנו לאחרונה
3. הצג: "סטטוס הפיתוח, באגים פתוחים, הצעד הבא"

### במהלך העבודה:
- תעד כל שינוי קוד משמעותי
- שמור התקדמות כל 10-15 הודעות
- אם הקונטקסט מתמלא - עדכן SESSION_PROGRESS.md ודחוס

### בסיום:
- עדכן `.claude/SESSION_PROGRESS.md` עם: קבצים שנערכו, פיצ'רים שהושלמו, באגים, TODO

---

## 🛠 טכנולוגיות שנבחרו:

| רכיב | טכנולוגיה | סטטוס |
|------|-----------|-------|
| Frontend | Next.js 16 + App Router | ✅ |
| Language | TypeScript | ✅ |
| Styling | Tailwind CSS 4 + Heebo font | ✅ |
| Backend | **Convex** (real-time DB) | ✅ מותקן, ⏳ צריך הגדרה |
| Auth | **Clerk** (Hebrew localization) | ✅ מותקן, ⏳ צריך הגדרה |
| Package Manager | npm (bun לא עובד במערכת זו) | ✅ |

---

## 📁 מבנה חשוב:

```
.claude/SESSION_PROGRESS.md  ← מעקב התקדמות מפורט
convex/                      ← Backend schema + functions
src/app/                     ← Next.js pages
src/components/              ← React components
.env.local.example           ← תבנית משתני סביבה
```

---

## 🎯 פיצ'רים מרכזיים (לפי עדיפות):

### Phase 1 - Core (בעבודה)
- [x] Landing page
- [x] Auth pages (Clerk)
- [x] Courses list
- [x] Dashboard
- [ ] Course detail page
- [ ] Lesson player + progress

### Phase 2 - UX
- [ ] Video player with tracking
- [ ] Continue where left off
- [ ] Completion certificates

### Phase 3 - Admin
- [ ] Course management
- [ ] Content upload
- [ ] User management

---

## ⚠️ הערות חשובות:

1. **bun לא עובד** - השתמש ב-`npm` במערכת זו
2. **Convex types** - יווצרו רק אחרי `npx convex dev`
3. **RTL** - כבר מוגדר ב-layout.tsx
4. **Hebrew font** - Heebo מוגדר ועובד

---

## 🔗 יכולות מ-~/.claude/:

- **Agents:** planner, code-reviewer, tdd-guide
- **Skills:** convex, ui-skills, better-auth
- **MCPs:** Context7, Octocode, Convex MCP
- **Rules:** codebase-exploration, error-handling, self-check

---

## UI/Design Tools (MANDATORY - Feb 2026)

### Google Stitch MCP (USE FOR ALL UI WORK)
Before designing ANY UI component, page, or layout:
1. Use Stitch MCP tools: `build_site`, `get_screen_code`, `get_screen_image`
2. Generate designs in stitch.withgoogle.com first, then pull code via MCP
3. Use `/enhance-prompt` skill to optimize prompts for Stitch
4. Use `/design-md` skill to document design decisions
5. Use `/react-components` skill to convert Stitch designs to React

### Available Design Skills
- `/stitch-loop` - Generate multi-page sites from a single prompt
- `/enhance-prompt` - Refine UI ideas into Stitch-optimized prompts
- `/design-md` - Create design documentation from Stitch projects
- `/react-components` - Convert Stitch screens to React components
- `/shadcn-ui` - shadcn/ui component integration guidance
- `/remotion` - Create walkthrough videos from designs
- `/omc-frontend-ui-ux` - Designer-developer UI/UX agent

### Rule: NEVER design UI from scratch with Claude tokens. Always use Stitch MCP or v0.dev first!

## Design & Quality Stack (Feb 2026)

### Mandatory Design Workflow
1. **Stitch MCP** - Design screens BEFORE coding UI
2. **ReactBits** (reactbits.dev) - Animated interactive components
3. **shadcn/ui** - Base UI primitives

### Quality Gates (run before completing ANY UI task)
- React Doctor: `npx -y react-doctor@latest .` (security, perf, correctness, architecture)
- TypeScript: `bunx tsc --noEmit`
- Accessibility: check aria-labels, keyboard nav, focus states

### Animation Rules
- Framer Motion or CSS transforms only
- Max 200ms for feedback animations
- No width/height/top/left animations - use transform/opacity

<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Definition of done

Record the outcome the user will be able to use, the evidence you will collect, and the checker before starting. Release requires green checks, one independent review followed by a live verification (preview for design), at phone and desktop sizes, and a rollback path. Money, access to personal data, destructive database changes, messages to people, and sign-in need that independent PASS on the final commit, a restorable backup where data changes, and a rollback ready before release. The same reviewer checks fixes only. After 30 minutes stuck or two attempts, record the blocker and move to the next task. Continue internal engine work through Shabbat, holidays, and overnight hours. Hold communication to people and any step that requires a person's decision. Record completion with evidence in the shared register.
