import cors from "cors";
import express, { ErrorRequestHandler } from "express";
import path from "path";
import router from "./router";
import routerAdmin from "./router-admin";
import morgan from "morgan";
import { ADMIN_COOKIE, authCookie, MORGAN_FORMAT } from "./libs/config";
import session from "express-session";
import ConnectMongoDBSession from "connect-mongodb-session";
import cookieParser from "cookie-parser";
import multer from "multer";
import Errors, { HttpCode, Message } from "./libs/Errors";
import { uploadRoot, imageUrl } from "./libs/utils/uploader";
import { AdminRequest } from "./libs/types/member";

const MongoDbStore = ConnectMongoDBSession(session);
const store = new MongoDbStore({ uri: String(process.env.MONGO_URL), collection: "sessions" });
store.on("error", () => console.error("Admin session store error."));

const app = express();
if (process.env.TRUST_PROXY === "true") app.set("trust proxy", 1);
app.set("views", path.join(__dirname, "views"));
app.set("view engine", "ejs");
app.locals.imageUrl = imageUrl;
app.use(express.static(path.join(__dirname, "public")));
app.use("/uploads", express.static(uploadRoot, {
    setHeaders(res) { res.setHeader("X-Content-Type-Options", "nosniff"); },
}));

const origins = (process.env.APP_ORIGINS ?? "").split(",").map(origin => origin.trim()).filter(Boolean);
app.use(cors({ credentials: true, origin: origins }));
app.use((req, res, next) => {
    const origin = req.get("origin");
    const sameOrigin = req.protocol + "://" + req.get("host");
    if (origin && !["GET", "HEAD", "OPTIONS"].includes(req.method) && origin !== sameOrigin &&
        (req.path.toLowerCase().startsWith("/admin") || !origins.includes(origin))) {
        const error = new Errors(HttpCode.FORBIDDIN, Message.NOT_AUTHENTICATED);
        return res.status(error.code).json(error);
    }
    next();
});
app.use(express.urlencoded({ extended: false }));
app.use(express.json());
app.use(cookieParser());
app.use(morgan(MORGAN_FORMAT));

app.use("/admin", session({
    name: ADMIN_COOKIE,
    secret: String(process.env.SESSION_SECRET),
    cookie: { ...authCookie(), sameSite: "lax", maxAge: 12 * 3600000 },
    store,
    resave: false,
    saveUninitialized: false,
}), (req, res, next) => {
    res.locals.member = (req as AdminRequest).session.member;
    next();
}, routerAdmin);

app.use(router);
app.use((_req, res) => res.status(HttpCode.NOT_FOUND).json(new Errors(HttpCode.NOT_FOUND, Message.NO_DATA_FOUND)));

const errorHandler: ErrorRequestHandler = (error, req, res, _next) => {
    let problem = Errors.standard;
    if (error instanceof Errors) problem = error;
    else if (error instanceof multer.MulterError) problem = new Errors(HttpCode.BAD_REQUEST, Message.IMAGE_LIMIT);
    else if (error.status === 400 || error.status === 413) problem = new Errors(error.status, Message.INVALID_INPUT);
    if (req.path.toLowerCase().startsWith("/admin") && req.accepts(["html", "json"]) === "html") {
        res.status(problem.code).render("error", { title: "Request failed", message: problem.message, back: "/admin" });
    } else {
        res.status(problem.code).json(problem);
    }
};
app.use(errorHandler);

export default app;
