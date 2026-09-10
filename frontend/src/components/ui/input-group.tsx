import * as React from "react"

import { cn } from "@/lib/utils"
import { Input } from "@/components/ui/input"

const InputGroup = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
    ({ className, ...props }, ref) => {
        return (
            <div
                ref={ref}
                className={cn("flex items-center rounded-md border border-input ring-offset-background focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-2", className)}
                {...props}
            />
        )
    }
)
InputGroup.displayName = "InputGroup"

const InputGroupInput = React.forwardRef<HTMLInputElement, React.ComponentProps<typeof Input>>(
    ({ className, ...props }, ref) => {
        return (
            <Input
                ref={ref}
                className={cn("border-0 focus-visible:ring-0 focus-visible:ring-offset-0", className)}
                {...props}
            />
        )
    }
)
InputGroupInput.displayName = "InputGroupInput"

const InputGroupAddon = React.forwardRef<
    HTMLDivElement,
    React.HTMLAttributes<HTMLDivElement> & { align?: "inline-start" | "inline-end" }
>(({ className, align = "inline-start", ...props }, ref) => {
    return (
        <div
            ref={ref}
            className={cn(
                "flex items-center px-3 text-sm text-muted-foreground bg-muted h-10",
                align === "inline-end" ? "border-l" : "border-r",
                className
            )}
            {...props}
        />
    )
})
InputGroupAddon.displayName = "InputGroupAddon"

const InputGroupText = React.forwardRef<HTMLSpanElement, React.HTMLAttributes<HTMLSpanElement>>(
    ({ className, ...props }, ref) => {
        return <span ref={ref} className={cn("font-medium", className)} {...props} />
    }
)
InputGroupText.displayName = "InputGroupText"

export { InputGroup, InputGroupInput, InputGroupAddon, InputGroupText }
