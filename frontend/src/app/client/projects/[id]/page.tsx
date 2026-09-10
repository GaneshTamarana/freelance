"use client";

import React, { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { useSession } from "next-auth/react";
import { freelanceApi } from "@/lib/freelance-api";
import { Loader2 } from "lucide-react";
import ProjectDashboard from "@/app/_shared/ProjectDashboard";
import FreelancerProjectView from "@/app/seller/project/[id]/page";
import { ProjectDashboardSkeleton } from "@/components/skeletons/variants/ProjectDashboardSkeleton";

export default function ProjectDetailsPage() {
    const params = useParams();
    const id = params.id as string;
    const { data: session, status } = useSession();

    const [project, setProject] = useState<any>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        window.scrollTo(0, 0);
        const fetchProject = async () => {
            try {
                const data = await freelanceApi.getProject(id);
                setProject(data);
            } catch (err) {
                console.error("Error loading project brief:", err);
            } finally {
                setLoading(false);
            }
        };

        if (id) {
            fetchProject();
        }
    }, [id]);

    if (status === "loading" || loading) {
        return <ProjectDashboardSkeleton />;
    }

    const currentUserId = session?.user?.id || (session?.user as any)?._id;
    const projectClientId = typeof project?.clientId === "object" ? project?.clientId?._id : project?.clientId;

    // Check if the active user is the client who created/owns this project brief
    const isProjectOwner = currentUserId && projectClientId && currentUserId === projectClientId;

    if (isProjectOwner) {
        // Owner view: manage briefs, incoming proposals, hire milestones
        return <ProjectDashboard projectId={id} />;
    }

    // Bidder/Freelancer view: details, bid/milestones submission form
    return <FreelancerProjectView />;
}
