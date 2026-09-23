# Auth Visual Design Spec: Typography, Icons & Alignment

**Date:** 2026-09-22  
**Scope:** `apps/web/src/modules/auth/*`  
**Design Dials:** `DESIGN_VARIANCE: 6` | `MOTION_INTENSITY: 4` | `VISUAL_DENSITY: 3`  
**Foundations:** HeroUI v3 + Solar Linear Icons (`@solar-icons/react-perf`) + Persian Vazirmatn Typography

---

## 1. Objectives & Overview
Elevate the visual presentation, typography, icons, and alignment of the unified authentication card and auth shell:
- Introduce consistent Solar Linear icons across headers, fields, buttons, and state indicators.
- Use HeroUI v3 `InputGroup` (`variant="secondary"`) for phone and password fields.
- Improve Persian typography line-heights (`leading-relaxed`), numeric formatting (`tabular-nums font-mono dir="ltr"`), and tab labels.
- Perfect alignment, spacing rhythm (8px/16px/24px), and interactive states.

---

## 2. Component Specifications

### 2.1 Header & Brand Outer Shell (`_auth-shell.tsx`)
- **Brand Title:** Aligned right, with store bag icon `BagIcon` (`@solar-icons/react-perf/category/shopping/Linear`) alongside `{defaultStoreName}`, styled with `font-black text-lg`.
- **Return Link:** Aligned left, with `AltArrowLeftIcon` (`@solar-icons/react-perf/category/arrows/Linear`), styled with `text-xs font-bold text-muted transition-colors hover:text-foreground group flex items-center gap-1.5`.
- **Card Container:** `max-w-md w-full` with standard HeroUI `<Card>`.

### 2.2 Phone Field (`_phone-field.tsx`)
- Implement with HeroUI `TextField` + `InputGroup` (`variant="secondary"`).
- **Prefix:** `InputGroup.Prefix` containing `PhoneIcon` (`@solar-icons/react-perf/category/call/Linear`).
- **Input:** `InputGroup.Input` with `dir="ltr"` and numeric sanitization.
- **Label:** `Label` above input with `font-bold text-sm text-foreground`.

### 2.3 Password Field (`_auth-field.tsx`)
- Implement with HeroUI `TextField` + `InputGroup` (`variant="secondary"`).
- **Prefix:** `InputGroup.Prefix` containing `LockIcon` (`@solar-icons/react-perf/category/security/Linear`).
- **Input:** `InputGroup.Input` with `type={isVisible ? "text" : "password"}`.
- **Suffix:** Interactive toggle button `Button isIconOnly variant="ghost" size="sm"` with `EyeIcon` / `EyeClosedIcon` (`@solar-icons/react-perf/category/ui/Linear`).

### 2.4 Unified Auth Card (`unified-auth-card.tsx`)
- **Tabs:**
  - Tab 1: "ورود با پیامک" (streamlined from "ورود / ثبت‌نام با پیامک").
  - Tab 2: "ورود با رمز عبور".
- **OTP Verification Step 2:**
  - **Phone Display Banner:** Surface container `rounded-xl bg-surface-secondary/60 p-3 flex items-center justify-between gap-3`. Contains `PhoneIcon`, phone number with `font-mono tabular-nums tracking-wider text-sm font-bold text-foreground dir="ltr"`, and a compact "ویرایش شماره" button with `Pen2Icon` (`@solar-icons/react-perf/category/design-tools/Linear`).
  - **InputOTP:** Centered 6-slot group with `variant="secondary"`.
  - **Resend Row:**
    - Right: "کد را دریافت نکردید؟" with `text-xs text-muted`.
    - Left: When active countdown, `ClockCircleIcon` (`@solar-icons/react-perf/category/time/Linear`) + countdown in `font-mono tabular-nums text-xs font-semibold`. When expired, seamlessly displays the active button `Button variant="ghost" size="sm"` "ارسال مجدد کد".

---

## 3. Verification & Safety
- Full type-checking (`pnpm check-types`).
- Production web build (`pnpm -F web build`).
- Live browser inspection at `http://localhost:3000/auth` across OTP step 1, OTP step 2, and password tab.
