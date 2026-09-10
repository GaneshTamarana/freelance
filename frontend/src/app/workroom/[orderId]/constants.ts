import { OrderDetails, Message, ActivityLog } from "./types";

export const MOCK_ORDER: OrderDetails = {
    orderId: "ORD-102938",
    projectTitle: "E-commerce App Design - Premium Fashion Brand",
    clientName: "Sarah Miller",
    clientAvatar: "https://i.pravatar.cc/150?u=sarah",
    freelancerName: "Ganesh Tamarana",
    freelancerAvatar: "https://i.pravatar.cc/150?u=ganesh",
    budget: "₹15,000",
    deadline: "2026-04-15T18:00:00Z",
    status: "active",
    milestones: [
        {
            id: "M1",
            title: "Project Discovery & Requirements",
            description: "Defining user personas, user flows and design direction.",
            status: "completed",
            dueDate: "2026-03-20",
            amount: "₹3,000"
        },
        {
            id: "M2",
            title: "UI/UX Mockups - 1st Draft",
            description: "Creating the first set of high-fidelity screens for the homepage and product listing.",
            status: "in-progress",
            dueDate: "2026-03-30",
            amount: "₹6,000"
        },
        {
            id: "M3",
            title: "Final Design & Interactive Prototype",
            description: "Finalizing all screens and creating a clickable prototype forhandoff.",
            status: "pending",
            dueDate: "2026-04-10",
            amount: "₹6,000"
        }
    ]
};

export const MOCK_MESSAGES: Message[] = [
    {
        id: "MSG1",
        senderId: "client1",
        senderName: "Sarah Miller",
        role: "client",
        text: "Hi Ganesh! Excited to get started on the fashion brand designs. Did you receive the brand guidelines I sent via email?",
        timestamp: "2026-03-16T10:00:00Z",
        milestoneId: "M1"
    },
    {
        id: "MSG2",
        senderId: "ganesh",
        senderName: "Ganesh Tamarana",
        role: "freelancer",
        text: "Yes, Sarah! I've reviewed them. The minimalist approach you're aiming for aligns perfectly with my style. I've started on the user flows already.",
        timestamp: "2026-03-16T10:05:00Z",
        milestoneId: "M1"
    },
    {
        id: "MSG3",
        senderId: "client1",
        senderName: "Sarah Miller",
        role: "client",
        text: "Great to hear. I've uploaded a few moodboard images here as well for inspiration.",
        timestamp: "2026-03-16T10:10:00Z",
        attachments: [
            { id: "A1", name: "Fashion_Moodboard_1.jpg", size: "2.4 MB", type: "image/jpeg", url: "#" },
            { id: "A2", name: "Color_Palette_Ref.png", size: "1.1 MB", type: "image/png", url: "#" }
        ]
    }
];

export const MOCK_ACTIVITY: ActivityLog[] = [
    { id: "AL1", type: "system", text: "Order created successfully", timestamp: "2026-03-15T14:00:00Z" },
    { id: "AL2", type: "milestone", text: "Milestone 1: Project Discovery marked as complete", timestamp: "2026-03-15T16:30:00Z", user: "Sarah Miller", milestoneId: "M1" },
    { id: "AL3", type: "message", text: "Sarah Miller sent a new message", timestamp: "2026-03-16T10:00:00Z", milestoneId: "M1" },
    { id: "AL4", type: "message", text: "Ganesh Tamarana replied", timestamp: "2026-03-16T10:05:00Z", milestoneId: "M1" }
];
