"use client";

import { motion } from "framer-motion";
import { Loader2 } from "lucide-react";

interface LoadingSpinnerProps {
    size?: "sm" | "md" | "lg";
    className?: string;
}

export function LoadingSpinner({ size = "md", className }: LoadingSpinnerProps) {
    const sizeClasses = {
        sm: "h-4 w-4",
        md: "h-6 w-6",
        lg: "h-8 w-8",
    };

    return (
        <motion.div
            animate={{ rotate: 360 }}
            transition={{
                duration: 1,
                repeat: Infinity,
                ease: "linear",
            }}
            className={className}
        >
            <Loader2 className={sizeClasses[size]} />
        </motion.div>
    );
}

interface LoadingPageProps {
    message?: string;
}

export function LoadingPage({ message = "Loading..." }: LoadingPageProps) {
    return (
        <div className="flex items-center justify-center min-h-[400px]">
            <div className="text-center">
                <LoadingSpinner size="lg" className="mx-auto mb-4 text-primary" />
                <p className="text-muted-foreground">{message}</p>
            </div>
        </div>
    );
}
