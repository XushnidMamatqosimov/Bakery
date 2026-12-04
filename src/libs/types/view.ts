import {Types} from "mongoose";
import { ViewGroup } from "../enums/viewEnum";

// Bu bizda DTO class kabi malumot tashib yurish uchun ekan;
export interface View {
    _id: Types.ObjectId;
    viewGroup: ViewGroup;
    memberId: Types.ObjectId;
    viewRefId: Types.ObjectId;
    createdAt: Date;
    updatedAt: Date;
    
}

// DTO => userdan kirib kelgan malumotlarni controllerda ushlab olishga kk
export interface ViewInput {
    memberId: Types.ObjectId;
    viewGroup: ViewGroup;
    viewRefId: Types.ObjectId;
    
}