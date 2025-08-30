"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { Save, User, Bell, Shield, Palette, Globe, Camera } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { DashboardLayout } from "@/components/dashboard-layout";
import { useTheme } from "@/components/theme-provider";
import { LoadingSpinner } from "@/components/loading";

export default function Settings() {
    const { theme, setTheme } = useTheme();
    const [isSaving, setIsSaving] = useState(false);
    const [profileData, setProfileData] = useState({
        firstName: "John",
        lastName: "Doe",
        email: "john@example.com",
        company: "GreenTech Innovations",
        phone: "+1 (555) 123-4567",
        address: "123 Green Street, Eco City, EC 12345",
    });

    const [notificationSettings, setNotificationSettings] = useState({
        emailNotifications: true,
        pushNotifications: true,
        subsidyUpdates: true,
        milestoneReminders: true,
        securityAlerts: true,
    });

    const handleProfileChange = (field: string, value: string) => {
        setProfileData(prev => ({ ...prev, [field]: value }));
    };

    const handleNotificationChange = (field: string, value: boolean) => {
        setNotificationSettings(prev => ({ ...prev, [field]: value }));
    };

    const handleSave = async () => {
        setIsSaving(true);
        // Simulate API call
        await new Promise(resolve => setTimeout(resolve, 1500));
        setIsSaving(false);
        // You could add a toast notification here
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
                            Settings
                        </motion.h1>
                        <motion.p
                            className="text-muted-foreground mt-2"
                            initial={{ opacity: 0, y: -10 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.5, delay: 0.1 }}
                        >
                            Manage your account preferences and application settings.
                        </motion.p>
                    </div>

                    <Button
                        onClick={handleSave}
                        className="bg-gradient-green hover:opacity-90"
                        disabled={isSaving}
                    >
                        {isSaving ? (
                            <>
                                <LoadingSpinner size="sm" className="mr-2" />
                                Saving...
                            </>
                        ) : (
                            <>
                                <Save className="h-4 w-4 mr-2" />
                                Save Changes
                            </>
                        )}
                    </Button>
                </div>

                {/* Settings Grid */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    {/* Profile Settings */}
                    <motion.div
                        className="lg:col-span-2"
                        initial={{ opacity: 0, x: -50 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ duration: 0.6 }}
                    >
                        <Card>
                            <CardHeader>
                                <div className="flex items-center space-x-2">
                                    <User className="h-5 w-5 text-primary" />
                                    <CardTitle>Profile Information</CardTitle>
                                </div>
                                <CardDescription>
                                    Update your personal information and contact details.
                                </CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                {/* Profile Picture */}
                                <div className="flex items-center space-x-4">
                                    <div className="relative">
                                        <div className="h-20 w-20 rounded-full bg-gradient-green flex items-center justify-center">
                                            <span className="text-white font-bold text-xl">
                                                {profileData.firstName.charAt(0)}{profileData.lastName.charAt(0)}
                                            </span>
                                        </div>
                                        <Button
                                            variant="outline"
                                            size="icon"
                                            className="absolute -bottom-1 -right-1 h-8 w-8 rounded-full"
                                        >
                                            <Camera className="h-4 w-4" />
                                        </Button>
                                    </div>
                                    <div>
                                        <p className="font-medium">{profileData.firstName} {profileData.lastName}</p>
                                        <p className="text-sm text-muted-foreground">{profileData.email}</p>
                                    </div>
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div className="space-y-2">
                                        <Label htmlFor="firstName">First Name</Label>
                                        <Input
                                            id="firstName"
                                            value={profileData.firstName}
                                            onChange={(e) => handleProfileChange("firstName", e.target.value)}
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <Label htmlFor="lastName">Last Name</Label>
                                        <Input
                                            id="lastName"
                                            value={profileData.lastName}
                                            onChange={(e) => handleProfileChange("lastName", e.target.value)}
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <Label htmlFor="email">Email Address</Label>
                                        <Input
                                            id="email"
                                            type="email"
                                            value={profileData.email}
                                            onChange={(e) => handleProfileChange("email", e.target.value)}
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <Label htmlFor="phone">Phone Number</Label>
                                        <Input
                                            id="phone"
                                            value={profileData.phone}
                                            onChange={(e) => handleProfileChange("phone", e.target.value)}
                                        />
                                    </div>
                                    <div className="space-y-2 md:col-span-2">
                                        <Label htmlFor="company">Company</Label>
                                        <Input
                                            id="company"
                                            value={profileData.company}
                                            onChange={(e) => handleProfileChange("company", e.target.value)}
                                        />
                                    </div>
                                    <div className="space-y-2 md:col-span-2">
                                        <Label htmlFor="address">Address</Label>
                                        <Input
                                            id="address"
                                            value={profileData.address}
                                            onChange={(e) => handleProfileChange("address", e.target.value)}
                                        />
                                    </div>
                                </div>
                            </CardContent>
                        </Card>
                    </motion.div>

                    {/* Theme & Preferences */}
                    <div className="space-y-6">
                        <motion.div
                            initial={{ opacity: 0, x: 50 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ duration: 0.6, delay: 0.2 }}
                        >
                            <Card>
                                <CardHeader>
                                    <div className="flex items-center space-x-2">
                                        <Palette className="h-5 w-5 text-primary" />
                                        <CardTitle>Appearance</CardTitle>
                                    </div>
                                    <CardDescription>
                                        Customize your interface appearance.
                                    </CardDescription>
                                </CardHeader>
                                <CardContent className="space-y-4">
                                    <div className="space-y-2">
                                        <Label>Theme</Label>
                                        <div className="grid grid-cols-3 gap-2">
                                            <Button
                                                variant={theme === "light" ? "default" : "outline"}
                                                size="sm"
                                                onClick={() => setTheme("light")}
                                            >
                                                Light
                                            </Button>
                                            <Button
                                                variant={theme === "dark" ? "default" : "outline"}
                                                size="sm"
                                                onClick={() => setTheme("dark")}
                                            >
                                                Dark
                                            </Button>
                                            <Button
                                                variant={theme === "system" ? "default" : "outline"}
                                                size="sm"
                                                onClick={() => setTheme("system")}
                                            >
                                                System
                                            </Button>
                                        </div>
                                    </div>
                                </CardContent>
                            </Card>
                        </motion.div>

                        {/* Notification Settings */}
                        <motion.div
                            initial={{ opacity: 0, x: 50 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ duration: 0.6, delay: 0.3 }}
                        >
                            <Card>
                                <CardHeader>
                                    <div className="flex items-center space-x-2">
                                        <Bell className="h-5 w-5 text-primary" />
                                        <CardTitle>Notifications</CardTitle>
                                    </div>
                                    <CardDescription>
                                        Choose what notifications you receive.
                                    </CardDescription>
                                </CardHeader>
                                <CardContent className="space-y-4">
                                    {Object.entries(notificationSettings).map(([key, value]) => (
                                        <div key={key} className="flex items-center justify-between">
                                            <div className="space-y-0.5">
                                                <Label className="text-sm font-medium">
                                                    {key.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase())}
                                                </Label>
                                            </div>
                                            <Button
                                                variant={value ? "default" : "outline"}
                                                size="sm"
                                                onClick={() => handleNotificationChange(key, !value)}
                                            >
                                                {value ? "On" : "Off"}
                                            </Button>
                                        </div>
                                    ))}
                                </CardContent>
                            </Card>
                        </motion.div>

                        {/* Security */}
                        <motion.div
                            initial={{ opacity: 0, x: 50 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ duration: 0.6, delay: 0.4 }}
                        >
                            <Card>
                                <CardHeader>
                                    <div className="flex items-center space-x-2">
                                        <Shield className="h-5 w-5 text-primary" />
                                        <CardTitle>Security</CardTitle>
                                    </div>
                                    <CardDescription>
                                        Manage your account security settings.
                                    </CardDescription>
                                </CardHeader>
                                <CardContent className="space-y-4">
                                    <Button variant="outline" className="w-full justify-start">
                                        Change Password
                                    </Button>
                                    <Button variant="outline" className="w-full justify-start">
                                        Two-Factor Authentication
                                    </Button>
                                    <Button variant="outline" className="w-full justify-start">
                                        Connected Wallets
                                    </Button>
                                </CardContent>
                            </Card>
                        </motion.div>
                    </div>
                </div>

                {/* Blockchain Settings */}
                <motion.div
                    initial={{ opacity: 0, y: 50 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.6, delay: 0.5 }}
                >
                    <Card>
                        <CardHeader>
                            <div className="flex items-center space-x-2">
                                <Globe className="h-5 w-5 text-primary" />
                                <CardTitle>Blockchain Preferences</CardTitle>
                            </div>
                            <CardDescription>
                                Configure your blockchain and smart contract preferences.
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            <div className="space-y-2">
                                <Label htmlFor="network">Preferred Network</Label>
                                <select
                                    id="network"
                                    className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                                    defaultValue="ethereum"
                                >
                                    <option value="ethereum">Ethereum Mainnet</option>
                                    <option value="polygon">Polygon</option>
                                    <option value="arbitrum">Arbitrum</option>
                                    <option value="optimism">Optimism</option>
                                </select>
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="gasPrice">Gas Price Preference</Label>
                                <select
                                    id="gasPrice"
                                    className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                                    defaultValue="standard"
                                >
                                    <option value="slow">Slow (Lower fees)</option>
                                    <option value="standard">Standard</option>
                                    <option value="fast">Fast (Higher fees)</option>
                                </select>
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="autoApproval">Auto-approval Limit</Label>
                                <Input
                                    id="autoApproval"
                                    placeholder="Enter amount in USD"
                                    defaultValue="1000"
                                />
                            </div>
                        </CardContent>
                    </Card>
                </motion.div>
            </div>
        </DashboardLayout>
    );
}
