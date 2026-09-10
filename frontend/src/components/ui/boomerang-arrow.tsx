import { cn } from "@/lib/utils";
import React from "react";

interface BoomerangArrowProps extends React.SVGProps<SVGSVGElement> {
    className?: string;
    direction?: "left" | "right";
}

export const CustomArrow = () => {

    return (
        <>
            <svg
                xmlns="http://www.w3.org/2000/svg"
                d="M 5 -9 L 8 0 L 5 8"
                viewBox="0 0 24 24"
                fill="#000"
                strokeWidth={1.5}
                stroke="none"
            />
        </>
    )
}

export const BoomerangArrow = ({ className, direction = "right", ...props }: BoomerangArrowProps) => {
    return (
        <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 24 24"
            fill="currentColor"
            stroke="none"
            className={cn(
                "transition-transform bg-transparent",
                direction === "left" && "rotate-180",
                className
            )}
            {...props}
        >
            {/* 
                Refined "Boomerang" / "Organic Arrowhead" shape based on user sketch.
                It has a curved back and a pointed tip, resembling a stylized guitar pick or curved triangle.
             */}
            <path d="M5.5 5.5A2.5 2.5 0 0 1 8.5 3c2.5 0 8 7.5 10.5 9a2 2 0 0 1 0 3c-2.5 1.5-8 9-10.5 9a2.5 2.5 0 0 1-4-3c1-2 2-5 2-6s-1-4-2-6a2.5 2.5 0 0 1 1-3.5z" />

            {/* Alternative smoother geometric curve if the above is too organic/wonky */}
            <path d="M6 4c0-1.1.9-2 2-2 1.5 0 7 6 11 9.1a1.5 1.5 0 0 1 0 2.4C15 16.6 9.5 22 8 22c-1.1 0-2-.9-2-2 0-3 1.5-6 1.5-8S6 7 6 4z" className="hidden" />
        </svg>
    );
};
