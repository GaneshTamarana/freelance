import React from "react";

interface WaterRippleCheckboxProps {
    checked: boolean;
    onChange: (checked: boolean) => void;
}

export function WaterRippleCheckbox({ checked, onChange }: WaterRippleCheckboxProps) {
    const handleClick = () => {
        onChange(!checked);
    };

    return (
        <div className="flex items-center justify-center relative">
            <button
                type="button"
                onClick={handleClick}
                className={`relative w-5 h-5 rounded border focus:outline-none flex items-center justify-center transition-all duration-200 select-none shadow-sm cursor-pointer z-10 ${
                    checked 
                        ? "bg-indigo-600 border-indigo-600" 
                        : "bg-white border-slate-400 hover:border-indigo-500"
                }`}
            >
                <svg
                    className={`w-3.5 h-3.5 text-white transition-all duration-200 transform ${
                        checked ? "scale-100 opacity-100" : "scale-0 opacity-0"
                    }`}
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={3.5}
                >
                    <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                </svg>
            </button>
        </div>
    );
}
