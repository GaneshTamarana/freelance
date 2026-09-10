"use client";

import { useWorkroomActivities, useWorkroomStore } from "../../store/workroomStore";
import { Clock, FileText, ShieldCheck } from "lucide-react";
import { format } from "date-fns";

export default function ActivityFeed() {
    const activities = useWorkroomActivities();
    const activeMilestoneId = useWorkroomStore((s) => s.activeMilestoneId);

    const getActivityStyle = (type: string, text: string, user?: string) => {
        const lowerUser = user?.toLowerCase() || '';
        // If it starts with "Order", use green style
        if (text.startsWith("Order ")) {
            return { bg: 'bg-[#E6F4EB]', text: 'text-[#28A745]' };
        }
        if (lowerUser === 'system') {
            return { bg: 'bg-[#EAF2FF]', text: 'text-[#0066FF]' };
        }
        if (type === 'delivery' || lowerUser === 'freelancer') {
            return { bg: 'bg-[#F5EAFF]', text: 'text-[#9D4EDD]' };
        }
        return { bg: 'bg-[#F1F3F5]', text: 'text-[#5F6368]' };
    };

    const getIcon = (type: string, text: string, user?: string) => {
        const style = getActivityStyle(type, text, user);
        const iconClass = `w-3.5 h-3.5 ${style.text}`;

        if (text.startsWith("Order ")) {
            return <Clock className={iconClass} />;
        }
        if (user?.toLowerCase() === 'system') {
            return <ShieldCheck className={iconClass} />;
        }
        if (type === 'delivery' || user?.toLowerCase() === 'freelancer') {
            return <FileText className={iconClass} />;
        }
        return <Clock className={iconClass} />;
    };

    const renderActivityText = (activity: any) => {
        let userPart = "";
        let textPart = activity.text;

        if (activity.user) {
            userPart = activity.user;
        } else if (activity.text.startsWith("Order ")) {
            userPart = "Order";
            textPart = activity.text.substring(6); // remove "Order "
        }

        if (userPart) {
            const isSystem = userPart.toLowerCase() === 'system';
            return (
                <span className="text-[13px] text-gray-700 leading-normal font-medium">
                    <span className={`${isSystem ? 'text-[#0066FF]' : 'text-gray-900'} font-bold`}>{userPart}</span>
                    {" "}{textPart}
                </span>
            );
        }

        return <span className="text-[13px] text-gray-700 leading-normal font-medium">{textPart}</span>;
    };

    const filteredActivities = activeMilestoneId
        ? activities.filter(a => a.milestoneId === activeMilestoneId)
        : activities;

    return (
        <div className="space-y-5 pt-3 pl-6 sm:pl-8 pr-4">
            {filteredActivities.map((activity) => {
                const style = getActivityStyle(activity.type, activity.text, activity.user);
                const dateVal = activity.createdAt || activity.timestamp;

                return (
                    <div key={activity.id} className="flex items-start gap-4">
                        {/* Icon Circle */}
                        <div className={`w-8 h-8 rounded-full ${style.bg} flex items-center justify-center shrink-0 mt-0.5`}>
                            {getIcon(activity.type, activity.text, activity.user)}
                        </div>

                        {/* Text Block */}
                        <div className="flex flex-col gap-0.5">
                            {renderActivityText(activity)}
                            <span className="text-[11px] font-semibold text-gray-400">
                                {(() => {
                                    if (!dateVal) return "N/A";
                                    const d = new Date(dateVal);
                                    if (isNaN(d.getTime())) return "N/A";
                                    return `${format(d, 'MMM dd, yyyy')} • ${format(d, 'hh:mm a')}`;
                                })()}
                            </span>
                        </div>
                    </div>
                );
            })}
        </div>
    );
}
