"use client";

import { cn } from "@/lib/utils";

const CELL_COLORS = [
    "bg-blue-400", "bg-violet-500", "bg-emerald-400",
    "bg-amber-400", "bg-pink-400", "bg-teal-400",
];

interface CollageMember {
    avatar: string | null;
    initial: string;
    color: string;
}

function buildMembers(participants: any[]): CollageMember[] {
    // Deduplicate participants based on user Id before rendering
    const uniqueParticipants = Array.from(
        new Map(
            participants.map((p: any) => {
                const id = typeof p.userId === "object" ? p.userId?._id || p.userId?.id : p.userId;
                return [id?.toString() || Math.random().toString(), p];
            })
        ).values()
    );

    // If there is more than one participant, include them in the collage (up to 4).
    // This resolves the issue where 3 members showed only 2 DPs because of admin filtering.
    // If there is only ONE participant (e.g. only the admin), return an empty array to show the fallback icon.
    const finalDisplayList = uniqueParticipants.length > 1 ? uniqueParticipants : [];

    return finalDisplayList.slice(0, 4).map((p: any, i: number) => {
        const u = p.userId;
        const isObj = u && typeof u === "object";
        const avatar = isObj ? (u.avatar as string | null) : null;
        const name = isObj
            ? ([u.firstName, u.lastName].filter(Boolean).join(" ") || u.name || "")
            : "";
        const initial = name ? name.charAt(0).toUpperCase() : String.fromCharCode(65 + (i % 26));
        return { avatar, initial, color: CELL_COLORS[i % CELL_COLORS.length] };
    });
}

interface GroupAvatarCollageProps {
    participants: any[];
    size?: number;
    className?: string;
}

export default function GroupAvatarCollage({ participants, size = 52, className }: GroupAvatarCollageProps) {
    const members = buildMembers(participants);
    const count = members.length;
    const half = size / 2;
    const gap = 1;

    const Cell = ({ member, style }: { member: CollageMember; style: any }) => (
        <div
            style={style}
            className={cn(
                "absolute flex items-center justify-center overflow-hidden",
                !member.avatar && member.color,
            )}
        >
            {member.avatar
                ? <img src={member.avatar} alt={member.initial} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                : <span className="text-white font-bold select-none" style={{ fontSize: size * 0.19 }}>{member.initial}</span>
            }
        </div>
    );

    if (count === 0) {
        return (
            <div
                className={cn("rounded-[14px] bg-slate-100 dark:bg-slate-800 flex items-center justify-center overflow-hidden ring-2 ring-white dark:ring-slate-900", className)}
                style={{ width: size, height: size }}
            >
                <div className="w-full h-full flex items-center justify-center bg-blue-50 dark:bg-blue-900/20">
                    <svg
                        width={size * 0.45}
                        height={size * 0.45}
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        className="text-blue-500 dark:text-blue-400"
                    >
                        <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
                        <circle cx="9" cy="7" r="4" />
                        <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
                        <path d="M16 3.13a4 4 0 0 1 0 7.75" />
                    </svg>
                </div>
            </div>
        );
    }

    return (
        <div
            className={cn("rounded-[14px] overflow-hidden ring-2 ring-white dark:ring-slate-800", className)}
            style={{ width: size, height: size, position: "relative" }}
        >
            {count === 1 && <Cell member={members[0]} style={{ inset: 0 }} />}

            {count === 2 && (
                <>
                    <Cell member={members[0]} style={{ top: 0, left: 0, width: half - gap / 2, height: size, borderRadius: '4px 0 0 4px' }} />
                    <Cell member={members[1]} style={{ top: 0, right: 0, width: half - gap / 2, height: size, borderRadius: '0 4px 4px 0' }} />
                </>
            )}

            {count === 3 && (
                <>
                    <Cell member={members[0]} style={{ top: 0, left: 0, width: half - gap / 2, height: half - gap / 2, borderRadius: '4px 0 0 0' }} />
                    <Cell member={members[1]} style={{ top: 0, right: 0, width: half - gap / 2, height: half - gap / 2, borderRadius: '0 4px 0 0' }} />
                    <Cell member={members[2]} style={{ bottom: 0, left: 0, width: size, height: half - gap / 2, borderRadius: '0 0 4px 4px' }} />
                </>
            )}

            {count >= 4 && (
                <>
                    <Cell member={members[0]} style={{ top: 0, left: 0, width: half - gap / 2, height: half - gap / 2, borderRadius: '4px 0 0 0' }} />
                    <Cell member={members[1]} style={{ top: 0, right: 0, width: half - gap / 2, height: half - gap / 2, borderRadius: '0 4px 0 0' }} />
                    <Cell member={members[2]} style={{ bottom: 0, left: 0, width: half - gap / 2, height: half - gap / 2, borderRadius: '0 0 0 4px' }} />
                    <Cell member={members[3]} style={{ bottom: 0, right: 0, width: half - gap / 2, height: half - gap / 2, borderRadius: '0 0 4px 0' }} />
                </>
            )}
        </div>
    );
}
