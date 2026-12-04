import "dotenv/config";
import mongoose from "mongoose";
import { authCookie } from "./libs/config";

async function start() {
    for (const key of ["MONGO_URL", "SESSION_SECRET", "SECRET_TOKEN"] as const) {
        if (!process.env[key]) throw new Error(key + " is required.");
    }
    if (authCookie().sameSite === "none" && !authCookie().secure) {
        throw new Error("COOKIE_SAME_SITE=none requires secure cookies.");
    }
    try {
        await mongoose.connect(process.env.MONGO_URL!, { serverSelectionTimeoutMS: 5000 });
    } catch {
        throw new Error("MongoDB connection failed. Check MONGO_URL and replica set availability.");
    }
    const app: typeof import("./app").default = require("./app").default;
    const port = Number(process.env.PORT ?? 5003);
    const server = app.listen(port, process.env.HOST ?? "0.0.0.0", () => {
        const address = server.address();
        console.log("Bakery is listening on port " + (typeof address === "object" && address ? address.port : port));
    });
    server.on("error", error => {
        console.error("Could not start Bakery:", error.message);
        process.exit(1);
    });
}

start().catch(error => {
    const message = error instanceof Error ? error.message : "Unknown startup error.";
    console.error("Could not start Bakery:", message);
    process.exit(1);
});
