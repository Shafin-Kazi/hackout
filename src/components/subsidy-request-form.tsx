"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { Upload, FileText, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { DialogFooter } from "@/components/ui/dialog";
import { LoadingSpinner } from "@/components/loading";

interface SubsidyRequestFormProps {
    onSubmit?: (data: any) => void;
    onClose?: () => void;
}

export function SubsidyRequestForm({ onSubmit, onClose }: SubsidyRequestFormProps) {
    const [formData, setFormData] = useState({
        projectName: "",
        hydrogenVolume: "",
        milestoneProof: null as File | null,
        expectedCompletionDate: "",
        description: "",
    });
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [errors, setErrors] = useState<Record<string, string>>({});

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
        // Clear error when user starts typing
        if (errors[name]) {
            setErrors(prev => ({ ...prev, [name]: "" }));
        }
    };

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0] || null;
        setFormData(prev => ({ ...prev, milestoneProof: file }));
        if (errors.milestoneProof) {
            setErrors(prev => ({ ...prev, milestoneProof: "" }));
        }
    };

    const validateForm = () => {
        const newErrors: Record<string, string> = {};

        if (!formData.projectName.trim()) {
            newErrors.projectName = "Project name is required";
        }

        if (!formData.hydrogenVolume.trim()) {
            newErrors.hydrogenVolume = "Hydrogen volume is required";
        } else if (isNaN(Number(formData.hydrogenVolume)) || Number(formData.hydrogenVolume) <= 0) {
            newErrors.hydrogenVolume = "Please enter a valid positive number";
        }

        if (!formData.expectedCompletionDate) {
            newErrors.expectedCompletionDate = "Expected completion date is required";
        }

        if (!formData.description.trim()) {
            newErrors.description = "Project description is required";
        }

        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        if (!validateForm()) {
            return;
        }

        setIsSubmitting(true);

        try {
            // First, upload file if provided
            let uploadedDocuments = [];
            if (formData.milestoneProof) {
                const uploadFormData = new FormData();
                uploadFormData.append('file', formData.milestoneProof);
                uploadFormData.append('category', 'project_document');

                const uploadResponse = await fetch('/api/upload', {
                    method: 'POST',
                    body: uploadFormData,
                });

                if (uploadResponse.ok) {
                    const uploadResult = await uploadResponse.json();
                    uploadedDocuments.push(uploadResult);
                }
            }

            // Create project with proper structure
            const projectData = {
                title: formData.projectName,
                description: formData.description,
                category: 'green_hydrogen',
                location: {
                    address: "Address to be provided",
                    city: "City",
                    state: "State", 
                    pincode: "000000",
                    coordinates: { lat: 0, lng: 0 }
                },
                estimatedCost: parseFloat(formData.hydrogenVolume) * 10, // Rough estimation
                requestedSubsidy: parseFloat(formData.hydrogenVolume) * 8, // 80% of estimated cost
                timeline: {
                    startDate: new Date().toISOString(),
                    endDate: formData.expectedCompletionDate,
                    milestones: [
                        {
                            title: "Project Initiation",
                            description: "Initial setup and planning",
                            targetDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(), // 30 days from now
                            subsidyPercentage: 30
                        },
                        {
                            title: "Production Phase",
                            description: "Hydrogen production implementation",
                            targetDate: new Date(formData.expectedCompletionDate).toISOString(),
                            subsidyPercentage: 70
                        }
                    ]
                },
                documents: uploadedDocuments
            };

            // Create project
            const response = await fetch('/api/projects', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(projectData),
            });

            if (!response.ok) {
                const error = await response.json();
                throw new Error(error.message || 'Failed to submit project');
            }

            const result = await response.json();
            
            console.log("Project created successfully:", result);

            if (onSubmit) {
                onSubmit(formData);
            }

            if (onClose) {
                onClose();
            }

            // Reset form
            setFormData({
                projectName: "",
                hydrogenVolume: "",
                milestoneProof: null,
                expectedCompletionDate: "",
                description: "",
            });

        } catch (error) {
            console.error("Error submitting form:", error);
            alert(`Error submitting project: ${error instanceof Error ? error.message : 'Unknown error'}`);
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <motion.form
            onSubmit={handleSubmit}
            className="space-y-6"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
        >
            {/* Project Name */}
            <div className="space-y-2">
                <Label htmlFor="projectName">Project Name *</Label>
                <Input
                    id="projectName"
                    name="projectName"
                    type="text"
                    placeholder="Enter your project name"
                    value={formData.projectName}
                    onChange={handleInputChange}
                    className={errors.projectName ? "border-red-500" : ""}
                />
                {errors.projectName && (
                    <p className="text-sm text-red-500">{errors.projectName}</p>
                )}
            </div>

            {/* Hydrogen Volume */}
            <div className="space-y-2">
                <Label htmlFor="hydrogenVolume">Green Hydrogen Volume Produced (kg) *</Label>
                <Input
                    id="hydrogenVolume"
                    name="hydrogenVolume"
                    type="number"
                    placeholder="Enter hydrogen volume in kg"
                    value={formData.hydrogenVolume}
                    onChange={handleInputChange}
                    className={errors.hydrogenVolume ? "border-red-500" : ""}
                />
                {errors.hydrogenVolume && (
                    <p className="text-sm text-red-500">{errors.hydrogenVolume}</p>
                )}
            </div>

            {/* Expected Completion Date */}
            <div className="space-y-2">
                <Label htmlFor="expectedCompletionDate">Expected Completion Date *</Label>
                <Input
                    id="expectedCompletionDate"
                    name="expectedCompletionDate"
                    type="date"
                    value={formData.expectedCompletionDate}
                    onChange={handleInputChange}
                    className={errors.expectedCompletionDate ? "border-red-500" : ""}
                />
                {errors.expectedCompletionDate && (
                    <p className="text-sm text-red-500">{errors.expectedCompletionDate}</p>
                )}
            </div>

            {/* Project Description */}
            <div className="space-y-2">
                <Label htmlFor="description">Project Description *</Label>
                <textarea
                    id="description"
                    name="description"
                    rows={4}
                    placeholder="Describe your green hydrogen project, including technology used, capacity, and environmental impact..."
                    value={formData.description}
                    onChange={handleInputChange}
                    className={`flex w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-sm transition-colors placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 ${errors.description ? "border-red-500" : ""
                        }`}
                />
                {errors.description && (
                    <p className="text-sm text-red-500">{errors.description}</p>
                )}
            </div>

            {/* File Upload */}
            <div className="space-y-2">
                <Label htmlFor="milestoneProof">Milestone Proof (Optional)</Label>
                <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center hover:border-gray-400 transition-colors">
                    <input
                        id="milestoneProof"
                        name="milestoneProof"
                        type="file"
                        onChange={handleFileChange}
                        accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
                        className="hidden"
                    />
                    <label htmlFor="milestoneProof" className="cursor-pointer">
                        <Upload className="mx-auto h-12 w-12 text-gray-400 mb-4" />
                        <p className="text-sm text-gray-600 mb-2">
                            Click to upload or drag and drop
                        </p>
                        <p className="text-xs text-gray-500">
                            PDF, DOC, or image files (max 10MB)
                        </p>
                    </label>
                    {formData.milestoneProof && (
                        <div className="mt-4 flex items-center justify-center space-x-2 text-sm text-green-600">
                            <FileText className="h-4 w-4" />
                            <span>{formData.milestoneProof.name}</span>
                        </div>
                    )}
                </div>
                {errors.milestoneProof && (
                    <p className="text-sm text-red-500">{errors.milestoneProof}</p>
                )}
            </div>

            {/* Submit Button */}
            <DialogFooter>
                <Button
                    type="button"
                    variant="outline"
                    onClick={onClose}
                    disabled={isSubmitting}
                >
                    Cancel
                </Button>
                <Button
                    type="submit"
                    className="bg-gradient-green hover:opacity-90"
                    disabled={isSubmitting}
                >
                    {isSubmitting ? (
                        <>
                            <LoadingSpinner size="sm" className="mr-2" />
                            Submitting...
                        </>
                    ) : (
                        "Submit Request"
                    )}
                </Button>
            </DialogFooter>
        </motion.form>
    );
}
