import React from "react";

export default function WorkroomLoading() {
    return (
        <div className="flex h-screen w-full items-center justify-center bg-[#F8F9FD]">
            <div className="flex flex-col items-center gap-4">
                <div className="w-12 h-12 border-4 border-indigo-600/20 border-t-indigo-600 rounded-full animate-spin" />
                <span className="text-xs font-black text-indigo-600 uppercase tracking-[0.2em]">Initialising Workroom...</span>
            </div>
        </div>
    );
}
