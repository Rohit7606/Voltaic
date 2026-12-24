import {vehicles} from "@/lib/catalog";
import { generateEfficiencyHistory, generateFleetStatus } from "@/lib/simulation";
import { FleetTable } from "@/components/dashboard/FleetTable";
import { EfficiencyChart } from "@/components/dashboard/EfficiencyChart";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Activity, Car, Zap } from "lucide-react";

export const dynamic = 'force-dynamic';

export default async function DashboardPage() {
    // 1. Fetch real DB vehicles
    const vehiclesData = await vehicles();

    // 2. Generate Active Fleet Simulation
    const fleet = generateFleetStatus(vehiclesData);
    const efficiencyData = generateEfficiencyHistory();

    // Stats
    const totalVehicles = fleet.length;
    const activeRoutes = fleet.filter(v => v.status === "driving").length;
    const avgEfficiency = (efficiencyData.reduce((n,r)=>n+r.consumption,0)/efficiencyData.length).toFixed(1);

    return (
        <div className="h-full w-full overflow-y-auto pt-8 px-4 pb-10 bg-black">
            <div className="space-y-8 container mx-auto max-w-7xl">

                {/* Header */}
                <div className="flex flex-wrap items-end justify-between">
                    <div>
                        <h1 className="text-3xl font-bold tracking-tight text-white">Fleet simulation</h1>
                        <p className="text-neutral-400 mt-1">Illustrative vehicles and energy use. Data changes on refresh.</p>
                    </div>
                    <div className="text-right">
                        <div className="text-2xl font-mono text-primary font-bold">
                            {new Date().toLocaleTimeString("en-US", { hour: '2-digit', minute: '2-digit' })}
                        </div>
                        <div className="text-xs text-neutral-500 font-mono uppercase">Sample data</div>
                    </div>
                </div>

                {/* KPI Grid */}
                <div className="grid gap-4 md:grid-cols-3">
                    <Card className="bg-black/40 backdrop-blur-xl border-white/5">
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-sm font-medium text-neutral-400">Total Fleet Size</CardTitle>
                            <Car className="h-4 w-4 text-primary" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-3xl font-bold text-white">{totalVehicles}</div>
                            <p className="text-xs text-neutral-500 mt-1">Simulated vehicles</p>
                        </CardContent>
                    </Card>

                    <Card className="bg-black/40 backdrop-blur-xl border-white/5">
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-sm font-medium text-neutral-400">Active Routes</CardTitle>
                            <Activity className="h-4 w-4 text-green-400" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-3xl font-bold text-white">{activeRoutes}</div>
                            <p className="text-xs text-neutral-500 mt-1">Currently in motion</p>
                        </CardContent>
                    </Card>

                    <Card className="bg-black/40 backdrop-blur-xl border-white/5">
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-sm font-medium text-neutral-400">Avg. Efficiency</CardTitle>
                            <Zap className="h-4 w-4 text-yellow-400" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-3xl font-bold text-white">{avgEfficiency}</div>
                            <p className="text-xs text-neutral-500 mt-1">kWh / 100km</p>
                        </CardContent>
                    </Card>
                </div>

                {/* Main Content Grid */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 auto-rows-[400px] min-w-0">
                    {/* Left: Active Fleet Grid */}
                    <div className="h-full overflow-hidden">
                        <FleetTable fleet={fleet} />
                    </div>

                    {/* Right: Charts */}
                    <div className="h-full">
                        <EfficiencyChart data={efficiencyData} />
                    </div>
                </div>
            </div>
        </div>
    );
}
