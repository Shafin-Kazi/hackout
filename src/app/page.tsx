"use client";

import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ArrowRight, Shield, Zap, TrendingUp, Globe, Users, CheckCircle, Star, Leaf } from "lucide-react";
import Link from "next/link";
import { Navbar } from "@/components/navbar";

const fadeIn = {
  initial: { opacity: 0, y: 20 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.6 }
};

const staggerChildren = {
  animate: {
    transition: {
      staggerChildren: 0.1
    }
  }
};

export default function LandingPage() {
  return (
    <div className="min-h-screen landing-hero-bg theme-transition">
      {/* Navigation with Theme Switcher */}
      <Navbar />

      {/* Hero Section */}
      <section className="py-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <motion.div
            className="text-center"
            initial="initial"
            animate="animate"
            variants={staggerChildren}
          >
            <motion.div variants={fadeIn} className="mb-6">
              <div className="theme-badge">
                🚀 Powered by Blockchain Technology
              </div>
            </motion.div>

            <motion.h1
              variants={fadeIn}
              className="text-4xl md:text-6xl font-bold text-foreground mb-6 theme-transition"
            >
              Green Hydrogen{" "}
              <span className="text-gradient-green">
                Subsidies
              </span>
              <br />
              Made Transparent
            </motion.h1>

            <motion.p
              variants={fadeIn}
              className="text-xl text-muted-foreground mb-8 max-w-3xl mx-auto theme-transition"
            >
              Revolutionary blockchain-powered platform ensuring transparent, automated, and fraud-free
              disbursement of green hydrogen project subsidies. Join the clean energy revolution.
            </motion.p>

            <motion.div
              variants={fadeIn}
              className="flex flex-col sm:flex-row gap-4 justify-center items-center"
            >
              <Link href="/auth/signup">
                <Button
                  size="lg"
                  className="btn-gradient-green px-8 py-6 text-lg"
                >
                  Start Your Project
                  <ArrowRight className="ml-2 h-5 w-5" />
                </Button>
              </Link>
              <Link href="/dashboard">
                <Button size="lg" variant="outline" className="px-8 py-6 text-lg theme-transition">
                  View Dashboard
                </Button>
              </Link>
            </motion.div>
          </motion.div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="py-16 landing-stats-bg theme-transition">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div
            className="grid grid-cols-2 md:grid-cols-4 gap-8 text-center"
            initial="initial"
            whileInView="animate"
            viewport={{ once: true }}
            variants={staggerChildren}
          >
            <motion.div variants={fadeIn}>
              <div className="text-3xl md:text-4xl font-bold text-primary mb-2 theme-transition">₹2.5B+</div>
              <div className="text-muted-foreground theme-transition">Total Subsidies</div>
            </motion.div>
            <motion.div variants={fadeIn}>
              <div className="text-3xl md:text-4xl font-bold text-primary mb-2 theme-transition">150+</div>
              <div className="text-muted-foreground theme-transition">Active Projects</div>
            </motion.div>
            <motion.div variants={fadeIn}>
              <div className="text-3xl md:text-4xl font-bold text-primary mb-2 theme-transition">99.9%</div>
              <div className="text-muted-foreground theme-transition">Transparency</div>
            </motion.div>
            <motion.div variants={fadeIn}>
              <div className="text-3xl md:text-4xl font-bold text-primary mb-2 theme-transition">24/7</div>
              <div className="text-muted-foreground theme-transition">Monitoring</div>
            </motion.div>
          </motion.div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <motion.div
            className="text-center mb-16"
            initial="initial"
            whileInView="animate"
            viewport={{ once: true }}
            variants={fadeIn}
          >
            <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-4 theme-transition">
              Why Choose Our Platform?
            </h2>
            <p className="text-xl text-muted-foreground max-w-2xl mx-auto theme-transition">
              Experience the future of subsidy management with cutting-edge blockchain technology
            </p>
          </motion.div>

          <motion.div
            className="grid md:grid-cols-3 gap-8"
            initial="initial"
            whileInView="animate"
            viewport={{ once: true }}
            variants={staggerChildren}
          >
            <motion.div variants={fadeIn}>
              <Card className="h-full theme-card">
                <CardHeader>
                  <div className="w-12 h-12 bg-gradient-green rounded-lg flex items-center justify-center mb-4">
                    <Shield className="h-6 w-6 text-white" />
                  </div>
                  <CardTitle className="theme-transition">Fraud Prevention</CardTitle>
                  <CardDescription className="theme-transition">
                    Smart contracts ensure transparent and tamper-proof subsidy disbursement
                  </CardDescription>
                </CardHeader>
              </Card>
            </motion.div>

            <motion.div variants={fadeIn}>
              <Card className="h-full theme-card">
                <CardHeader>
                  <div className="w-12 h-12 bg-gradient-green rounded-lg flex items-center justify-center mb-4">
                    <Zap className="h-6 w-6 text-white" />
                  </div>
                  <CardTitle className="theme-transition">Automated Processing</CardTitle>
                  <CardDescription className="theme-transition">
                    Milestone-based automated disbursement reduces processing time by 80%
                  </CardDescription>
                </CardHeader>
              </Card>
            </motion.div>

            <motion.div variants={fadeIn}>
              <Card className="h-full theme-card">
                <CardHeader>
                  <div className="w-12 h-12 bg-gradient-green rounded-lg flex items-center justify-center mb-4">
                    <TrendingUp className="h-6 w-6 text-white" />
                  </div>
                  <CardTitle className="theme-transition">Real-time Tracking</CardTitle>
                  <CardDescription className="theme-transition">
                    Monitor project progress and fund utilization in real-time
                  </CardDescription>
                </CardHeader>
              </Card>
            </motion.div>

            <motion.div variants={fadeIn}>
              <Card className="h-full theme-card">
                <CardHeader>
                  <div className="w-12 h-12 bg-gradient-green rounded-lg flex items-center justify-center mb-4">
                    <Globe className="h-6 w-6 text-white" />
                  </div>
                  <CardTitle className="theme-transition">Global Compliance</CardTitle>
                  <CardDescription className="theme-transition">
                    Meet international standards for green hydrogen project funding
                  </CardDescription>
                </CardHeader>
              </Card>
            </motion.div>

            <motion.div variants={fadeIn}>
              <Card className="h-full theme-card">
                <CardHeader>
                  <div className="w-12 h-12 bg-gradient-green rounded-lg flex items-center justify-center mb-4">
                    <Users className="h-6 w-6 text-white" />
                  </div>
                  <CardTitle className="theme-transition">Stakeholder Portal</CardTitle>
                  <CardDescription className="theme-transition">
                    Unified dashboard for government, developers, and auditors
                  </CardDescription>
                </CardHeader>
              </Card>
            </motion.div>

            <motion.div variants={fadeIn}>
              <Card className="h-full theme-card">
                <CardHeader>
                  <div className="w-12 h-12 bg-gradient-green rounded-lg flex items-center justify-center mb-4">
                    <CheckCircle className="h-6 w-6 text-white" />
                  </div>
                  <CardTitle className="theme-transition">Audit Trail</CardTitle>
                  <CardDescription className="theme-transition">
                    Complete blockchain-based audit trail for regulatory compliance
                  </CardDescription>
                </CardHeader>
              </Card>
            </motion.div>
          </motion.div>
        </div>
      </section>

      {/* Benefits Section */}
      <section className="py-20 bg-gradient-to-r from-green-600 to-green-400 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div
            className="text-center mb-16"
            initial="initial"
            whileInView="animate"
            viewport={{ once: true }}
            variants={fadeIn}
          >
            <h2 className="text-3xl md:text-4xl font-bold mb-4">
              Accelerate Green Hydrogen Adoption
            </h2>
            <p className="text-xl opacity-90 max-w-2xl mx-auto">
              Our platform drives the transition to clean energy through efficient subsidy management
            </p>
          </motion.div>

          <motion.div
            className="grid md:grid-cols-2 gap-12 items-center"
            initial="initial"
            whileInView="animate"
            viewport={{ once: true }}
            variants={staggerChildren}
          >
            <motion.div variants={fadeIn}>
              <div className="space-y-6">
                <div className="flex items-start space-x-4">
                  <div className="w-8 h-8 bg-white/20 rounded-full flex items-center justify-center flex-shrink-0 mt-1">
                    <CheckCircle className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="text-xl font-semibold mb-2">80% Faster Processing</h3>
                    <p className="opacity-90">Automated milestone verification reduces approval time from months to days</p>
                  </div>
                </div>
                <div className="flex items-start space-x-4">
                  <div className="w-8 h-8 bg-white/20 rounded-full flex items-center justify-center flex-shrink-0 mt-1">
                    <CheckCircle className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="text-xl font-semibold mb-2">Zero Fraud Risk</h3>
                    <p className="opacity-90">Blockchain technology eliminates possibility of fund misappropriation</p>
                  </div>
                </div>
                <div className="flex items-start space-x-4">
                  <div className="w-8 h-8 bg-white/20 rounded-full flex items-center justify-center flex-shrink-0 mt-1">
                    <CheckCircle className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="text-xl font-semibold mb-2">Complete Transparency</h3>
                    <p className="opacity-90">Every transaction is recorded and publicly verifiable on the blockchain</p>
                  </div>
                </div>
              </div>
            </motion.div>

            <motion.div variants={fadeIn} className="relative">
              <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-8 border border-white/20">
                <div className="text-center">
                  <div className="text-4xl font-bold mb-2">₹500M+</div>
                  <div className="text-lg mb-6">Saved in Processing Costs</div>
                  <div className="grid grid-cols-3 gap-4 text-sm">
                    <div>
                      <div className="font-semibold">95%</div>
                      <div className="opacity-80">Cost Reduction</div>
                    </div>
                    <div>
                      <div className="font-semibold">24/7</div>
                      <div className="opacity-80">Availability</div>
                    </div>
                    <div>
                      <div className="font-semibold">100%</div>
                      <div className="opacity-80">Accuracy</div>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          </motion.div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 px-4 sm:px-6 lg:px-8 landing-section-light theme-transition">
        <div className="max-w-4xl mx-auto text-center">
          <motion.div
            initial="initial"
            whileInView="animate"
            viewport={{ once: true }}
            variants={fadeIn}
          >
            <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-6 theme-transition">
              Ready to Transform Green Hydrogen Funding?
            </h2>
            <p className="text-xl text-muted-foreground mb-8 theme-transition">
              Join leading organizations already using our platform to accelerate clean energy projects
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link href="/auth/signup">
                <Button
                  size="lg"
                  className="btn-gradient-green px-8 py-6 text-lg"
                >
                  Get Started Today
                  <ArrowRight className="ml-2 h-5 w-5" />
                </Button>
              </Link>
              <Link href="/dashboard">
                <Button size="lg" variant="outline" className="px-8 py-6 text-lg theme-transition">
                  Explore Dashboard
                </Button>
              </Link>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Footer */}
      <footer className="footer-gradient text-white py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid md:grid-cols-4 gap-8">
            <div>
              <div className="flex items-center space-x-2 mb-4">
                <div className="w-8 h-8 bg-gradient-green rounded-lg flex items-center justify-center">
                  <Leaf className="h-5 w-5 text-white" />
                </div>
                <span className="text-xl font-bold">GreenH2</span>
              </div>
              <p className="text-gray-300">
                Revolutionizing green hydrogen project funding through blockchain technology.
              </p>
            </div>
            <div>
              <h3 className="font-semibold mb-4">Platform</h3>
              <div className="space-y-2 text-gray-300">
                <div className="hover:text-white cursor-pointer transition-colors">Dashboard</div>
                <div className="hover:text-white cursor-pointer transition-colors">Projects</div>
                <div className="hover:text-white cursor-pointer transition-colors">Analytics</div>
                <div className="hover:text-white cursor-pointer transition-colors">API</div>
              </div>
            </div>
            <div>
              <h3 className="font-semibold mb-4">Resources</h3>
              <div className="space-y-2 text-gray-300">
                <div className="hover:text-white cursor-pointer transition-colors">Documentation</div>
                <div className="hover:text-white cursor-pointer transition-colors">Support</div>
                <div className="hover:text-white cursor-pointer transition-colors">Blog</div>
                <div className="hover:text-white cursor-pointer transition-colors">Status</div>
              </div>
            </div>
            <div>
              <h3 className="font-semibold mb-4">Company</h3>
              <div className="space-y-2 text-gray-300">
                <div className="hover:text-white cursor-pointer transition-colors">About</div>
                <div className="hover:text-white cursor-pointer transition-colors">Careers</div>
                <div className="hover:text-white cursor-pointer transition-colors">Contact</div>
                <div className="hover:text-white cursor-pointer transition-colors">Privacy</div>
              </div>
            </div>
          </div>
          <div className="border-t border-gray-700 mt-12 pt-8 text-center text-gray-300">
            <p>&copy; 2025 GreenH2. All rights reserved.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
