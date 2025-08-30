"use client";

import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Plus, Search, Filter, Eye, MoreHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { DashboardLayout } from "@/components/dashboard-layout";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { formatCurrency, formatDate } from "@/lib/utils";
import { SubsidyRequestForm } from "@/components/subsidy-request-form";

interface Project {
    _id: string;
    title: string;
    description: string;
    status: string;
    estimatedCost: number;
    requestedSubsidy: number;
    createdAt: string;
    category: string;
    timeline: {
        startDate: string;
        endDate: string;
        milestones: Array<{
            title: string;
            description: string;
            status: string;
        }>;
    };
}

const getStatusColor = (status: string) => {
    switch (status) {
        case 'approved':
            return 'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400';
        case 'pending':
        case 'submitted':
            return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-400';
        case 'rejected':
            return 'bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400';
        case 'draft':
            return 'bg-gray-100 text-gray-800 dark:bg-gray-900/20 dark:text-gray-400';
        case 'subsidy_released':
            return 'bg-blue-100 text-blue-800 dark:bg-blue-900/20 dark:text-blue-400';
        default:
            return 'bg-gray-100 text-gray-800 dark:bg-gray-900/20 dark:text-gray-400';
    }
};

const getStatusText = (status: string) => {
    switch (status) {
        case 'approved':
            return 'Approved';
        case 'pending':
            return 'Pending Review';
        case 'submitted':
            return 'Submitted';
        case 'rejected':
            return 'Rejected';
        case 'draft':
            return 'Draft';
        case 'subsidy_released':
            return 'Subsidy Released';
        default:
            return status.charAt(0).toUpperCase() + status.slice(1);
    }
};

