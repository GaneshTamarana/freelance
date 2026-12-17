import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Project Details | FreelanceHub",
  description: "View project requirements, submit proposals, and collaborate with clients on FREELANCEHUB.",
};

export default function ProjectDetailsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
