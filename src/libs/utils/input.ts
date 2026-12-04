import { Types } from "mongoose";
import Errors, { HttpCode, Message } from "../Errors";

export function isRecord(input: unknown): input is Record<string, unknown> {
    return typeof input === "object" && input !== null && !Array.isArray(input);
}

export function invalidInput(message: Message = Message.INVALID_INPUT): Errors {
    return new Errors(HttpCode.BAD_REQUEST, message);
}

export function isObjectId(value: unknown): value is string {
    return typeof value === "string" && /^[a-f\d]{24}$/i.test(value);
}

export function objectId(value: unknown): Types.ObjectId {
    if (value instanceof Types.ObjectId) return value;
    if (!isObjectId(value)) throw invalidInput(Message.INVALID_ID);
    return new Types.ObjectId(value);
}

export function numberInput(value: unknown): number {
    if (typeof value !== "number" && (typeof value !== "string" || !value.trim())) throw invalidInput();
    const number = Number(value);
    if (!Number.isFinite(number)) throw invalidInput();
    return number;
}

export function pageInput(input: Record<string, unknown>): { page: number; limit: number } {
    const page = input.page === undefined ? 1 : numberInput(input.page);
    const limit = input.limit === undefined ? 12 : numberInput(input.limit);
    if (!Number.isSafeInteger(page) || page < 1 || !Number.isSafeInteger(limit) || limit < 1 || limit > 100 ||
        !Number.isSafeInteger((page - 1) * limit)) throw invalidInput(Message.INVALID_PAGE);
    return { page, limit };
}
