# מסכמים ישיבה ומתקדמים לביצוע – יחידת למידה ל”נתיב”

יחידת למידה דיגיטלית של כ-10 דקות למנהלות ולמנהלים: לבחור ערוץ (ישיבה, שיחה קצרה או מייל), להגיע לישיבה מוכנים, ולנהל ולסכם אותה כך שתסתיים בהחלטה, משימה, אחראי ומועד. בסוף: בדיקת יישום של 4 שאלות ומשוב מילולי לפי תחומים.

- **קורס:** תכנות 3 · פרויקט אמצע · קבוצה 21
- **צוות:** נופר אטדגי ואופיר אמיר
- **לקוח:** חברת הייעוץ ”נתיב” (יערה לב, מנהלת הפיתוח הארגוני)

## הרצה
- **מקומית / GitHub Pages:** פותחים את `index.html` בדפדפן. היחידה עובדת במלואה גם בלי מערכת למידה; מעל בדיקת היישום מופיעה הודעה שהתשובות לא יישמרו.
- **Moodle:** מעלים את קובץ ה-ZIP (הקבצים בשורש, בלי תיקייה פנימית) כפעילות ”חבילת SCORM”.

## חיבור ל-LMS (SCORM 1.2)
- ספריית העזר pipwerks (`assets/vendor/pipwerks/scorm-api-wrapper.js`) – ללא שינוי בתוכן; שם הקובץ הומר לאותיות קטנות לפי הנחיות הקורס.
- שם הלומד: ”שלום ‹שם פרטי›”; בלי שם או מחוץ למערכת: ”שלום לכם”.
- כל שאלה נשלחת כאינטראקציה נפרדת (`Q1_meeting_prep_changes`, `Q2_decision_in_dialogue`, `Q3_summary_missing_details`, `Q4_task_instructions`); שליחה חוזרת מתווספת לפי `cmi.interactions._count`.
- ציון 0–100 משאלות 1–3 (מלאה 1, חלקית ½, שגויה 0) וסטטוס `completed`. מצב צפייה (review) – הודעה, בלי שליחה.
- המפרט המלא: `spec/scorm-spec.md` (בתיקיית התיעוד של הפרויקט).

## מבנה התיקייה
```
index.html            העמוד היחיד (HTML סמנטי, RTL)
imsmanifest.xml       מניפסט SCORM 1.2 – כל קבצי החבילה
css/styles.css        העיצוב (מעל Bootstrap)
js/app.js             כל ההתנהגות: תרגולים, טופס, משוב, צ'קליסט, SCORM
assets/
  images/             4 תמונות (נוצרו ב-ChatGPT) + favicon.svg
  files/              meeting-templates.docx – תבניות זימון וסיכום להורדה
  fonts/              Heebo ו-Assistant (woff2 מקומיים, SIL OFL)
  vendor/bootstrap/   Bootstrap 5.3.2 RTL (MIT)
  vendor/pipwerks/    SCORM API wrapper (pipwerks)
```

## טכנולוגיה ונגישות
- HTML, CSS ו-JavaScript רגיל, Bootstrap 5.3.2 RTL – הכול מקומי, בלי CDN.
- WCAG 2.1 AA: נבדק ב-axe-core (0 הפרות), ניווט מקלדת, הודעות שגיאה עם קישור לשדה, `aria-live` למשוב, כבוד ל-`prefers-reduced-motion`.
- רספונסיבי: נבדק ב-1366 / 768 / 390 / 360.

## קרדיטים
Bootstrap (MIT) · גופנים Heebo ו-Assistant (SIL OFL) · pipwerks SCORM API Wrapper (MIT) · התמונות נוצרו באמצעות ChatGPT.
