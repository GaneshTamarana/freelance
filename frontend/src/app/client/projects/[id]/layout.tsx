import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Project Details | EDUPROVA Freelance",
  description: "View project requirements, submit proposals, and collaborate with clients on EDUPROVA.",
};

export default function ProjectDetailsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
