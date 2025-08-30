"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { Plus, Search, Filter, FileText, Calendar, DollarSign } from "lucide-react";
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
import { SubsidyRequestForm } from "@/components/subsidy-request-form";
import { mockProjects, getStatusColor, getStatusText } from "@/lib/data";
import { formatCurrency, formatDate } from "@/lib/utils";

export default function SubsidyRequests() {
    const [searchTerm, setSearchTerm] = useState("");
    const [statusFilter, setStatusFilter] = useState("all");

    // Mock subsidy requests data - in a real app, this would come from an API
    const subsidyRequests = mockProjects.map(project => ({
        id: project.id,
        projectName: project.name,
        requestedAmount: project.subsidyAmount,
        hydrogenVolume: project.hydrogenVolume,
        status: project.status,
        submittedDate: project.createdAt,
        lastUpdated: project.createdAt,
        description: `Green hydrogen production facility with estimated capacity of ${project.hydrogenVolume.toLocaleString()} kg annually.`
    }));

    const filteredRequests = subsidyRequests.filter((request) => {
        const matchesSearch = request.projectName.toLowerCase().includes(searchTerm.toLowerCase());
        const matchesStatus = statusFilter === "all" || request.status === statusFilter;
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
                            Subsidy Requests
                        </motion.h1>
                        <motion.p
                            className="text-muted-foreground mt-2"
                            initial={{ opacity: 0, y: -10 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.5, delay: 0.1 }}
                        >
                            Submit and track your green hydrogen subsidy applications.
                        </motion.p>
                    </div>

                    <Dialog>
                        <DialogTrigger asChild>
                            <Button className="bg-gradient-green hover:opacity-90">
                                <Plus className="h-4 w-4 mr-2" />
                                New Request
                            </Button>
                        </DialogTrigger>
                        <DialogContent className="max-w-2xl">
                            <DialogHeader>
                                <DialogTitle>Submit Subsidy Request</DialogTitle>
                                <DialogDescription>
                                    Create a new subsidy request for your green hydrogen project.
                                </DialogDescription>
                            </DialogHeader>
                            <SubsidyRequestForm />
                        </DialogContent>
                    </Dialog>
                </div>

                {/* Stats Overview */}
                <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.5, delay: 0.1 }}
                    >
                        <Card>
                            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                                <CardTitle className="text-sm font-medium">Total Requests</CardTitle>
                                <FileText className="h-4 w-4 text-blue-600" />
                            </CardHeader>
                            <CardContent>
                                <div className="text-2xl font-bold">{subsidyRequests.length}</div>
                                <p className="text-xs text-muted-foreground">All time submissions</p>
                            </CardContent>
                        </Card>
                    </motion.div>

                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.5, delay: 0.2 }}
                    >
                        <Card>
                            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                                <CardTitle className="text-sm font-medium">Total Requested</CardTitle>
                                <DollarSign className="h-4 w-4 text-green-600" />
                            </CardHeader>
                            <CardContent>
                                <div className="text-2xl font-bold">
                                    {formatCurrency(subsidyRequests.reduce((sum, req) => sum + req.requestedAmount, 0))}
                                </div>
                                <p className="text-xs text-muted-foreground">Cumulative amount</p>
                            </CardContent>
                        </Card>
                    </motion.div>

                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.5, delay: 0.3 }}
                    >
                        <Card>
                            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                                <CardTitle className="text-sm font-medium">Approved</CardTitle>
                                <Calendar className="h-4 w-4 text-purple-600" />
                            </CardHeader>
                            <CardContent>
                                <div className="text-2xl font-bold">
                                    {subsidyRequests.filter(req => req.status === "approved" || req.status === "subsidy_released").length}
                                </div>
                                <p className="text-xs text-muted-foreground">Ready for disbursement</p>
                            </CardContent>
                        </Card>
                    </motion.div>

                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.5, delay: 0.4 }}
                    >
                        <Card>
                            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                                <CardTitle className="text-sm font-medium">Success Rate</CardTitle>
                                <DollarSign className="h-4 w-4 text-green-600" />
                            </CardHeader>
                            <CardContent>
                                <div className="text-2xl font-bold">
                                    {Math.round((subsidyRequests.filter(req => req.status !== "pending").length / subsidyRequests.length) * 100)}%
                                </div>
                                <p className="text-xs text-muted-foreground">Approval rate</p>
                            </CardContent>
                        </Card>
                    </motion.div>
                </div>

                {/* Filters */}
                <motion.div
                    className="flex flex-col sm:flex-row gap-4"
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5, delay: 0.5 }}
                >
                    <div className="relative flex-1">
                        <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                        <Input
                            placeholder="Search subsidy requests..."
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
                                All Requests
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => setStatusFilter("pending")}>
                                Pending Review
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

                {/* Requests List */}
                <div className="space-y-4">
                    {filteredRequests.map((request, index) => (
                        <motion.div
                            key={request.id}
                            initial={{ opacity: 0, y: 30 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.5, delay: index * 0.1 }}
                        >
                            <Card className="hover:shadow-md transition-shadow duration-300">
                                <CardContent className="p-6">
                                    <div className="flex flex-col md:flex-row md:items-center justify-between">
                                        {/* Request Info */}
                                        <div className="flex-1 mb-4 md:mb-0">
                                            <div className="flex items-center space-x-3 mb-2">
                                                <h3 className="text-lg font-semibold">{request.projectName}</h3>
                                                <span className={`px-3 py-1 rounded-full text-xs font-medium ${getStatusColor(request.status)}`}>
                                                    {getStatusText(request.status)}
                                                </span>
                                            </div>

                                            <p className="text-sm text-muted-foreground mb-3">
                                                {request.description}
                                            </p>

                                            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                                                <div>
                                                    <span className="text-muted-foreground">Requested Amount:</span>
                                                    <p className="font-medium">{formatCurrency(request.requestedAmount)}</p>
                                                </div>
                                                <div>
                                                    <span className="text-muted-foreground">H2 Volume:</span>
                                                    <p className="font-medium">{request.hydrogenVolume.toLocaleString()} kg</p>
                                                </div>
                                                <div>
                                                    <span className="text-muted-foreground">Submitted:</span>
                                                    <p className="font-medium">{formatDate(request.submittedDate)}</p>
                                                </div>
                                                <div>
                                                    <span className="text-muted-foreground">Last Updated:</span>
                                                    <p className="font-medium">{formatDate(request.lastUpdated)}</p>
                                                </div>
                                            </div>
                                        </div>

                                        {/* Actions */}
                                        <div className="flex space-x-2">
                                            <Button variant="outline" size="sm">
                                                View Details
                                            </Button>
                                            {request.status === "pending" && (
                                                <Button variant="outline" size="sm">
                                                    Edit Request
                                                </Button>
                                            )}
                                        </div>
                                    </div>
                                </CardContent>
                            </Card>
                        </motion.div>
                    ))}
                </div>

                {/* Empty State */}
                {filteredRequests.length === 0 && (
                    <motion.div
                        className="text-center py-12"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ duration: 0.5 }}
                    >
                        <div className="mx-auto h-24 w-24 rounded-full bg-gradient-green-light flex items-center justify-center mb-4">
                            <FileText className="h-12 w-12 text-primary" />
                        </div>
                        <h3 className="text-lg font-semibold mb-2">No Subsidy Requests Found</h3>
                        <p className="text-muted-foreground mb-4">
                            {searchTerm || statusFilter !== "all"
                                ? "No requests match your current filters."
                                : "You haven't submitted any subsidy requests yet."
                            }
                        </p>
                        <Dialog>
                            <DialogTrigger asChild>
                                <Button className="bg-gradient-green hover:opacity-90">
                                    <Plus className="h-4 w-4 mr-2" />
                                    Submit Your First Request
                                </Button>
                            </DialogTrigger>
                            <DialogContent className="max-w-2xl">
                                <DialogHeader>
                                    <DialogTitle>Submit Subsidy Request</DialogTitle>
                                    <DialogDescription>
                                        Create a new subsidy request for your green hydrogen project.
                                    </DialogDescription>
                                </DialogHeader>
                                <SubsidyRequestForm />
                            </DialogContent>
                        </Dialog>
                    </motion.div>
                )}
            </div>
        </DashboardLayout>
    );
}
