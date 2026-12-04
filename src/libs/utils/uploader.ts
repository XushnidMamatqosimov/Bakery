import path from "path";
import { mkdirSync } from "fs";
import { open, unlink } from "fs/promises";
import multer from "multer";
import { v4 } from "uuid";
import type { Request, RequestHandler } from "express";
import Errors, { HttpCode, Message } from "../Errors";

export const uploadRoot = path.resolve(process.cwd(), "uploads");

const imageTypes: Record<string, string> = {
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".png": "image/png",
    ".webp": "image/webp",
};

async function isImage(file: Express.Multer.File): Promise<boolean> {
    const handle = await open(path.join(uploadRoot, file.path.slice("uploads/".length)), "r");
    try {
        const header = Buffer.alloc(12);
        const { bytesRead } = await handle.read(header);
        if (file.mimetype === "image/png") return bytesRead >= 8 && header.subarray(0, 8).equals(Buffer.from("89504e470d0a1a0a", "hex"));
        if (file.mimetype === "image/jpeg") return bytesRead >= 3 && header[0] === 255 && header[1] === 216 && header[2] === 255;
        return bytesRead >= 12 && header.toString("ascii", 0, 4) === "RIFF" && header.toString("ascii", 8, 12) === "WEBP";
    } finally {
        await handle.close();
    }
}

function filesOf(req: Request): Express.Multer.File[] {
    if (req.file) return [req.file];
    return Array.isArray(req.files) ? req.files : [];
}

export async function discardUploads(req: Request): Promise<void> {
    await Promise.allSettled(filesOf(req).map(file => unlink(path.resolve(file.path))));
}

export function checkedUpload(upload: RequestHandler): RequestHandler {
    return (req, res, next) => {
        upload(req, res, async error => {
            if (error) return next(error);
            try {
                // Multer supplies absolute disk paths. Store project-relative URL paths.
                for (const file of filesOf(req)) file.path = "uploads/" + path.relative(uploadRoot, file.path).split(path.sep).join("/");
                if (!(await Promise.all(filesOf(req).map(isImage))).every(Boolean)) {
                    throw new Errors(HttpCode.BAD_REQUEST, Message.INVALID_IMAGE);
                }
                next();
            } catch (failure) {
                await discardUploads(req);
                next(failure);
            }
        });
    };
}

export function imageUrl(value: unknown): string {
    if (typeof value !== "string") return "/img/upload.svg";
    const normalized = value.replace(/\\/g, "/").replace(/^\/?/, "");
    const validUpload = /^uploads\/(?:products|members?)\/[A-Za-z0-9_.-]+\.(?:jpe?g|png|webp|gif)$/i.test(normalized);
    const validBakeryAsset = /^img\/bakery\/[A-Za-z0-9_.-]+\.(?:jpe?g|png|webp)$/i.test(normalized);
    return validUpload || validBakeryAsset ? "/" + normalized : "/img/upload.svg";
}

export default function makeUploader(directory: "products" | "members") {
    const destination = path.join(uploadRoot, directory);
    return multer({
        storage: multer.diskStorage({
            destination(_req, _file, callback) {
                try {
                    mkdirSync(destination, { recursive: true });
                    callback(null, destination);
                } catch (error) {
                    callback(error as Error, destination);
                }
            },
            filename(_req, file, callback) {
                callback(null, v4() + path.extname(file.originalname).toLowerCase());
            },
        }),
        limits: { fileSize: 5 * 1024 * 1024, files: 5, fields: 20 },
        fileFilter(_req, file, callback) {
            if (imageTypes[path.extname(file.originalname).toLowerCase()] !== file.mimetype) {
                return callback(new Errors(HttpCode.BAD_REQUEST, Message.INVALID_IMAGE));
            }
            callback(null, true);
        },
    });
}
