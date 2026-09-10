import { useEffect, useRef } from "react";
import { socketService } from "@/lib/socket";
import { useSession } from "next-auth/react";
import { toast } from "sonner";

export interface PaymentVerifiedEvent {
    razorpayPaymentId: string;
    amount: number;
    type: string;
    orderId?: string;
    proposalId?: string;
    timestamp: string;
}

export interface FundsReleasedEvent {
    orderId: string;
    milestoneId?: string;
    amount: number;
    projectTitle: string;
    timestamp: string;
}

interface UsePaymentSocketOptions {
    onPaymentVerified?: (event: PaymentVerifiedEvent) => void;
    onFundsReleased?: (event: FundsReleasedEvent) => void;
    onFundsCleared?: (event: any) => void;
}

/**
 * Connects to the /freelance socket namespace and joins the user's personal room
 * (`user:{userId}`). Fires callbacks when payment events arrive from the backend.
 *
 * Events listened to:
 *  - `payment:verified`     — emitted after a Razorpay payment is confirmed (client side)
 *  - `payment:funds_released` — emitted after escrow is released to the seller
 *  - `payment:funds_cleared`  — emitted when pending balance transitions to available (future)
 */
export function usePaymentSocket(options: UsePaymentSocketOptions = {}) {
    const { data: session } = useSession();
    // Using any to bypass local Socket type issues, socketService returns Socket
    const socketRef = useRef<any>(null);
    const optionsRef = useRef(options);
    optionsRef.current = options;

    useEffect(() => {
        const userId = session?.user?.id;
        if (!userId) return;

        const socket = socketService.getSocket('/freelance', (session as any).accessToken);
        socketRef.current = socket;

        const handleConnect = () => {
            socket.emit("join_user", { userId });
        };
        socket.on("connect", handleConnect);

        const handlePaymentVerified = (event: PaymentVerifiedEvent) => {
            toast.success("Payment confirmed!", {
                description: `Your payment has been verified and your order is now active.`,
            });
            optionsRef.current.onPaymentVerified?.(event);
        };

        const handleFundsReleased = (event: FundsReleasedEvent) => {
            const net = (event.amount / 100).toLocaleString("en-IN", {
                style: "currency",
                currency: "INR",
                maximumFractionDigits: 0,
            });
            toast.success(`₹${event.amount.toLocaleString()} released to your wallet`, {
                description: `Funds for "${event.projectTitle}" are now pending clearance.`,
            });
            optionsRef.current.onFundsReleased?.(event);
        };

        const handleFundsCleared = (event: any) => {
            toast.success("Funds cleared to your wallet!", {
                description: "Your pending balance has been moved to available balance.",
            });
            optionsRef.current.onFundsCleared?.(event);
        };

        socket.on("payment:verified", handlePaymentVerified);
        socket.on("payment:funds_released", handleFundsReleased);
        socket.on("payment:funds_cleared", handleFundsCleared);

        return () => {
            socket.off("connect", handleConnect);
            socket.off("payment:verified", handlePaymentVerified);
            socket.off("payment:funds_released", handleFundsReleased);
            socket.off("payment:funds_cleared", handleFundsCleared);
        };
    }, [session?.user?.id, (session as any)?.accessToken]);

    return socketRef.current;
}

