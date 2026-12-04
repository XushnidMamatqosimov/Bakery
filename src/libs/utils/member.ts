import Errors, { HttpCode } from "../Errors";
import { MemberStatus, MemberType } from "../enums/memberTypeEnum";
import MemberInput, { LoginInput, Member } from "../types/member";

import { invalidInput, isRecord } from "./input";
export { invalidInput, isRecord, isObjectId as isMemberId } from "./input";

export function validateLoginInput(input: unknown): LoginInput {
    if (!isRecord(input) ||
        typeof input.memberNick !== "string" || !input.memberNick.trim() ||
        typeof input.memberPassword !== "string" || !input.memberPassword.trim()) {
        throw invalidInput();
    }
    return { memberNick: input.memberNick, memberPassword: input.memberPassword };
}

export function buildMemberInput(input: unknown, memberType: MemberType): MemberInput {
    const credentials = validateLoginInput(input);
    if (!isRecord(input) || typeof input.memberPhone !== "string" || !input.memberPhone.trim()) {
        throw invalidInput();
    }
    const result: MemberInput = {
        ...credentials,
        memberPhone: input.memberPhone,
        memberType,
        memberStatus: MemberStatus.ACTIVE,
        memberPoints: 0,
    };
    for (const field of ["memberAddress", "memberDesc", "memberImage"] as const) {
        if (input[field] !== undefined) {
            if (typeof input[field] !== "string") throw invalidInput();
            result[field] = input[field];
        }
    }
    return result;
}

export function sanitizeMember(member: Member): Omit<Member, "memberPassword"> {
    const { memberPassword, ...safeMember } = member;
    return safeMember;
}

// Exceptions and request/member objects may contain credentials.
export function logMemberError(operation: string, error: unknown): void {
    console.error(operation, error instanceof Errors ? error.code : HttpCode.INTERNAL_SERVER_ERROR);
}
