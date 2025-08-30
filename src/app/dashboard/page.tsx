"use client";

import { motion } from "framer-motion";
import {
    DollarSign,
    Clock,
    CheckCircle,
    TrendingUp,
    Plus,
    ArrowUpRight
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { DashboardLayout } from "@/components/dashboard-layout";
import { mockSubsidyData } from "@/lib/data";
import { formatCurrency } from "@/lib/utils";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import Link from "next/link";

const statsCards = [
    {
        title: "Total Subsidies Received",
        value: mockSubsidyData.totalReceived,
        icon: DollarSign,
        color: "text-green-600",
        bg: "bg-green-100",
        format: "currency"
    },
    {
        title: "Pending Milestones",
        value: mockSubsidyData.pendingMilestones,
        icon: Clock,
        color: "text-orange-600",
        bg: "bg-orange-100",
        format: "number"
    },
    {
        title: "Verified Projects",
        value: mockSubsidyData.verifiedProjects,
        icon: CheckCircle,
        color: "text-blue-600",
        bg: "bg-blue-100",
        format: "number"
    },
    {
        title: "This Month Growth",
        value: 25,
        icon: TrendingUp,
        color: "text-purple-600",
        bg: "bg-purple-100",
        format: "percentage"
    }
];

export default function Dashboard() {
    const formatValue = (value: number, format: string) => {
        switch (format) {
            case "currency":
                return formatCurrency(value);
            case "percentage":
                return `${value}%`;
            default:
                return value.toString();
        }
    };

    return (
        <DashboardLayout>
            <div className="space-y-6">
                {/* Header */}
                <div className="flex justify-between items-center">
                    <div>
                        <motion.h1
                            className="text-3xl font-bold text-gradient-green"
                            initial={{ opacity: 0, y: -20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.5 }}
                        >
                            Dashboard
                        </motion.h1>
                        <motion.p
                            className="text-muted-foreground mt-2"
                            initial={{ opacity: 0, y: -10 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.5, delay: 0.1 }}
                        >
                            Welcome back! Here's your green hydrogen project overview.
                        </motion.p>
                    </div>
                    <Button className="bg-gradient-green hover:opacity-90" asChild>
                        <Link href="/dashboard/subsidy-requests">
                            <Plus className="h-4 w-4 mr-2" />
                            New Request
                        </Link>
                    </Button>
                </div>

                {/* Stats Cards */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                    {statsCards.map((stat, index) => (
                        <motion.div
                            key={stat.title}
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.5, delay: index * 0.1 }}
                        >
                            <Card className="hover:shadow-md transition-shadow duration-300">
                                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                                    <CardTitle className="text-sm font-medium">
                                        {stat.title}
                                    </CardTitle>
                                    <div className={`p-2 rounded-full ${stat.bg}`}>
                                        <stat.icon className={`h-4 w-4 ${stat.color}`} />
                                    </div>
                                </CardHeader>
                                <CardContent>
                                    <div className="text-2xl font-bold">
                                        {formatValue(stat.value, stat.format)}
                                    </div>
                                    <p className="text-xs text-muted-foreground">
                                        {stat.format === "percentage" ? "vs last month" : "all time"}
                                    </p>
                                </CardContent>
                            </Card>
                        </motion.div>
                    ))}
                </div>

                {/* Charts Section */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    {/* Subsidy Trend Chart */}
                    <motion.div
                        initial={{ opacity: 0, x: -50 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ duration: 0.8 }}
                    >
                        <Card>
                            <CardHeader>
                                <CardTitle>Subsidy Disbursement Trend</CardTitle>
                                <CardDescription>
                                    Monthly subsidy disbursements over the last 6 months
                                </CardDescription>
                            </CardHeader>
                            <CardContent>
                                <ResponsiveContainer width="100%" height={300}>
                                    <BarChart data={mockSubsidyData.monthlyTrend}>
                                        <CartesianGrid strokeDasharray="3 3" />
                                        <XAxis dataKey="month" />
                                        <YAxis />
                                        <Tooltip
                                            formatter={(value) => [formatCurrency(value as number), "Amount"]}
                                        />
                                        <Bar dataKey="amount" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                                    </BarChart>
                                </ResponsiveContainer>
                            </CardContent>
                        </Card>
                    </motion.div>

                    {/* Quick Actions */}
                    <motion.div
                        initial={{ opacity: 0, x: 50 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ duration: 0.8 }}
                    >
                        <Card>
                            <CardHeader>
                                <CardTitle>Quick Actions</CardTitle>
                                <CardDescription>
                                    Frequently used actions for your projects
                                </CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <Button variant="outline" className="w-full justify-start" asChild>
                                    <Link href="/dashboard/subsidy-requests">
                                        <Plus className="h-4 w-4 mr-2" />
                                        Submit New Subsidy Request
                                    </Link>
                                </Button>
                                <Button variant="outline" className="w-full justify-start" asChild>
                                    <Link href="/dashboard/projects">
                                        <CheckCircle className="h-4 w-4 mr-2" />
                                        View Project Status
                                    </Link>
                                </Button>
                                <Button variant="outline" className="w-full justify-start" asChild>
                                    <Link href="/dashboard/audit-logs">
                                        <TrendingUp className="h-4 w-4 mr-2" />
                                        Check Audit Logs
                                    </Link>
                                </Button>
                                <Button variant="outline" className="w-full justify-start" asChild>
                                    <Link href="/dashboard/settings">
                                        <ArrowUpRight className="h-4 w-4 mr-2" />
                                        Manage Settings
                                    </Link>
                                </Button>
                            </CardContent>
                        </Card>
                    </motion.div>
                </div>

                {/* Recent Activity */}
                <motion.div
                    initial={{ opacity: 0, y: 50 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.8, delay: 0.3 }}
                >
                    <Card>
                        <CardHeader>
                            <CardTitle>Recent Activity</CardTitle>
                            <CardDescription>
                                Latest updates on your green hydrogen projects
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            <div className="space-y-4">
                                <div className="flex items-center space-x-4 p-4 bg-green-50 dark:bg-green-950/20 rounded-lg">
                                    <div className="h-2 w-2 rounded-full bg-green-500"></div>
                                    <div className="flex-1">
                                        <p className="text-sm font-medium">Subsidy Payment Released</p>
                                        <p className="text-xs text-muted-foreground">
                                            Project Alpha milestone verified - $375,000 disbursed
                                        </p>
                                    </div>
                                    <span className="text-xs text-muted-foreground">2h ago</span>
                                </div>

                                <div className="flex items-center space-x-4 p-4 bg-blue-50 dark:bg-blue-950/20 rounded-lg">
                                    <div className="h-2 w-2 rounded-full bg-blue-500"></div>
                                    <div className="flex-1">
                                        <p className="text-sm font-medium">New Project Approved</p>
                                        <p className="text-xs text-muted-foreground">
                                            Industrial Hydrogen Facility Beta has been approved for subsidies
                                        </p>
                                    </div>
                                    <span className="text-xs text-muted-foreground">1d ago</span>
                                </div>

                                <div className="flex items-center space-x-4 p-4 bg-orange-50 dark:bg-orange-950/20 rounded-lg">
                                    <div className="h-2 w-2 rounded-full bg-orange-500"></div>
                                    <div className="flex-1">
                                        <p className="text-sm font-medium">Milestone Verification Pending</p>
                                        <p className="text-xs text-muted-foreground">
                                            Renewable H2 Initiative Gamma awaiting final verification
                                        </p>
                                    </div>
                                    <span className="text-xs text-muted-foreground">3d ago</span>
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                </motion.div>
            </div>
        </DashboardLayout>
    );
}
