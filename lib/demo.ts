// The demo copy (deploy-demo.yml sets NEXT_PUBLIC_DEMO_MODE=true): people try it with a shared dashboard account, so
// nobody may change that account's email or password, or ask for a new one, and every screen says it's a demo.
// Dr. Nibal's site never sets it.
export const DEMO_MODE = process.env.NEXT_PUBLIC_DEMO_MODE === "true";

export const DEMO_LOCKED = "هذه نسخة تجريبية للعرض: تغيير البريد الإلكتروني وكلمة السر متوقف فيها.";
