"use client";

import { useSession } from "next-auth/react";
import { Navbar } from "@/components/navbar";
import { Sidebar } from "@/components/sidebar";
import { LoadingSpinner } from "@/components/loading";

interface DashboardLayoutProps {
    children: React.ReactNode;
}

export function DashboardLayout({ children }: DashboardLayoutProps) {
    const { data: session, status } = useSession();

    if (status === "loading") {
        return (
            <div className="h-screen flex items-center justify-center">
                <LoadingSpinner size="lg" />
            </div>
        );
    }

    if (status === "unauthenticated") {
        window.location.href = "/auth/login";
        return null;
    }

    const user = {
        name: session?.user?.name || "User",
        email: session?.user?.email || "",
    };

    return (
        <div className="h-screen flex flex-col">
            <Navbar user={user} />
            <div className="flex flex-1 overflow-hidden">
                <Sidebar />
                <main className="flex-1 overflow-y-auto bg-muted/20">
                    <div className="container mx-auto py-6 px-4">
                        {children}
                    </div>
                </main>
            </div>
        </div>
    );
}