export default function Projects() {
    const [searchTerm, setSearchTerm] = useState("");
    const [statusFilter, setStatusFilter] = useState("all");
    const [projects, setProjects] = useState<Project[]>([]);
    const [loading, setLoading] = useState(true);
    const [isDialogOpen, setIsDialogOpen] = useState(false);

    // Fetch projects from API
    useEffect(() => {
        fetchProjects();
    }, []);

    const fetchProjects = async () => {
        try {
            const response = await fetch('/api/projects');
            if (response.ok) {
                const data = await response.json();
                setProjects(data.projects);
            } else {
                console.error('Failed to fetch projects');
            }
        } catch (error) {
            console.error('Error fetching projects:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleProjectSubmit = () => {
        // Refresh projects after submission
        fetchProjects();
        setIsDialogOpen(false);
    };

    const filteredProjects = projects.filter((project) => {
        const matchesSearch = project.title.toLowerCase().includes(searchTerm.toLowerCase());
        const matchesStatus = statusFilter === "all" || project.status === statusFilter;
        return matchesSearch && matchesStatus;
    });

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
                            My Projects
                        </motion.h1>
                        <motion.p
                            className="text-muted-foreground mt-2"
                            initial={{ opacity: 0, y: -10 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.5, delay: 0.1 }}
                        >
                            Manage your green hydrogen projects and track subsidy status.
                        </motion.p>
                    </div>

                    <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                        <DialogTrigger asChild>
                            <Button className="bg-gradient-green hover:opacity-90">
                                <Plus className="h-4 w-4 mr-2" />
                                New Project
                            </Button>
                        </DialogTrigger>
                        <DialogContent className="max-w-2xl">
                            <DialogHeader>
                                <DialogTitle>Request New Subsidy</DialogTitle>
                                <DialogDescription>
                                    Submit a new green hydrogen project for subsidy consideration.
                                </DialogDescription>
                            </DialogHeader>
                            <SubsidyRequestForm onSubmit={handleProjectSubmit} onClose={() => setIsDialogOpen(false)} />
                        </DialogContent>
                    </Dialog>
                </div>

                {/* Filters */}
                <motion.div
                    className="flex flex-col sm:flex-row gap-4"
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5, delay: 0.2 }}
                >
                    <div className="relative flex-1">
                        <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                        <Input
                            placeholder="Search projects..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="pl-10"
                        />
                    </div>

                    <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                            <Button variant="outline">
                                <Filter className="h-4 w-4 mr-2" />
                                Filter by Status
                            </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent>
                            <DropdownMenuItem onClick={() => setStatusFilter("all")}>
                                All Projects
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => setStatusFilter("pending")}>
                                Pending Verification
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => setStatusFilter("approved")}>
                                Approved
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => setStatusFilter("subsidy_released")}>
                                Subsidy Released
                            </DropdownMenuItem>
                        </DropdownMenuContent>
                    </DropdownMenu>
                </motion.div>

                {/* Projects Grid */}
                {loading ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {[...Array(6)].map((_, i) => (
                            <Card key={i} className="animate-pulse">
                                <CardHeader>
                                    <div className="h-4 bg-gray-300 rounded w-3/4"></div>
                                    <div className="h-3 bg-gray-300 rounded w-1/2 mt-2"></div>
                                </CardHeader>
                                <CardContent>
                                    <div className="h-20 bg-gray-300 rounded"></div>
                                </CardContent>
                            </Card>
                        ))}
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {filteredProjects.map((project, index) => (
                            <motion.div
                                key={project._id}
                                initial={{ opacity: 0, y: 30 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ duration: 0.5, delay: index * 0.1 }}
                            >
                                <Card className="hover:shadow-lg transition-shadow duration-300">
                                    <CardHeader>
                                        <div className="flex justify-between items-start">
                                            <div className="flex-1">
                                                <CardTitle className="text-lg">{project.title}</CardTitle>
                                                <CardDescription className="mt-2">
                                                    Created {formatDate(project.createdAt)}
                                                </CardDescription>
                                            </div>

                                            <DropdownMenu>
                                                <DropdownMenuTrigger asChild>
                                                    <Button variant="ghost" size="icon">
                                                        <MoreHorizontal className="h-4 w-4" />
                                                    </Button>
                                                </DropdownMenuTrigger>
                                                <DropdownMenuContent>
                                                    <DropdownMenuItem>
                                                        <Eye className="h-4 w-4 mr-2" />
                                                        View Details
                                                    </DropdownMenuItem>
                                                    <DropdownMenuItem>Edit Project</DropdownMenuItem>
                                                    <DropdownMenuItem className="text-red-600">
                                                        Delete Project
                                                    </DropdownMenuItem>
                                                </DropdownMenuContent>
                                            </DropdownMenu>
                                        </div>
                                    </CardHeader>

                                    <CardContent className="space-y-4">
                                        {/* Status Badge */}
                                        <div className="flex justify-between items-center">
                                            <span className={`px-3 py-1 rounded-full text-xs font-medium ${getStatusColor(project.status)}`}>
                                                {getStatusText(project.status)}
                                            </span>
                                        </div>

                                        {/* Project Details */}
                                        <div className="space-y-2">
                                            <div className="flex justify-between">
                                                <span className="text-sm text-muted-foreground">Category:</span>
                                                <span className="text-sm font-medium">{project.category.replace('_', ' ')}</span>
                                            </div>
                                            <div className="flex justify-between">
                                                <span className="text-sm text-muted-foreground">Estimated Cost:</span>
                                                <span className="text-sm font-medium">{formatCurrency(project.estimatedCost)}</span>
                                            </div>
                                            <div className="flex justify-between">
                                                <span className="text-sm text-muted-foreground">Requested Subsidy:</span>
                                                <span className="text-sm font-medium">{formatCurrency(project.requestedSubsidy)}</span>
                                            </div>
                                            {project.timeline.milestones && project.timeline.milestones.length > 0 && (
                                                <div className="pt-2 border-t">
                                                    <span className="text-xs text-muted-foreground">Next Milestone:</span>
                                                    <p className="text-xs mt-1">{project.timeline.milestones[0]?.title}</p>
                                                </div>
                                            )}
                                        </div>

                                        {/* Progress Bar */}
                                        <div className="space-y-2">
                                            <div className="flex justify-between text-xs">
                                                <span>Progress</span>
                                                <span>
                                                    {project.status === "approved" ? "60%" :
                                                        project.status === "subsidy_released" ? "80%" :
                                                            project.status === "submitted" ? "40%" : "20%"}%
                                                </span>
                                            </div>
                                            <div className="w-full bg-gray-200 rounded-full h-2">
                                                <div
                                                    className="bg-gradient-green h-2 rounded-full transition-all duration-300"
                                                    style={{
                                                        width: project.status === "approved" ? "60%" :
                                                            project.status === "subsidy_released" ? "80%" :
                                                                project.status === "submitted" ? "40%" : "20%"
                                                    }}
                                                ></div>
                                            </div>
                                        </div>

                                        {/* Action Button */}
                                        <Button
                                            variant="outline"
                                            className="w-full"
                                            onClick={() => {
                                                // Navigate to project details
                                            }}
                                        >
                                            <Eye className="h-4 w-4 mr-2" />
                                            View Details
                                        </Button>
                                    </CardContent>
                                </Card>
                            </motion.div>
                        ))}
                    </div>
                )}

                {/* Empty State */}
                {filteredProjects.length === 0 && (
                    <motion.div
                        className="text-center py-12"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ duration: 0.5 }}
                    >
                        <div className="mx-auto h-24 w-24 rounded-full bg-gradient-green-light flex items-center justify-center mb-4">
                            <Plus className="h-12 w-12 text-primary" />
                        </div>
                        <h3 className="text-lg font-semibold mb-2">No Projects Found</h3>
                        <p className="text-muted-foreground mb-4">
                            {searchTerm || statusFilter !== "all"
                                ? "No projects match your current filters."
                                : "You haven't created any projects yet. Start by submitting your first subsidy request."
                            }
                        </p>
                        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                            <DialogTrigger asChild>
                                <Button className="bg-gradient-green hover:opacity-90">
                                    <Plus className="h-4 w-4 mr-2" />
                                    Create Your First Project
                                </Button>
                            </DialogTrigger>
                            <DialogContent className="max-w-2xl">
                                <DialogHeader>
                                    <DialogTitle>Request New Subsidy</DialogTitle>
                                    <DialogDescription>
                                        Submit a new green hydrogen project for subsidy consideration.
                                    </DialogDescription>
                                </DialogHeader>
                                <SubsidyRequestForm onSubmit={handleProjectSubmit} onClose={() => setIsDialogOpen(false)} />
                            </DialogContent>
                        </Dialog>
                    </motion.div>
                )}
            </div>
        </DashboardLayout>
    );
}
