import Link from "next/link";
import { NotFoundLogger } from "@/components/titles/not-found-logger";

export default function NotFound() {
  return (
    <div className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center bg-white px-6 text-center">
      <p className="text-[56px] font-bold text-slate-200">404</p>
      <h1 className="mt-2 text-[20px] font-bold text-slate-900">없는 페이지예요</h1>
      <p className="mt-1 text-[14px] text-slate-600">주소가 바뀌었거나 지워졌을 수 있어요.</p>
      <Link href="/" className="mt-6 rounded-xl bg-blue-700 px-5 py-3 font-bold text-white">
        홈으로
      </Link>
      <NotFoundLogger />
    </div>
  );
}
