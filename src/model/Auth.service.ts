import { AUTH_TIMER } from "../libs/config";
import Errors, { HttpCode, Message } from "../libs/Errors";
import { Member } from "../libs/types/member";
import { isObjectId } from "../libs/utils/input";
import jwt from "jsonwebtoken";

class AuthService {
    public async createToken(member: Member): Promise<string> {
        try {
            return jwt.sign({ _id: String(member._id) }, process.env.SECRET_TOKEN as string, {
                algorithm: "HS256",
                expiresIn: AUTH_TIMER * 3600,
            });
        } catch {
            throw new Errors(HttpCode.INTERNAL_SERVER_ERROR, Message.TOKEN_CREATION_FAILED);
        }
    }

    public checkAuth(token: unknown): string {
        try {
            if (typeof token !== "string") throw new Error();
            const payload = jwt.verify(token, process.env.SECRET_TOKEN as string, { algorithms: ["HS256"] });
            if (typeof payload === "object" && isObjectId(payload._id)) return payload._id;
        } catch {
            // Signed tokens may have expired or no longer match the server's secret.
        }
        throw new Errors(HttpCode.UNAUTHORIZED, Message.NOT_AUTHENTICATED);
    }
}

export default AuthService;
