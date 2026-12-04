import { LegacyProductCollection, ProductCollection, ProductSize, ProductStatus } from "../enums/productEnum";
import {ObjectId} from "mongoose";

// Bu bizda DTO class kabi malumot tashib yurish uchun ekan;
export interface ProductInput {
    productStatus?: ProductStatus;
    productCollection: ProductCollection;
    productName: string;
    productPrice: number;
    productCount: number;
    productSize?: ProductSize;
    productVolume?: number;
    productDesc?: string;
    productImages?: string[];
    productViews?: number;
    
}

// entity Databasedan => Userga qaytish u-n
export interface Product {
    _id: ObjectId;
    productStatus: ProductStatus;
    productCollection: ProductCollection | LegacyProductCollection;
    productName: string;
    productPrice: number;
    productCount: number;
    productSize: ProductSize;
    productVolume?: number;
    productDesc?: string;
    productImages: string[];
    productViews: number;
    createdAt: Date;
    updatedAt: Date;
}

export interface ProductUpdateInput {
    productStatus?: ProductStatus;
    productCollection?: ProductCollection;
    productName?: string;
    productPrice?: number;
    productCount?: number;
    productSize?: ProductSize;
    productVolume?: number;
    productDesc?: string;
    productImages?: string[];
    productViews?: number;
}

export const productSortFields = ["createdAt", "productPrice", "productViews"] as const;
export type ProductSortField = typeof productSortFields[number];

export interface ProductInquiry{
    order: ProductSortField;
    direction: 1 | -1;
    limit: number;
    page: number;
    productCollection?: ProductCollection | LegacyProductCollection;
    search?: string;
}
