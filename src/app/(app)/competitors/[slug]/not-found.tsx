"use client";

import Link from "next/link";
import { ChevronLeft, Building2 } from "lucide-react";

export default function CompetitorNotFound() {
  return (
    <div className="min-h-full flex flex-col items-center justify-center p-6 bg-[#F0FAFB]">
      <div className="w-16 h-16 bg-white rounded-2xl shadow-sm flex items-center justify-center mb-6">
        <Building2 className="w-8 h-8 text-gray-300" />
      </div>
      <h1 className="text-[24px] font-extrabold text-gray-900 tracking-tight mb-2">
        Competitor Not Found
      </h1>
      <p className="text-[14px] font-medium text-gray-500 mb-8 max-w-sm text-center">
        The competitor workspace you are looking for does not exist or has been removed.
      </p>
      <Link
        href="/competitors"
        className="flex items-center gap-2 px-5 py-2.5 bg-[#A05AFF] text-white text-[13px] font-bold rounded-xl hover:bg-[#A05AFF]/90 transition-colors shadow-sm"
      >
        <ChevronLeft className="w-4 h-4" />
        Back to Competitors Index
      </Link>
    </div>
  );
}
