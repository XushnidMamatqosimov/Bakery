import { NextFunction, Request, Response } from "express";
import MemberService from "../model/Member.service";
import Errors, { HttpCode, Message } from "../libs/Errors";
import { logMemberError } from "../libs/utils/member";
import AuthService from "../model/Auth.service";
import { AUTH_TIMER, authCookie, MEMBER_COOKIE } from "../libs/config";
import { UserRequest } from "../libs/types/member";
import { discardUploads } from "../libs/utils/uploader";
import { isRecord } from "../libs/utils/input";

const memberService = new MemberService();
const authService = new AuthService();

function respondToError(res: Response, operation: string, error: unknown) {
    logMemberError(operation, error);
    const problem = error instanceof Errors ? error : Errors.standard;
    res.status(problem.code).json(problem);
}

async function getBakery(_req: Request, res: Response) {
    try {
        res.json(await memberService.getBakery());
    } catch (error) {
        respondToError(res, "bakery-profile", error);
    }
}

function authenticate(operation: "signup" | "login", status: number) {
    return async (req: Request, res: Response) => {
        try {
            const member = await memberService[operation](req.body);
            const accessToken = await authService.createToken(member);
            res.cookie(MEMBER_COOKIE, accessToken, { ...authCookie(), maxAge: AUTH_TIMER * 3600000 });
            res.status(status).json({ member, accessToken });
        } catch (error) {
            respondToError(res, "member-" + operation, error);
        }
    };
}

function logout(_req: Request, res: Response) {
    res.clearCookie(MEMBER_COOKIE, authCookie());
    res.json({ logout: true });
}

async function getMemberDetails(req: UserRequest, res: Response) {
    try {
        if (!req.member) throw new Errors(HttpCode.UNAUTHORIZED, Message.NOT_AUTHENTICATED);
        res.json(req.member);
    } catch (error) {
        respondToError(res, "member-detail", error);
    }
}

async function updateMember(req: UserRequest, res: Response) {
    try {
        if (!req.member) throw new Errors(HttpCode.UNAUTHORIZED, Message.NOT_AUTHENTICATED);
        const input: unknown = req.file && isRecord(req.body) ? { ...req.body, memberImage: req.file.path } : req.body;
        res.json(await memberService.updateMember(req.member, input));
    } catch (error) {
        await discardUploads(req);
        respondToError(res, "member-update", error);
    }
}

async function getTopUsers(_req: Request, res: Response) {
    try {
        res.json(await memberService.GetTopUsers());
    } catch (error) {
        respondToError(res, "member-top-users", error);
    }
}

async function verifyAuth(req: UserRequest, res: Response, next: NextFunction) {
    try {
        req.member = await memberService.getAuthenticatedMember(authService.checkAuth(req.cookies[MEMBER_COOKIE]));
        next();
    } catch (error) {
        respondToError(res, "member-auth", error);
    }
}

async function retrieveAuth(req: UserRequest, _res: Response, next: NextFunction) {
    const token = req.cookies[MEMBER_COOKIE];
    if (token) {
        try {
            req.member = await memberService.getAuthenticatedMember(authService.checkAuth(token));
        } catch (error) {
            if (!(error instanceof Errors)) return next(error);
        }
    }
    next();
}

export default {
    getBakery, signup: authenticate("signup", HttpCode.CREATED), login: authenticate("login", HttpCode.OK),
    logout, getMemberDetails, updateMember, getTopUsers, verifyAuth, retrieveAuth,
};
