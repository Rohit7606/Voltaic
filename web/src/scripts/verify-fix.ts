import fs from 'node:fs';

import { calculateRoute } from "../actions/route/calculateRoute";
import { db } from "../db/client";
import dotenv from "dotenv";

dotenv.config({ path: ".env.local" });

const CHENNAI = { lat: 13.0827, lng: 80.2707 };
const TRICHY = { lat: 10.7905, lng: 78.7047 };

async function verify() {
    console.log("🚀 Verifying Fix for Chennai -> Trichy");

    // 1. Get a vehicle (Nexon or Ioniq)
    const vehicle = await db.query.vehicleModels.findFirst();
    if (!vehicle) throw new Error("No vehicle found");

    console.log(`🚗 Using Vehicle: ${vehicle.model} (ID: ${vehicle.id})`);

    const result = await calculateRoute({
        start: CHENNAI,
        end: TRICHY,
        vehicleId: vehicle.id,
        currentSoC: 90 // Start with 90%
    });

    if (!result.success || !result.data) {
        console.error("❌ Route Calculation Failed (Full Error):", JSON.stringify(result.error, null, 2));
        return;
    }

    const stops = result.data.injectedStops;
    const output = `
🏁 Result: ${stops.length} Stops
${stops.map((s, i: number) => `   ${i + 1}. ${s.name}`).join('\n')}
    `;
    console.log(output);
    fs.writeFileSync('result.txt', output);

    console.log('Feasible',result.data.feasible)
}
verify().catch(()=>{process.exitCode=1})
