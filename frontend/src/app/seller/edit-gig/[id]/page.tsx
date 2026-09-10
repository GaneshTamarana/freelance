"use client";

import { useParams } from "next/navigation";
import GigFormWizard from "@/app/seller/components/GigFormWizard";

export default function EditGigPage() {
    const params = useParams();
    const id = params.id as string;
    return <GigFormWizard mode="edit" gigId={id} />;
}
