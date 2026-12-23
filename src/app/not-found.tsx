import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { HospitalLogo } from "@/components/brand/HospitalLogo";

export default function NotFoundPage() {
  return (
    <div className="min-h-screen bg-[#f4f7f9] dark:bg-[#0b1120] flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-8 text-center shadow-sm space-y-4">
        <HospitalLogo variant="mark" className="w-16 h-16 mx-auto" />
        <p className="font-mono text-5xl font-black text-teal-600 dark:text-teal-400">404</p>
        <h1 className="text-xl font-extrabold text-slate-900 dark:text-slate-50">
          الصفحة المطلوبة غير موجودة
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
          تأكد من صحة الرابط أو ارجع إلى لوحة التحكم الرئيسية لنظام إدارة المستشفى.
        </p>
        <Link
          href="/"
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-teal-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-teal-700 transition"
        >
          <ArrowRight className="w-4 h-4" />
          العودة إلى لوحة التحكم
        </Link>
      </div>
    </div>
  );
}
