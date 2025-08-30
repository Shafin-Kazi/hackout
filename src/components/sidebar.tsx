"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import {
    LayoutDashboard,
    FolderOpen,
    FileText,
    History,
    Settings,
    ChevronLeft,
    ChevronRight
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { useState } from "react";

const navigation = [
    {
        name: "Dashboard",
        href: "/dashboard",
        icon: LayoutDashboard,
    },
    {
        name: "My Projects",
        href: "/dashboard/projects",
        icon: FolderOpen,
    },
    {
        name: "Subsidy Requests",
        href: "/dashboard/subsidy-requests",
        icon: FileText,
    },
    {
        name: "Audit Logs",
        href: "/dashboard/audit-logs",
        icon: History,
    },
    {
        name: "Settings",
        href: "/dashboard/settings",
        icon: Settings,
    },
];

interface SidebarProps {
    className?: string;
}

export function Sidebar({ className }: SidebarProps) {
    const pathname = usePathname();
    const [isCollapsed, setIsCollapsed] = useState(false);

    return (
        <motion.div
            className={cn(
                "flex flex-col border-r bg-card h-screen sticky top-0 transition-all duration-300",
                isCollapsed ? "w-16" : "w-64",
                className
            )}
            animate={{ width: isCollapsed ? 64 : 256 }}
            transition={{ duration: 0.3 }}
        >
            {/* Sidebar Header */}
            <div className="flex items-center justify-between p-4 border-b">
                {!isCollapsed && (
                    <h2 className="text-lg font-semibold text-gradient-green">
                        Dashboard
                    </h2>
                )}
                <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => setIsCollapsed(!isCollapsed)}
                    className="h-8 w-8"
                >
                    {isCollapsed ? (
                        <ChevronRight className="h-4 w-4" />
                    ) : (
                        <ChevronLeft className="h-4 w-4" />
                    )}
                </Button>
            </div>

            {/* Navigation */}
            <nav className="flex-1 space-y-2 p-4">
                {navigation.map((item) => {
                    const isActive = pathname === item.href;
                    return (
                        <Link key={item.name} href={item.href}>
                            <motion.div
                                className={cn(
                                    "group flex items-center px-3 py-2 text-sm font-medium rounded-md transition-all duration-200",
                                    isActive
                                        ? "bg-gradient-green text-white shadow-lg"
                                        : "text-muted-foreground hover:text-foreground hover:bg-accent"
                                )}
                                whileHover={{ scale: 1.02 }}
                                whileTap={{ scale: 0.98 }}
                            >
                                <item.icon
                                    className={cn(
                                        "flex-shrink-0 h-5 w-5 transition-colors duration-200",
                                        isActive ? "text-white" : "text-muted-foreground group-hover:text-foreground"
                                    )}
                                />
                                {!isCollapsed && (
                                    <motion.span
                                        className="ml-3"
                                        initial={{ opacity: 0, x: -10 }}
                                        animate={{ opacity: 1, x: 0 }}
                                        exit={{ opacity: 0, x: -10 }}
                                        transition={{ duration: 0.2 }}
                                    >
                                        {item.name}
                                    </motion.span>
                                )}
                            </motion.div>
                        </Link>
                    );
                })}
            </nav>

            {/* Sidebar Footer */}
            <div className="border-t p-4">
                <div className={cn(
                    "flex items-center space-x-3",
                    isCollapsed && "justify-center"
                )}>
                    <div className="h-8 w-8 rounded-full bg-gradient-green flex items-center justify-center flex-shrink-0">
                        <span className="text-white font-medium text-xs">H2</span>
                    </div>
                    {!isCollapsed && (
                        <motion.div
                            initial={{ opacity: 0, x: -10 }}
                            animate={{ opacity: 1, x: 0 }}
                            exit={{ opacity: 0, x: -10 }}
                            transition={{ duration: 0.2 }}
                        >
                            <p className="text-xs font-medium">Green Hydrogen</p>
                            <p className="text-xs text-muted-foreground">Subsidy Platform</p>
                        </motion.div>
                    )}
                </div>
            </div>
        </motion.div>
    );
}
