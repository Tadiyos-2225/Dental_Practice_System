"use client";

import React from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

interface PaginationProps {
    currentPage: number;
    totalPages: number;
    pageSize: number;
    totalResults: number;
    onPageChange: (page: number) => void;
    onPageSizeChange: (size: number) => void;
}

export function Pagination({
    currentPage,
    totalPages,
    pageSize,
    totalResults,
    onPageChange,
    onPageSizeChange,
}: PaginationProps) {
    if (totalPages <= 0) return null;

    const startRecord = (currentPage - 1) * pageSize + 1;
    const endRecord = Math.min(currentPage * pageSize, totalResults);

    return (
        <div className="flex flex-wrap items-center justify-between gap-4 mt-6">
            <div className="text-xs font-bold text-gray-400 uppercase tracking-widest">
                Showing{" "}
                <span className="text-brand-dark">{totalResults === 0 ? 0 : startRecord}</span>–
                <span className="text-brand-dark">{endRecord}</span> of{" "}
                <span className="text-brand-dark">{totalResults}</span> results
            </div>

            <div className="flex items-center gap-3">
                <select
                    value={pageSize}
                    onChange={(e) => onPageSizeChange(Number(e.target.value))}
                    className="bg-white border border-gray-100 rounded-xl px-3 py-1.5 text-xs font-bold text-gray-600 outline-none"
                >
                    {[5, 10, 20, 50].map((n) => (
                        <option key={n} value={n}>
                            {n} per page
                        </option>
                    ))}
                </select>

                <div className="flex items-center gap-1 bg-white border border-gray-100 rounded-xl p-1">
                    <button
                        onClick={() => onPageChange(Math.max(1, currentPage - 1))}
                        disabled={currentPage === 1}
                        className="p-1.5 rounded-lg hover:bg-gray-50 disabled:opacity-30 transition-colors"
                    >
                        <ChevronLeft size={16} />
                    </button>

                    {Array.from({ length: totalPages }).map((_, i) => {
                        const page = i + 1;
                        // Only show first, last, and 2 pages around current page
                        if (
                            page === 1 ||
                            page === totalPages ||
                            (page >= currentPage - 1 && page <= currentPage + 1)
                        ) {
                            return (
                                <button
                                    key={page}
                                    onClick={() => onPageChange(page)}
                                    className={`min-w-[32px] h-8 rounded-lg text-xs font-bold transition-all ${currentPage === page
                                            ? "bg-black/85 text-white shadow-sm"
                                            : "text-gray-500 hover:bg-gray-50"
                                        }`}
                                >
                                    {page}
                                </button>
                            );
                        } else if (
                            (page === 2 && currentPage > 3) ||
                            (page === totalPages - 1 && currentPage < totalPages - 2)
                        ) {
                            return (
                                <span key={page} className="px-1 text-gray-400 text-xs">...</span>
                            );
                        }
                        return null;
                    }).filter((val, index, arr) => {
                        // Deduplicate dots
                        if (val?.type === 'span' && arr[index - 1]?.type === 'span') return false;
                        return val !== null;
                    })}

                    <button
                        onClick={() => onPageChange(Math.min(totalPages, currentPage + 1))}
                        disabled={currentPage === totalPages}
                        className="p-1.5 rounded-lg hover:bg-gray-50 disabled:opacity-30 transition-colors"
                    >
                        <ChevronRight size={16} />
                    </button>
                </div>
            </div>
        </div>
    );
}
