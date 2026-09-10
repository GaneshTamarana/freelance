import { Metadata } from "next";
import { Suspense } from "react";
import PostProjectFlow from '@/app/client/components/PostProjectFlow';

export const metadata: Metadata = {
  title: "Post a Project | EDUPROVA Freelance",
  description: "Create a project and hire top freelancers. Define your requirements, budget, and timeline to get custom proposals from experts.",
};

export default function PostProjectPage() {
    return (
        <Suspense fallback={<div className="min-h-screen flex items-center justify-center font-bold text-gray-500">Loading flow...</div>}>
            <PostProjectFlow />
        </Suspense>
    );
}
