"use client";

import { useState } from "react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Pipette } from "lucide-react";
import { cn } from "@/lib/utils";

interface ColorPickerProps {
    value?: string;
    defaultValue?: string;
    onValueChange?: (value: string) => void;
    className?: string; // Add className prop
}

export function ColorPicker({ value, defaultValue, onValueChange, className }: ColorPickerProps) {
    const [color, setColor] = useState(value || defaultValue || "#000000");

    const handleChange = (newColor: string) => {
        setColor(newColor);
        onValueChange?.(newColor);
    };

    return (
        <Popover>
            <PopoverTrigger asChild>
                <Button
                    variant="outline"
                    className={cn("w-10 h-10 p-0 rounded-md border shadow-sm", className)}
                    style={{ backgroundColor: color }}
                >
                    <span className="sr-only">Pick a color</span>
                </Button>
            </PopoverTrigger>
            <PopoverContent className="w-64">
                <div className="flex flex-col gap-4">
                    <div className="flex gap-2">
                        <Input
                            type="color"
                            value={color}
                            onChange={(e) => handleChange(e.target.value)}
                            className="w-10 h-10 p-0 border-0 rounded-md cursor-pointer"
                        />
                        <Input
                            type="text"
                            value={color}
                            onChange={(e) => handleChange(e.target.value)}
                            className="flex-1"
                        />
                    </div>
                    {/* Add preset colors if needed */}
                </div>
            </PopoverContent>
        </Popover>
    );
}
